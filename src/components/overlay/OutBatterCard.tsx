import { useEffect, useRef, useState } from 'react'
import type { MatchState, OutBatter } from '../../lib/types'
import { assetUrl, initials } from '../../lib/utils'
import { TeamLogo } from './OverlayBits'
import { EVENT_MS } from './EventBurst'

/** How long the dismissed batter's card stays on air. */
export const OUT_CARD_MS = 6500

/** The OUT card waits for the big OUT! burst to clear. */
export const OUT_CARD_DELAY_MS = EVENT_MS + 200

/** A dismissal that has not been shown yet (ids are new for every dismissal), or null. */
export function freshDismissal(state: MatchState, seen: ReadonlySet<string>): OutBatter | null {
  const d = state.lastDismissal
  return d && !seen.has(d.id) ? d : null
}

/**
 * Shows each NEW dismissal once, after the OUT! burst. Nothing replays on a page load or reconnect: dismissals already in the
 * first state seen are only remembered.
 */
export function useOutBatter(state: MatchState, enabled: boolean): OutBatter | null {
  const seen = useRef<Set<string> | null>(null)
  seen.current ??= new Set(state.lastDismissal ? [state.lastDismissal.id] : [])
  const timers = useRef<number[]>([])
  const [shown, setShown] = useState<OutBatter | null>(null)

  useEffect(() => {
    const d = freshDismissal(state, seen.current!)
    if (!d) return
    seen.current!.add(d.id)
    if (!enabled) return
    timers.current.forEach(window.clearTimeout)
    timers.current = [
      window.setTimeout(() => setShown(d), state.lastBall?.kind === 'Wicket' ? OUT_CARD_DELAY_MS : 300),
      window.setTimeout(() => setShown(null), (state.lastBall?.kind === 'Wicket' ? OUT_CARD_DELAY_MS : 300) + OUT_CARD_MS),
    ]
  }, [state, enabled])

  useEffect(() => () => { timers.current.forEach(window.clearTimeout) }, [])
  // an undone wicket takes its card off air straight away
  return shown && state.lastDismissal?.id === shown.id ? shown : null
}

/** IPL / World Cup style card for the batter who has just been dismissed: photo, how he was out and his innings in figures. */
export function OutBatterCard({ out, state }: { out: OutBatter; state: MatchState }) {
  const team = state.innings?.battingTeam
  const photo = assetUrl(out.photoUrl)
  const accent = state.theme.accentColor
  const stat = (label: string, value: string | number) => (
    <div style={{ flex: 1, textAlign: 'center', borderLeft: '1px solid rgba(255,255,255,.22)' }}>
      <div style={{ fontSize: 22, fontWeight: 600, letterSpacing: 3, color: 'rgba(255,255,255,.7)' }}>{label}</div>
      <div style={{ fontSize: 40, fontWeight: 700 }}>{value}</div>
    </div>
  )
  return (
    <div data-testid="out-batter-card" className="font-display" style={{ position: 'absolute', right: 40, top: 298, width: 700, color: '#fff', animation: `ms-in ${OUT_CARD_MS}ms cubic-bezier(.2,.9,.3,1) both`, filter: 'drop-shadow(0 16px 30px rgba(0,0,0,.6))', textTransform: 'uppercase' }}>
      <div style={{ display: 'flex', alignItems: 'stretch', background: `linear-gradient(120deg, #450a0a, #7f1d1d 45%, color-mix(in srgb, ${state.theme.primaryColor} 60%, #0b1020))`, border: '3px solid #ef4444', borderRadius: 14, overflow: 'hidden' }}>
        <div style={{ position: 'relative', width: 230, flexShrink: 0, background: 'rgba(0,0,0,.25)' }}>
          {photo
            ? <img src={photo} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top center' }} />
            : <span style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontSize: 110, fontWeight: 700, color: 'rgba(255,255,255,.35)' }}>{initials(out.name)}</span>}
          <span style={{ position: 'absolute', left: 0, top: 14, padding: '2px 18px', background: '#ef4444', fontSize: 34, fontWeight: 800, letterSpacing: 6 }}>OUT</span>
        </div>
        <div style={{ flex: 1, minWidth: 0, padding: '14px 22px 12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {team && <TeamLogo team={team} size={46} />}
            <div style={{ minWidth: 0, fontSize: 46, fontWeight: 700, lineHeight: 1.05, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{out.name}</div>
          </div>
          <div data-testid="out-dismissal" style={{ marginTop: 4, fontSize: 26, fontWeight: 500, letterSpacing: 1, textTransform: 'none', color: '#fecaca', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{out.dismissalText}</div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginTop: 6 }}>
            <span data-testid="out-runs" style={{ fontSize: 96, fontWeight: 800, lineHeight: 1, color: accent }}>{out.runs}</span>
            <span style={{ fontSize: 40, fontWeight: 600 }}>({out.balls})</span>
          </div>
          <div style={{ display: 'flex', marginTop: 10, paddingTop: 8, borderTop: '1px solid rgba(255,255,255,.22)' }}>
            {stat('4s', out.fours)}
            {stat('6s', out.sixes)}
            {stat('SR', Number(out.strikeRate).toFixed(2))}
          </div>
          {out.fallOfWicket && <div style={{ marginTop: 8, fontSize: 22, fontWeight: 600, letterSpacing: 2, color: 'rgba(255,255,255,.8)' }}>Fall of wicket {out.fallOfWicket}</div>}
        </div>
      </div>
    </div>
  )
}
