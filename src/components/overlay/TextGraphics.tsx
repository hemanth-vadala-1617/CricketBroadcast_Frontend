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

/**
 * Thank-you for a new YouTube subscriber: one full-width ribbon. A red "THANK YOU FOR SUBSCRIBING" slash on the left and a gold bell block
 * on the right sit on ONE white name bar, so the angled cuts show the bar (never the picture) and there is no gap anywhere.
 */
export function SubscriberCard({ state }: { state: MatchState }) {
  const name = text(state, 'Subscriber')
  if (!name) return null
  const gold = state.theme.accentColor
  return (
    <div data-testid="subscriber-card" style={{ position: 'absolute', left: 0, right: 0, bottom: 380, height: 184, color: '#fff', filter: 'drop-shadow(0 20px 44px rgba(0,0,0,.55))' }}>
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg,#ffffff,#e9edf6)', borderTop: `8px solid ${gold}`, borderBottom: `8px solid ${gold}`, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 340px 0 640px' }}>
        <span className="font-display" data-testid="subscriber-name" style={{ fontSize: 116, fontWeight: 700, letterSpacing: 8, color: '#0c1838', textTransform: 'uppercase', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100%' }}>{name}</span>
      </div>
      <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 600, background: '#e62117', clipPath: 'polygon(0 0,100% 0,calc(100% - 60px) 100%,0 100%)', display: 'flex', alignItems: 'center', gap: 28, paddingLeft: 80, boxSizing: 'border-box' }}>
        <svg width="92" height="92" viewBox="0 0 24 24" aria-hidden><rect x="1" y="4" width="22" height="16" rx="5" fill="#fff" /><path d="M10 8.6v6.8l6-3.4z" fill="#e62117" /></svg>
        <div className="font-display" style={{ lineHeight: 1, fontWeight: 700, fontSize: 60, letterSpacing: 4 }}>THANK YOU<div style={{ fontSize: 30, fontWeight: 500, letterSpacing: 6, marginTop: 8 }}>FOR SUBSCRIBING</div></div>
      </div>
      <div style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: 300, background: gold, clipPath: 'polygon(60px 0,100% 0,100% 100%,0 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', paddingLeft: 40, boxSizing: 'border-box' }}>
        <svg width="88" height="88" viewBox="0 0 24 24" fill="none" stroke="#0c1838" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8" /><path d="M10.3 20a2 2 0 0 0 3.4 0" /></svg>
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
