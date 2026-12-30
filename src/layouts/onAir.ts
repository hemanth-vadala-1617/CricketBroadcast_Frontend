import type { MatchState, MatchSummary } from '../lib/types'

/** Which live match was scored last, as seen by this browser: the last state version of each match and when it moved. */
export type Seen = Record<string, { version: number; at: number }>
const KEY = 'nav.liveSeen'

export function loadSeen(): Seen {
  try { const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? '{}'); return v && typeof v === 'object' && !Array.isArray(v) ? v as Seen : {} } catch { return {} }
}
export function saveSeen(seen: Seen): void {
  try { localStorage.setItem(KEY, JSON.stringify(seen)) } catch { /* private window: just not remembered */ }
}

/** Notes the matches whose version moved on since the last look. The first look at a match is not a change. Returns the same object when nothing changed. */
export function noteChanges(seen: Seen, states: { id: string; version: number }[], now: number): Seen {
  let next = seen
  for (const s of states) {
    const before = seen[s.id]
    if (before?.version === s.version) continue
    next = { ...next, [s.id]: { version: s.version, at: before ? now : 0 } }
  }
  return next
}

export interface LiveMatch { match: MatchSummary; state: MatchState }

/** The one match for the top bar: the one scored most recently; if none has moved yet, one under way before one still on 0/0, and a limited-overs match (over in hours) before a Test. */
export function pickOnAir(live: LiveMatch[], seen: Seen): LiveMatch | null {
  const rank = ({ match, state }: LiveMatch) => [seen[match.id]?.at ?? 0, state.innings && (state.innings.runs > 0 || state.innings.overs !== '0.0') ? 1 : 0, state.isTest ? 0 : 1] as const
  return live.filter((l) => l.state.innings).sort((a, b) => { const x = rank(a), y = rank(b); return y[0] - x[0] || y[1] - x[1] || y[2] - x[2] })[0] ?? null
}
