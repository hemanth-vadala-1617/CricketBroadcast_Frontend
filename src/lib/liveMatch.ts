import * as signalR from '@microsoft/signalr'
import { create } from 'zustand'
import { API_URL } from './utils'
import type { MatchState } from './types'

export type LiveStatus = 'idle' | 'connecting' | 'live' | 'reconnecting' | 'offline' | 'notfound'

interface LiveStore {
  matchId: string | null
  state: MatchState | null
  status: LiveStatus
  /** Applies a state from the hub OR from a REST response; stale versions are ignored. */
  apply: (s: MatchState) => void
}

/** Pure so it can be unit-tested: a state is accepted when it is for another match or strictly newer. */
export function shouldAccept(current: MatchState | null, incoming: MatchState): boolean {
  if (!current || current.matchId !== incoming.matchId) return true
  return incoming.version > current.version
}

// ---- windows of the same browser tell each other straight away ----
// A window that is covered by another one (a full-screen console over the scoring window) is treated as hidden: the browser slows its timers
// to a crawl, which can drop its socket and delay the reconnect by a minute or more. A BroadcastChannel message is not affected by that, so the
// window that just scored hands the new state to every other window of this browser. The version check keeps stale copies out.
const CHANNEL = 'cricket-stream.match-state'
let channel: BroadcastChannel | null = null
try { if (typeof BroadcastChannel !== 'undefined') channel = new BroadcastChannel(CHANNEL) } catch { channel = null }

export const useLiveStore = create<LiveStore>((set, get) => ({
  matchId: null,
  state: null,
  status: 'idle',
  apply: (s) => {
    if (!shouldAccept(get().state, s)) return
    set({ state: s })
    try { channel?.postMessage(s) } catch { /* a state that cannot be cloned is simply not shared */ }
  },
}))

if (channel) {
  channel.onmessage = (e: MessageEvent<MatchState>) => {
    const s = e.data
    // only the match this window is showing, and never echoed back
    if (!s || typeof s.version !== 'number' || s.matchId !== useLiveStore.getState().matchId) return
    if (shouldAccept(useLiveStore.getState().state, s)) useLiveStore.setState({ state: s })
  }
}

// ---- one shared connection, reference counted (React StrictMode mounts effects twice in dev) ----
let connection: signalR.HubConnection | null = null
let refs = 0
let stopTimer: ReturnType<typeof setTimeout> | undefined
let resyncTimer: ReturnType<typeof setInterval> | undefined
let currentMatch: string | null = null

async function fetchState(matchId: string): Promise<MatchState | null> {
  try {
    const res = await fetch(`${API_URL}/api/public/matches/${matchId}/state`)
    if (res.status === 404 && currentMatch === matchId) useLiveStore.setState({ status: 'notfound' })
    if (res.status === 429) pausedUntil = Date.now() + 5_000   // the server asked us to slow down: stop polling for a moment instead of hammering it
    return res.ok ? ((await res.json()) as MatchState) : null
  } catch { return null }
}

async function join(matchId: string) {
  if (!connection) return
  // The hub replies to JoinMatch with the current state, so this also resyncs after a reconnect.
  await connection.invoke('JoinMatch', matchId)
  useLiveStore.setState({ status: 'live' })
}

