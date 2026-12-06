import type { MatchState } from '../../lib/types'

const text = (state: MatchState, key: 'Disclaimer' | 'PitchReport' | 'Subscriber' | 'Alert') => {
  const t = state.graphics[key]?.payload?.text
  return typeof t === 'string' ? t.trim() : ''
}

/** Small print in the clear band under the score bar (the bottom is taken by the stats footer). The producer types it. */
export function DisclaimerBar({ state }: { state: MatchState }) {
  const t = text(state, 'Disclaimer')
  if (!t) return null
  return (
    <div data-testid="disclaimer" style={{ position: 'absolute', left: 40, right: 40, top: 268, padding: '3px 22px', borderRadius: 8, background: 'rgba(4,10,30,.82)', borderLeft: `6px solid ${state.theme.accentColor}`, color: '#fff', font: '500 21px/1.25 system-ui, sans-serif', letterSpacing: .3, textAlign: 'center' }}>
      <b style={{ color: state.theme.accentColor, letterSpacing: 2, marginRight: 14 }}>DISCLAIMER</b>{t}
    </div>
  )
}

/** "Pitch report" card in the middle at the top, under the score bar. */
export function PitchCard({ state }: { state: MatchState }) {
  const t = text(state, 'PitchReport')
  if (!t) return null
  const { theme } = state
  return (
    <div data-testid="pitch-card" style={{ position: 'absolute', left: '50%', top: 298, transform: 'translateX(-50%)', width: 640, color: '#fff', filter: 'drop-shadow(0 18px 34px rgba(0,0,0,.6))' }}>
      <div style={{ border: `3px solid ${theme.accentColor}`, borderRadius: 14, overflow: 'hidden', background: `linear-gradient(160deg, color-mix(in srgb, ${theme.primaryColor} 55%, #04102e), #04102e 75%)` }}>
        <div className="font-display" style={{ padding: '6px 22px', background: theme.accentColor, color: '#000', fontSize: 30, fontWeight: 700, letterSpacing: 4 }}>PITCH REPORT</div>
        <div className="font-display" style={{ padding: '16px 24px 20px', fontSize: 46, fontWeight: 600, lineHeight: 1.15, textTransform: 'uppercase', letterSpacing: 1.5 }}>{t}</div>
      </div>
    </div>
  )
}

/** Thank-you for a new YouTube subscriber, lower third in the middle. */
export function SubscriberCard({ state }: { state: MatchState }) {
  const name = text(state, 'Subscriber')
  if (!name) return null
  const { theme } = state
  return (
    <div data-testid="subscriber-card" style={{ position: 'absolute', left: '50%', bottom: 380, transform: 'translateX(-50%)', minWidth: 760, maxWidth: 1400, color: '#fff', filter: 'drop-shadow(0 14px 30px rgba(0,0,0,.6))' }}>
      <div style={{ display: 'flex', alignItems: 'stretch', borderRadius: 16, overflow: 'hidden', border: `3px solid ${theme.accentColor}`, background: `linear-gradient(90deg, ${theme.primaryColor}, #04102e)` }}>
        <div style={{ display: 'grid', placeItems: 'center', width: 130, background: '#e62117' }} aria-hidden>
          <svg width="64" height="64" viewBox="0 0 24 24"><path fill="#fff" d="M9.5 7.5v9l7.5-4.5z" /></svg>
        </div>
        <div className="font-display" style={{ padding: '12px 36px 14px', textTransform: 'uppercase', lineHeight: 1.05 }}>
          <div style={{ fontSize: 30, fontWeight: 600, letterSpacing: 4, color: theme.accentColor }}>THANK YOU FOR SUBSCRIBING</div>
          <div style={{ fontSize: 76, fontWeight: 700, letterSpacing: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 1200 }}>{name}</div>
        </div>
      </div>
    </div>
  )
}

/** Big flashing alert across the middle of the picture ("WICKET ALERT", "BIG OVER COMING"...). Red for a wicket, gold for anything else. */
export function AlertBanner({ state }: { state: MatchState }) {
  const t = text(state, 'Alert')
  if (!t) return null
  const wicket = state.graphics.Alert?.payload?.tone === 'wicket'
  const base = wicket ? '#c1121f' : state.theme.accentColor
  const ink = wicket ? '#fff' : '#101010'
  return (
    <div data-testid="alert-banner" data-tone={wicket ? 'wicket' : 'info'} role="alert" style={{ position: 'absolute', left: 0, right: 0, top: 420, height: 190, display: 'grid', placeItems: 'center', animation: 'alert-flash 900ms ease-in-out infinite', filter: 'drop-shadow(0 18px 40px rgba(0,0,0,.6))' }}>
      <div style={{ position: 'absolute', inset: 0, background: `repeating-linear-gradient(115deg, ${base} 0 40px, color-mix(in srgb, ${base} 78%, #000) 40px 80px)`, backgroundSize: '160px 100%', animation: 'alert-stripes 2.4s linear infinite', borderTop: `8px solid ${wicket ? '#fff' : '#101010'}`, borderBottom: `8px solid ${wicket ? '#fff' : '#101010'}` }} />
      <span className="font-display" style={{ position: 'relative', color: ink, fontSize: 124, fontWeight: 800, letterSpacing: 10, textTransform: 'uppercase', whiteSpace: 'nowrap', maxWidth: 1800, overflow: 'hidden', textOverflow: 'ellipsis', textShadow: wicket ? '0 4px 0 rgba(0,0,0,.35)' : 'none' }}>{t}</span>
    </div>
  )
}
