import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from './api'
import { useAuthStore } from '../store/useAuthStore'

const KEY = 'cs.auth.v1'
const user = { userId: 'u1', email: 'a@b.c', roles: ['Admin' as const] }
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

describe('two windows sharing one sign-in', () => {
  beforeEach(() => {
    localStorage.clear()
    useAuthStore.getState().adopt({ token: 'old-access', refreshToken: 'old-refresh', user })
  })
  afterEach(() => { vi.unstubAllGlobals(); localStorage.clear() })

  it('uses the tokens another window just refreshed instead of refreshing with a revoked one', async () => {
    // the OTHER window refreshed: storage now holds the rotated tokens, this window still has the old ones in memory
    localStorage.setItem(KEY, JSON.stringify({ token: 'new-access', refreshToken: 'new-refresh', user }))
    const calls: string[] = []
    vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
      const auth = (init?.headers as Record<string, string> | undefined)?.Authorization ?? ''
      calls.push(`${url} ${auth}`)
      if (url.endsWith('/api/auth/refresh')) return json(400, { detail: 'Invalid token.' })
      return auth === 'Bearer new-access' ? json(200, { ok: true }) : json(401, {})
    }))

    await expect(api.get<{ ok: boolean }>('/api/x')).resolves.toEqual({ ok: true })
    expect(calls.some((c) => c.includes('/api/auth/refresh'))).toBe(false)
    expect(useAuthStore.getState().token).toBe('new-access')
    expect(useAuthStore.getState().user).not.toBeNull()
  })

  it('still signs out when the session is really rejected', async () => {
    localStorage.setItem(KEY, JSON.stringify({ token: 'old-access', refreshToken: 'old-refresh', user }))
    vi.stubGlobal('fetch', vi.fn(async (url: string) =>
      url.endsWith('/api/auth/refresh') ? json(400, { detail: 'Invalid token.' }) : json(401, {})))

    await expect(api.get('/api/x')).rejects.toMatchObject({ status: 401 })
    expect(useAuthStore.getState().token).toBeNull()
  })

  it('keeps the session when the server is only restarting', async () => {
    localStorage.setItem(KEY, JSON.stringify({ token: 'old-access', refreshToken: 'old-refresh', user }))
    vi.stubGlobal('fetch', vi.fn(async (url: string) =>
      url.endsWith('/api/auth/refresh') ? json(503, {}) : json(401, {})))

    await expect(api.get('/api/x')).rejects.toMatchObject({ status: 401 })
    expect(useAuthStore.getState().token).toBe('old-access')
  })

  it('follows a sign-in or sign-out made in another window', () => {
    localStorage.setItem(KEY, JSON.stringify({ token: 'other', refreshToken: 'r', user }))
    window.dispatchEvent(new StorageEvent('storage', { key: KEY }))
    expect(useAuthStore.getState().token).toBe('other')
    localStorage.removeItem(KEY)
    window.dispatchEvent(new StorageEvent('storage', { key: KEY }))
    expect(useAuthStore.getState().user).toBeNull()
  })
})
