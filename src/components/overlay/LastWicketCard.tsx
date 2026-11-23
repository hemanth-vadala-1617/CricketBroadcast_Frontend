import type { MatchState } from '../../lib/types'
import { PlayerAvatar } from './OverlayBits'
import { lastWicket } from './twinShields'

/** Twin Shields: the batter out last, as a round photo with a LAST WICKET tag and his innings under it (right side, under the strips). */
export function LastWicketCard({ state, top }: { state: MatchState; top: number }) {
  const w = lastWicket(state)
  if (!w) return null
  return (
    <div data-testid="last-wicket" style={{ position: 'absolute', right: 40, top, width: 250, display: 'flex', flexDirection: 'column', alignItems: 'center', color: '#fff', filter: 'drop-shadow(0 12px 24px rgba(0,0,0,.6))' }}>
      <span style={{ position: 'relative' }}>
        <PlayerAvatar photoUrl={w.photoUrl} size={170} ring="linear-gradient(135deg, #fde047, #ef4444)" label={w.name} />
        <span className="font-display" style={{ position: 'absolute', left: '50%', bottom: -12, transform: 'translateX(-50%)', padding: '1px 12px', borderRadius: 6, background: '#ef4444', fontSize: 16, fontWeight: 700, letterSpacing: 3, whiteSpace: 'nowrap' }}>LAST WICKET</span>
      </span>
      <span style={{ marginTop: 20, width: '100%', padding: '8px 12px', boxSizing: 'border-box', borderRadius: 10, background: 'rgba(11,18,32,.9)', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <span className="font-display" style={{ maxWidth: '100%', fontSize: 32, fontWeight: 700, lineHeight: 1.1, textTransform: 'uppercase', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{w.name}</span>
        <span className="font-display" style={{ fontSize: 28, fontWeight: 700, color: '#fde047' }}>{`${w.runs} (${w.balls})`}</span>
        {w.dismissal && <span style={{ maxWidth: '100%', fontSize: 16, fontWeight: 600, color: '#cbd5e1', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{w.dismissal}</span>}
      </span>
    </div>
  )
}