async function start(matchId: string) {
  currentMatch = matchId
  useLiveStore.setState({ matchId, status: 'connecting', ...(useLiveStore.getState().matchId === matchId ? {} : { state: null }) })

  const conn = new signalR.HubConnectionBuilder()
    .withUrl(`${API_URL}/hubs/match`)
    // The server pings every 15 s; a window the browser has slowed down may take a while to notice, so do not give up on it quickly.
    .withServerTimeout(120_000)
    .withKeepAliveInterval(15_000)
    // Never give up: an overlay in OBS runs for hours and must come back by itself after the API or the Wi-Fi drops.
    .withAutomaticReconnect({ nextRetryDelayInMilliseconds: (ctx) => RETRY_MS[Math.min(ctx.previousRetryCount, RETRY_MS.length - 1)] })
    .configureLogging(signalR.LogLevel.Warning)
    .build()
  connection = conn

  conn.on('MatchStateUpdated', (s: MatchState) => useLiveStore.getState().apply(s))
  conn.onreconnecting(() => useLiveStore.setState({ status: 'reconnecting' }))
  conn.onreconnected(() => { void join(matchId).catch(() => useLiveStore.setState({ status: 'offline' })) })
  conn.onclose(() => { if (connection === conn) { useLiveStore.setState({ status: 'offline' }); scheduleRestart(conn, matchId) } })

  // HTTP first so the screen is never blank while the socket negotiates.
  resync(matchId)
  await connect(conn, matchId)

  // Belt and braces so a missed event can never leave the screen wrong. The socket is the fast path; this is the safety net:
  //  - the OBS overlay re-reads every half second (its own browser, so it cannot borrow another window's update, and a tunnel, proxy or
  //    firewall that blocks WebSockets must not turn the broadcast into a slow slideshow). One tiny GET, ignored when nothing changed.
  //  - any screen whose socket is not connected re-reads every second, and a healthy one every 30 s.
  clearInterval(resyncTimer)
  lastResync = Date.now()
  resyncTimer = setInterval(() => {
    const overlay = typeof document !== 'undefined' && document.documentElement.classList.contains('overlay-mode')
    const healthy = useLiveStore.getState().status === 'live'
    const age = Date.now() - lastResync
    if (overlay || (!healthy && age >= 1_000) || age >= 30_000) resync(matchId)
  }, 500)
}

const RETRY_MS = [0, 1000, 2000, 5000, 10_000]
let restartTimer: ReturnType<typeof setTimeout> | undefined
let restartAttempt = 0

let lastResync = 0
let pausedUntil = 0
let inFlight = false   // never stack requests when the network is slower than the poll
function resync(matchId: string) {
  if (inFlight || Date.now() < pausedUntil) return
  inFlight = true
  lastResync = Date.now()
  void fetchState(matchId).then((s) => { if (s && currentMatch === matchId) useLiveStore.getState().apply(s) }).finally(() => { inFlight = false })
}

/** Starts the socket and joins the match; when the server cannot be reached yet (OBS opened before the API), keeps trying. */
async function connect(conn: signalR.HubConnection, matchId: string) {
  try {
    if (conn.state === signalR.HubConnectionState.Disconnected) await conn.start()
    if (connection !== conn) return
    await join(matchId)
    restartAttempt = 0
  } catch (e) {
    // a wrong match id is not a connectivity problem: say so instead of retrying forever
    const missing = e instanceof Error && /match not found/i.test(e.message)
    if (connection !== conn) return
    useLiveStore.setState({ status: missing ? 'notfound' : 'offline' })
    if (!missing) scheduleRestart(conn, matchId)
  }
}

function scheduleRestart(conn: signalR.HubConnection, matchId: string) {
  clearTimeout(restartTimer)
  const delay = RETRY_MS[Math.min(++restartAttempt, RETRY_MS.length - 1)]
  restartTimer = setTimeout(() => { if (connection === conn && currentMatch === matchId) void connect(conn, matchId) }, delay)
}

// A window that was hidden, covered or asleep (the browser slows its timers right down) catches up the moment it is looked at
// again, and a dropped socket is restarted straight away instead of waiting for the next retry.
function wake() {
  const conn = connection; const matchId = currentMatch
  if (!conn || !matchId) return
  if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
  resync(matchId)
  if (conn.state === signalR.HubConnectionState.Disconnected) { clearTimeout(restartTimer); void connect(conn, matchId) }
}
if (typeof window !== 'undefined') {
  document.addEventListener('visibilitychange', wake)
  window.addEventListener('focus', wake)
  window.addEventListener('online', wake)
}

function stop() {
  clearInterval(resyncTimer)
  clearTimeout(restartTimer)
  restartAttempt = 0
  const conn = connection
  connection = null
  currentMatch = null
  useLiveStore.setState({ status: 'idle' })
  if (conn) void conn.stop().catch(() => undefined)
}

export function acquireMatch(matchId: string) {
  clearTimeout(stopTimer)
  refs++
  if (currentMatch === matchId && connection) return
  if (connection) stop()
  void start(matchId)
}

export function releaseMatch() {
  refs = Math.max(0, refs - 1)
  if (refs > 0) return
  // Defer: StrictMode unmounts and remounts immediately, which must not tear the socket down.
  stopTimer = setTimeout(() => { if (refs === 0) stop() }, 250)
}

