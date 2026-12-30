import { create } from 'zustand'
import type { AuthResponse, AuthUser, Role } from '../lib/types'
import { API_URL } from '../lib/utils'
import { useWelcome } from './useWelcome'

const KEY = 'cs.auth.v1'

interface Persisted { token: string; refreshToken: string; user: AuthUser }

/** The session as saved by ANY window of this app (the newest one wins: a refresh in one window rotates the tokens for all). */
/** "gnana.nikhil@example.com" -> "Gnana Nikhil": the greeting name when the server has none saved. */
export function nameFromEmail(email: string): string {
  return (email.split('@')[0] ?? '').split(/[._+-]+/).filter(Boolean).map((w) => w[0]!.toUpperCase() + w.slice(1).toLowerCase()).join(' ')
}
/** The name to greet this person with. */
export const greetingName = (u: AuthUser): string => u.displayName?.trim() || nameFromEmail(u.email) || 'there'

export function readStoredSession(): Persisted | null { return load() }

function load(): Persisted | null {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as Persisted) : null
  } catch { return null }
}
function save(p: Persisted | null) {
  try { if (p) localStorage.setItem(KEY, JSON.stringify(p)); else localStorage.removeItem(KEY) } catch { /* private mode */ }
}

interface AuthState {
  token: string | null
  refreshToken: string | null
  user: AuthUser | null
  setSession: (r: AuthResponse) => void
  /** Takes over a session another window saved (or its sign-out, when null) without calling the server. */
  adopt: (p: Persisted | null) => void
  login: (email: string, password: string) => Promise<void>
  logout: () => void
  hasRole: (...roles: Role[]) => boolean
}

const initial = load()

export const useAuthStore = create<AuthState>((set, get) => ({
  token: initial?.token ?? null,
  refreshToken: initial?.refreshToken ?? null,
  user: initial?.user ?? null,

  setSession: (r) => {
    const user: AuthUser = { userId: r.userId, email: r.email, roles: r.roles, displayName: r.displayName?.trim() || undefined }
    save({ token: r.token, refreshToken: r.refreshToken, user })
    set({ token: r.token, refreshToken: r.refreshToken, user })
  },

  adopt: (p) => set(p ? { token: p.token, refreshToken: p.refreshToken, user: p.user } : { token: null, refreshToken: null, user: null }),

  login: async (email, password) => {
    let res: Response
    try {
      res = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }),
      })
    } catch { throw new Error('Cannot reach the server. Check that the API is running.') }
    if (!res.ok) {
      let detail = ''
      try { detail = ((await res.json()) as { detail?: string }).detail ?? '' } catch { /* empty */ }
      throw new Error(detail || (res.status === 429 ? 'Too many attempts. Wait a minute.' : 'Sign-in failed.'))
    }
    get().setSession((await res.json()) as AuthResponse)
    const user = get().user
    if (user) useWelcome.getState().show(greetingName(user))
  },

  logout: () => {
    const { refreshToken } = get()
    if (refreshToken) void fetch(`${API_URL}/api/auth/logout`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: get().token ?? '-', refreshToken }),
    }).catch(() => undefined)
    save(null)
    set({ token: null, refreshToken: null, user: null })
  },

  hasRole: (...roles) => {
    const user = get().user
    return !!user && roles.some((r) => user.roles.includes(r))
  },
}))

// Several windows share one sign-in (e.g. the scorer console in one window and a second console or the producer in another).
// The server issues a NEW refresh token on every refresh and revokes the old one, so each window must pick up the tokens
// another window just saved; otherwise its next refresh uses a revoked token and it signs itself out.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY && e.key !== null) return
    const p = load()
    if (p?.token === useAuthStore.getState().token) return
    useAuthStore.getState().adopt(p)
  })
}

export const STAFF: Role[] = ['SuperAdmin', 'Admin', 'Scorer', 'Producer']
export const ADMIN: Role[] = ['SuperAdmin', 'Admin']
export const SCORING: Role[] = ['SuperAdmin', 'Admin', 'Scorer']
export const GRAPHICS: Role[] = ['SuperAdmin', 'Admin', 'Producer', 'Scorer']

