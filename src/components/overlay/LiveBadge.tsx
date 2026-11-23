import type { MatchState } from '../../lib/types'

const BADGE_H = 36

/** While the match is on (in play, or in a break between innings / for rain), the broadcast says so, as on Hotstar. */
export function isOnAir(state: MatchState): boolean {
  return state.status === 'Live' || state.status === 'InningsBreak' || state.status === 'RainDelay' || state.status === 'Paused'
}

/**
 * Hotstar-style "LIVE" tag: a red pill with a pulsing white dot. It sits in the LIVE row (see LiveRow) at the right end of the over timeline.
 * Not shown before the match starts or after it ends (the picture is then a preview or a replay, not live).
 */
export function LiveBadge({ state }: { state: MatchState }) {
  if (!isOnAir(state)) return null
  return (
    <div data-testid="live-badge" aria-label="Live" className="font-display"
      style={{
        height: BADGE_H, padding: '0 16px 0 12px', display: 'flex', alignItems: 'center', gap: 9, flexShrink: 0,
        background: 'linear-gradient(180deg, #ef233c, #c1121f)', color: '#fff', borderRadius: 6, boxShadow: '0 4px 14px rgba(0,0,0,.45)',
        fontSize: 24, fontWeight: 800, letterSpacing: 3, lineHeight: 1,
      }}>
      <style>{'@keyframes live-dot { 0%, 100% { opacity: 1; transform: scale(1) } 50% { opacity: .25; transform: scale(.7) } }'}</style>
      <span aria-hidden style={{ width: 12, height: 12, borderRadius: '50%', background: '#fff', boxShadow: '0 0 8px #fff', animation: 'live-dot 1.2s ease-in-out infinite' }} />
      LIVE
    </div>
  )
}
