export interface SponsorSet { id: string; name: string; heading: string; items: { name: string; logoUrl: string | null }[] }
export interface SavedBanner { id: string; text: string; imageUrl: string | null }
export interface SavedShoutout { id: string; name: string; message: string }
export interface Library { sponsors: SponsorSet[]; banners: SavedBanner[]; shoutouts: SavedShoutout[] }

export const EMPTY_LIBRARY: Library = { sponsors: [], banners: [], shoutouts: [] }
export const LIBRARY_KEY = 'cs.library.v1'

/** A library read back from storage, with anything damaged dropped. */
export function cleanLibrary(raw: unknown): Library {
  if (!raw || typeof raw !== 'object') return EMPTY_LIBRARY
  const o = raw as Record<string, unknown>
  const list = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is Record<string, unknown> => !!x && typeof x === 'object' && typeof (x as { id?: unknown }).id === 'string') : [])
  const str = (v: unknown) => (typeof v === 'string' ? v : '')
  return {
    sponsors: list(o.sponsors).map((s) => ({ id: s.id as string, name: str(s.name), heading: str(s.heading), items: (Array.isArray(s.items) ? s.items : []).flatMap((i): { name: string; logoUrl: string | null }[] => (i && typeof i === 'object' && (str((i as Record<string, unknown>).name) || str((i as Record<string, unknown>).logoUrl)) ? [{ name: str((i as Record<string, unknown>).name), logoUrl: str((i as Record<string, unknown>).logoUrl) || null }] : [])) })).filter((s) => s.items.length > 0),
    banners: list(o.banners).map((b) => ({ id: b.id as string, text: str(b.text), imageUrl: str(b.imageUrl) || null })).filter((b) => b.text || b.imageUrl),
    shoutouts: list(o.shoutouts).map((s) => ({ id: s.id as string, name: str(s.name), message: str(s.message) })).filter((s) => s.name && s.message),
  }
}

/** "Pepsi, Dream11, Tata" into sponsor entries. */
export const sponsorsFromNames = (text: string) => text.split(',').map((n) => n.trim()).filter(Boolean).slice(0, 6).map((name) => ({ name, logoUrl: null as string | null }))

export const newId = () => `l${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`
