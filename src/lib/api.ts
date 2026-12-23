import { API_URL } from './utils'
import type { AuthResponse } from './types'
import { readStoredSession, useAuthStore } from '../store/useAuthStore'

export class ApiError extends Error {
  readonly status: number
  readonly title?: string
  constructor(status: number, message: string, title?: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.title = title
  }
}

interface ProblemDetails { title?: string; detail?: string; errors?: Record<string, string[]> }

async function toError(res: Response): Promise<ApiError> {
  let body: ProblemDetails | null = null
  try { body = (await res.json()) as ProblemDetails } catch { /* empty body */ }
  const validation = body?.errors ? Object.values(body.errors).flat().join(' ') : ''
  const message = body?.detail || validation || body?.title ||
    (res.status === 429 ? 'Too many requests. Wait a moment and try again.' : `Request failed (${res.status})`)
  return new ApiError(res.status, message, body?.title)
}

let refreshing: Promise<boolean> | null = null

/** Runs fn while holding a lock shared by every window of this app, so two windows never refresh at the same moment. */
function acrossWindows<T>(fn: () => Promise<T>): Promise<T> {
  const locks = typeof navigator !== 'undefined' ? navigator.locks : undefined
  return locks?.request ? locks.request('cs.auth.refresh', fn) : fn()
}

/** True (and takes it over) when another window has already saved a newer session than the token this request used. */
function adoptNewerSession(used: string): boolean {
  const stored = readStoredSession()
  if (!stored || stored.token === used) return false
  useAuthStore.getState().adopt(stored)
  return true
}

/**
 * Single-flight refresh: concurrent 401s share one refresh call, and windows take turns. Every refresh rotates the refresh token
 * (the old one is revoked), so a window first checks whether another window has already refreshed and simply uses those tokens.
 */
async function refreshSession(used: string): Promise<boolean> {
  // cleared after the assignment (not inside fn): fn can finish synchronously, before refreshing is even set
  refreshing ??= acrossWindows(async () => {
    try {
      if (adoptNewerSession(used)) return true
      const { token, refreshToken, setSession, logout } = useAuthStore.getState()
      if (!token || !refreshToken) { if (token) logout(); return false }
      const res = await fetch(`${API_URL}/api/auth/refresh`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token, refreshToken }),
      })
      if (!res.ok) {
        if (adoptNewerSession(token)) return true
        // Only a rejected session signs out. A server that is restarting or busy (5xx, 429) keeps the session for the next try.
        if (res.status === 400 || res.status === 401 || res.status === 403) logout()
        return false
      }
      setSession((await res.json()) as AuthResponse)
      return true
    } catch { return false }
  }).finally(() => { refreshing = null })
  return refreshing
}

async function send(method: string, path: string, body: unknown, retry: boolean): Promise<Response> {
  const { token } = useAuthStore.getState()
  const headers: Record<string, string> = {}
  if (token) headers.Authorization = `Bearer ${token}`
  let payload: BodyInit | undefined
  if (body instanceof FormData) payload = body
  else if (body !== undefined) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body) }

  const res = await fetch(`${API_URL}${path}`, { method, headers, body: payload })
  if (res.status === 401 && retry && token && (await refreshSession(token))) return send(method, path, body, false)
  return res
}

export async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response
  try {
    res = await send(method, path, body, true)
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Check that the API is running.')
  }
  if (!res.ok) throw await toError(res)
  if (res.status === 204) return undefined as T
  const text = await res.text()
  return (text ? JSON.parse(text) : undefined) as T
}

export const api = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, body ?? {}),
  put: <T>(path: string, body?: unknown) => request<T>('PUT', path, body ?? {}),
  del: <T>(path: string) => request<T>('DELETE', path),
  /** Uploads an image and returns its server path ("/uploads/...") */
  upload: async (file: File): Promise<string> => {
    const form = new FormData()
    form.append('file', file)
    const r = await request<{ url: string }>('POST', '/api/media', form)
    return r.url
  },
}

export function errorMessage(e: unknown): string {
  const message = e instanceof Error ? e.message : 'Something went wrong.'
  // The page is newer than the API that is running: say what to do instead of listing every key.
  const unknown = /^Unknown graphic '([^']+)'/.exec(message)
  if (unknown) return `The API running on this computer is out of date and does not know "${unknown[1]}" yet. Restart the API (stop it and run it again), then try again.`
  return message
}
