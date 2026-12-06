import type { CSSProperties } from 'react'
import type { MatchState } from '../../lib/types'
import { assetUrl } from '../../lib/utils'

/** What the Photo graphic carries: the uploaded image and an optional caption. */
export type PhotoSize = 'full' | 'large' | 'small'
export interface PhotoPayload { url: string; caption?: string | null; size: PhotoSize }

export function photoPayload(state: MatchState): PhotoPayload | null {
  const p = state.graphics.Photo?.payload
  const size: PhotoSize = p?.size === 'full' || p?.size === 'large' ? p.size : 'small'   // nothing sent = the small frame, as before
  return p && typeof p.url === 'string' && p.url ? { url: p.url, caption: typeof p.caption === 'string' ? p.caption : null, size } : null
}

/**
 * Dims and blurs everything behind a photo so the photo is what you look at. The blur softens the overlay's own graphics (score bar, cards)
 * and, in the browser preview, the pitch picture. In OBS the video itself sits outside this page and cannot be blurred from here, so the
 * dark wash does that job: it darkens the video as well as the graphics.
 */
function Backdrop() {
  return <div data-testid="photo-backdrop" aria-hidden style={{ position: 'absolute', inset: 0, background: 'rgba(3,8,24,.62)', backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)', pointerEvents: 'none' }} />
}

/** A photo popped up over the picture during play (crowd, player, sponsor), framed in the theme colours with a caption plate. */
export function PhotoPopup({ state }: { state: MatchState }) {
  const photo = photoPayload(state)
  if (!photo) return null
  const { theme } = state
  if (photo.size !== 'small') return <BigPhoto photo={photo} state={state} />
  return (
    <>
    <Backdrop />
    // Sits in the clear space between the scorebug (top) and the batter / bowler cards (bottom), so neither is covered.
    <div data-testid="photo-popup" style={{ position: 'absolute', left: 0, right: 0, top: 300, display: 'flex', justifyContent: 'center', pointerEvents: 'none' }}>
      <figure style={{ margin: 0, maxWidth: 1180, filter: 'drop-shadow(0 22px 40px rgba(0,0,0,.65))' }}>
        <div style={{ padding: 10, borderRadius: 18, background: `linear-gradient(135deg, ${theme.accentColor}, ${theme.primaryColor})` }}>
          <img src={assetUrl(photo.url)} alt="" style={{ display: 'block', maxWidth: 1160, maxHeight: photo.caption ? 360 : 420, borderRadius: 10, objectFit: 'contain', background: '#000' }} />
        </div>
        {photo.caption && (
          <figcaption className="font-display" data-testid="photo-caption" style={{ margin: '-6px auto 0', width: 'fit-content', maxWidth: 1100, padding: '8px 34px', background: theme.secondaryColor, color: '#fff', fontSize: 40, fontWeight: 700, letterSpacing: 2, textTransform: 'uppercase', textAlign: 'center', borderRadius: '0 0 12px 12px', borderTop: `4px solid ${theme.accentColor}`, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {photo.caption}
          </figcaption>
        )}
      </figure>
    </div>
    </>
  )
}

const plate = (theme: MatchState['theme']): CSSProperties => ({ width: 'fit-content', maxWidth: '88%', padding: '10px 44px', background: theme.secondaryColor, color: '#fff', fontSize: 54, fontWeight: 700, letterSpacing: 3, textTransform: 'uppercase', textAlign: 'center', borderTop: `5px solid ${theme.accentColor}`, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', boxShadow: '0 10px 30px rgba(0,0,0,.5)' })

/**
 * The big photo: the whole picture ("full", edge to edge) or three quarters of it ("large", framed in the middle).
 * The photo is never cropped: it is shown whole over a blurred, darkened copy of itself, so any shape of photo fills the screen nicely.
 */
function BigPhoto({ photo, state }: { photo: PhotoPayload; state: MatchState }) {
  const { theme } = state
  const src = assetUrl(photo.url)
  const full = photo.size === 'full'
  const w = full ? 1920 : 1440
  const h = full ? 1080 : 810
  return (
    <>
    {!full && <Backdrop />}
    <div data-testid="photo-popup" data-size={photo.size} style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', pointerEvents: 'none' }}>
      <figure style={{ margin: 0, position: 'relative', width: w, height: h, overflow: 'hidden', borderRadius: full ? 0 : 22, border: full ? 'none' : `8px solid ${theme.accentColor}`, boxShadow: full ? 'none' : '0 30px 70px rgba(0,0,0,.7)', background: '#000' }}>
        <img src={src} alt="" aria-hidden style={{ position: 'absolute', inset: -40, width: 'calc(100% + 80px)', height: 'calc(100% + 80px)', objectFit: 'cover', filter: 'blur(36px) brightness(.45)' }} />
        <img src={src} alt="" data-testid="photo-main" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain' }} />
        {photo.caption && (
          <figcaption className="font-display" data-testid="photo-caption" style={{ ...plate(theme), position: 'absolute', left: '50%', bottom: full ? 46 : 22, transform: 'translateX(-50%)', borderRadius: 12 }}>
            {photo.caption}
          </figcaption>
        )}
      </figure>
    </div>
    </>
  )
}
