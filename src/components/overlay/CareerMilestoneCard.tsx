import type { MatchState } from '../../lib/types'
import { assetUrl, initials } from '../../lib/utils'
import { careerMilestoneView } from './careerMilestone'

const num = (n: number) => n.toLocaleString('en-US')

/**
 * "49 centuries - 1 more to reach 50": the player, what is counted, the count so far and how many are still pending.
 * Centered under the score bar; the producer shows and hides it. When the count has reached the milestone it turns to "MILESTONE REACHED".
 */
export function CareerMilestoneCard({ state }: { state: MatchState }) {
  const v = careerMilestoneView(state)
  if (!v) return null
  const { theme } = state
  const photo = assetUrl(v.photoUrl)
  const accent = v.reached ? '#22c55e' : theme.accentColor
  return (
    <div data-testid="career-milestone" data-reached={v.reached} style={{ position: 'absolute', left: '50%', top: 298, transform: 'translateX(-50%)', width: 860, color: '#fff', filter: 'drop-shadow(0 18px 34px rgba(0,0,0,.6))' }}>
      <div style={{ border: `3px solid ${accent}`, borderRadius: 16, overflow: 'hidden', background: `linear-gradient(160deg, color-mix(in srgb, ${theme.primaryColor} 55%, #04102e), #04102e 75%)` }}>
        <div className="font-display" style={{ padding: '6px 24px', background: accent, color: '#000', fontSize: 30, fontWeight: 700, letterSpacing: 5 }}>{v.reached ? 'MILESTONE REACHED' : 'MILESTONE WATCH'}</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 24, padding: '18px 26px 8px' }}>
          <div style={{ width: 130, height: 130, borderRadius: '50%', overflow: 'hidden', flex: 'none', border: `4px solid ${accent}`, background: '#0b1630', display: 'grid', placeItems: 'center' }}>
            {photo ? <img src={photo} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <span className="font-display" style={{ fontSize: 52, fontWeight: 700, color: 'rgba(255,255,255,.8)' }}>{initials(v.name)}</span>}
          </div>
          <div className="font-display" style={{ flex: 1, minWidth: 0, textTransform: 'uppercase', lineHeight: 1.05 }}>
            <div style={{ fontSize: 46, fontWeight: 700, letterSpacing: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{v.name}</div>
            <div style={{ marginTop: 8, fontSize: 34, fontWeight: 500, letterSpacing: 2, color: 'rgba(255,255,255,.85)' }}>
              <b data-testid="career-current" style={{ color: accent, fontWeight: 700 }}>{num(v.current)}</b> career {v.stat.toLowerCase()}
            </div>
          </div>
          <div className="font-display" style={{ flex: 'none', textAlign: 'center', minWidth: 190, textTransform: 'uppercase', lineHeight: 1 }}>
            {v.reached ? (
              <>
                <div data-testid="career-remaining" style={{ fontSize: 76, fontWeight: 800, color: accent }}>{num(v.target)}</div>
                <div style={{ fontSize: 26, fontWeight: 600, letterSpacing: 3 }}>{v.stat} reached</div>
              </>
            ) : (
              <>
                <div data-testid="career-remaining" style={{ fontSize: 96, fontWeight: 800, color: accent }}>{num(v.remaining)}</div>
                <div style={{ fontSize: 26, fontWeight: 600, letterSpacing: 3 }}>to reach {num(v.target)}</div>
              </>
            )}
          </div>
        </div>
        <div style={{ padding: '4px 26px 22px' }}>
          <div role="progressbar" aria-label={`${v.stat} towards ${v.target}`} aria-valuemin={0} aria-valuemax={v.target} aria-valuenow={Math.min(v.current, v.target)} style={{ height: 16, borderRadius: 8, background: 'rgba(255,255,255,.18)', overflow: 'hidden' }}>
            <div style={{ width: `${v.progress * 100}%`, height: '100%', borderRadius: 8, background: accent }} />
          </div>
          <div className="font-display" style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, fontSize: 24, fontWeight: 600, letterSpacing: 2, color: 'rgba(255,255,255,.75)' }}>
            <span>0</span><span>{num(v.target)}</span>
          </div>
        </div>
      </div>
    </div>
  )
}
