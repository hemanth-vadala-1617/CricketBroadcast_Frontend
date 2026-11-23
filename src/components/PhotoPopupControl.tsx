import { useState } from 'react'
import { Eye, EyeOff, Image as ImageIcon } from 'lucide-react'
import { api, errorMessage } from '../lib/api'
import type { MatchState } from '../lib/types'
import { assetUrl, cn } from '../lib/utils'
import { toast } from '../store/useToast'
import { Badge, Button, Field, ImageUpload, Input } from './ui'

const MAX_RECENT = 8
const recentKey = (matchId: string) => `cs.photos.${matchId}`

function loadRecent(matchId: string): string[] {
  try { const v = JSON.parse(localStorage.getItem(recentKey(matchId)) ?? '[]') as unknown; return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [] } catch { return [] }
}
function saveRecent(matchId: string, urls: string[]) {
  try { localStorage.setItem(recentKey(matchId), JSON.stringify(urls.slice(0, MAX_RECENT))) } catch { /* private mode */ }
}

/**
 * Pop a photo up on the stream during play: upload it (no cropping, so it is quick), add a caption, SHOW / HIDE.
 * Photos already used in this match stay one click away.
 */
export function PhotoPopupControl({ state, apply, compact = false }: { state: MatchState; apply: (s: MatchState) => void; compact?: boolean }) {
  const matchId = state.matchId
  const g = state.graphics.Photo
  const onAir = g?.isVisible === true
  const airedUrl = typeof g?.payload?.url === 'string' ? g.payload.url : null
  const [url, setUrl] = useState<string | null>(airedUrl)
  const [caption, setCaption] = useState(typeof g?.payload?.caption === 'string' ? g.payload.caption : '')
  const [recent, setRecent] = useState<string[]>(() => loadRecent(matchId))
  const [busy, setBusy] = useState<'show' | 'hide' | null>(null)

  const pick = (u: string | null) => {
    setUrl(u)
    if (u && !recent.includes(u)) { const next = [u, ...recent].slice(0, MAX_RECENT); setRecent(next); saveRecent(matchId, next) }
  }

  async function send(isVisible: boolean) {
    setBusy(isVisible ? 'show' : 'hide')
    try {
      apply(await api.put<MatchState>(`/api/graphics/match/${matchId}/Photo`, isVisible ? { isVisible, payload: { url, caption: caption.trim() || null } } : { isVisible: false }))
      toast.success(isVisible ? 'Photo on air' : 'Photo hidden')
    } catch (e) { toast.error(errorMessage(e)) } finally { setBusy(null) }
  }

  return (
    <div className="flex flex-col gap-3" data-testid="photo-popup-control">
      {!compact && (
        <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-slate-500">
          <ImageIcon className="size-4" aria-hidden />Photo pop-up<Badge tone={onAir ? 'green' : 'gray'}>{onAir ? 'ON AIR' : 'off'}</Badge>
        </h2>
      )}
      <ImageUpload label="Photo" preset={null} value={url} onChange={pick} hint="Crowd, player, sponsor... PNG, JPEG, WebP or GIF up to 5 MB. Shown big in the middle of the picture." />
      {recent.length > 1 && (
        <div className="flex flex-wrap gap-2" aria-label="Photos used in this match">
          {recent.map((u) => (
            <button key={u} type="button" onClick={() => setUrl(u)} aria-label="Use this photo" aria-pressed={u === url}
              className={cn('size-14 overflow-hidden rounded-md border-2 bg-slate-100', u === url ? 'border-brand' : 'border-transparent hover:border-slate-300')}>
              <img src={assetUrl(u)} alt="" className="size-full object-cover" />
            </button>
          ))}
        </div>
      )}
      <Field label="Caption (optional)">{(id) => <Input id={id} value={caption} maxLength={100} onChange={(e) => setCaption(e.target.value)} placeholder="e.g. Fans light up the stands" />}</Field>
      <div className="flex flex-wrap gap-2">
        <Button variant="success" disabled={!url} loading={busy === 'show'} onClick={() => void send(true)}><Eye className="size-4" aria-hidden />{onAir && url !== airedUrl ? 'Switch photo' : 'Show photo'}</Button>
        <Button variant="danger" disabled={!onAir} loading={busy === 'hide'} onClick={() => void send(false)}><EyeOff className="size-4" aria-hidden />Hide photo</Button>
      </div>
    </div>
  )
}
