import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { referenceState } from '../components/overlay/fixtures'

// A socket that never connects (a tunnel or firewall that blocks WebSockets): the overlay must still follow the score.
vi.mock('@microsoft/signalr', () => {
  const conn = {
    state: 'Disconnected', on: vi.fn(), onreconnecting: vi.fn(), onreconnected: vi.fn(), onclose: vi.fn(),
    start: vi.fn(() => Promise.reject(new Error('blocked'))), invoke: vi.fn(), stop: vi.fn(() => Promise.resolve()),
  }
  class Builder {
    withUrl() { return this } withServerTimeout() { return this } withKeepAliveInterval() { return this }
    withAutomaticReconnect() { return this } configureLogging() { return this } build() { return conn }
  }
  return { HubConnectionBuilder: Builder, HubConnectionState: { Disconnected: 'Disconnected' }, LogLevel: { Warning: 3 } }
})

describe('overlay fallback polling', () => {
  let version = 1
  beforeEach(() => {
    vi.useFakeTimers(); version = 1
    document.documentElement.classList.add('overlay-mode')
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(referenceState({ matchId: 'm1', version })), { status: 200 })))
  })
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); document.documentElement.classList.remove('overlay-mode') })

  it('follows the score within half a second even though the socket never connects', async () => {
    const { acquireMatch, releaseMatch, useLiveStore } = await import('./liveMatch')
    acquireMatch('m1')
    await vi.advanceTimersByTimeAsync(100)
    expect(useLiveStore.getState().state?.version).toBe(1)
    version = 2
    await vi.advanceTimersByTimeAsync(600)
    expect(useLiveStore.getState().state?.version).toBe(2)
    version = 3
    await vi.advanceTimersByTimeAsync(600)
    expect(useLiveStore.getState().state?.version).toBe(3)
    releaseMatch(); await vi.advanceTimersByTimeAsync(400)
  })

  it('stops polling for a few seconds when the server says slow down (429)', async () => {
    const { acquireMatch, releaseMatch } = await import('./liveMatch')
    const f = vi.fn(async () => new Response('{}', { status: 429 }))
    vi.stubGlobal('fetch', f)
    acquireMatch('m2')
    await vi.advanceTimersByTimeAsync(100)
    const first = f.mock.calls.length
    await vi.advanceTimersByTimeAsync(4000)
    expect(f.mock.calls.length).toBe(first)          // paused, not hammering
    await vi.advanceTimersByTimeAsync(2000)
    expect(f.mock.calls.length).toBeGreaterThan(first) // and back after the pause
    releaseMatch(); await vi.advanceTimersByTimeAsync(400)
  })
})
