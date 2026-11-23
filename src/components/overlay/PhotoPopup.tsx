import type { MatchState } from '../../lib/types'
import { assetUrl } from '../../lib/utils'

/** What the Photo graphic carries: the uploaded image and an optional caption. */
export interface PhotoPayload { url: string; caption?: string | null }

export function photoPayload(state: MatchState): PhotoPayload | null {
  const p = state.graphics.Photo?.payload
  return p && typeof p.url === 'string' && p.url ? { url: p.url, caption: typeof p.caption === 'string' ? p.caption : null } : null
}

/** A photo popped up over the picture during play (crowd, player, sponsor), framed in the theme colours with a caption plate. */
export function PhotoPopup({ state }: { state: MatchState }) {
  const photo = photoPayload(state)
  if (!photo) return null
  const { theme } = state
  return (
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
  )
}
