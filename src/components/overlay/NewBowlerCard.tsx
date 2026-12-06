import { useEffect, useRef, useState } from 'react'
import type { Bowler, MatchState } from '../../lib/types'
import { assetUrl, initials } from '../../lib/utils'
import { TeamLogo } from './OverlayBits'
import { EVENT_MS } from './EventBurst'
import { NEW_BOWLER_MS, detectNewBowler, type BowlerWatch } from './newBowler'

/**
 * Watches the match state for a different bowler taking the ball and returns him for NEW_BOWLER_MS. After a wicket on the last
 * ball of an over it waits for the OUT burst to clear, the same way the new batter does.
 */
export function useNewBowler(state: MatchState, enabled: boolean): Bowler | null {
  const watch = useRef<BowlerWatch | null>(null)
  const [shown, setShown] = useState<Bowler | null>(null)
  const timers = useRef<number[]>([])

  useEffect(() => {
    const next = detectNewBowler(watch.current, state)
    watch.current = next.watch
    if (!next.arrival || !enabled) return
    const bowler = next.arrival
    const wait = state.lastBall?.kind === 'Wicket' ? EVENT_MS + 200 : 0
    timers.current.forEach(window.clearTimeout)
    timers.current = [
      window.setTimeout(() => setShown(bowler), wait),
      window.setTimeout(() => setShown(null), wait + NEW_BOWLER_MS),
    ]
  }, [state, enabled])

  useEffect(() => () => { timers.current.forEach(window.clearTimeout) }, [])
  return shown
}

const CARD_W = 560

/** "New bowler" introduction on the right, the mirror of the new batter card on the left: photo, name plate, figures so far. */
export function NewBowlerCard({ bowler, state }: { bowler: Bowler; state: MatchState }) {
  const { theme } = state
  const team = state.innings!.bowlingTeam
  const photo = assetUrl(bowler.photoUrl)
  const parts = bowler.name.trim().split(/\s+/)
  const firstLine = parts.slice(0, -1).join(' ')
  const lastLine = parts.at(-1) ?? ''
  const gold = theme.accentColor
  const bowled = bowler.overs !== '0.0' && bowler.overs !== '0'
  const rows: [string, string][] = bowled
    ? [['OVERS', bowler.overs], ['MAIDENS', String(bowler.maidens)], ['RUNS', String(bowler.runs)], ['WICKETS', String(bowler.wickets)], ['ECONOMY', bowler.economy.toFixed(2)]]
    : []
  return (
    <div data-testid="new-bowler-card" style={{ position: 'absolute', right: 60, top: 298, width: CARD_W, color: '#fff', animation: `new-bowler-in ${NEW_BOWLER_MS}ms cubic-bezier(.2,.9,.3,1) both`, filter: 'drop-shadow(0 18px 34px rgba(0,0,0,.6))' }}>
      <div style={{ clipPath: 'polygon(4% 0, 100% 0, 100% 100%, 0 100%)', background: `linear-gradient(200deg, color-mix(in srgb, ${theme.primaryColor} 55%, #04102e), #04102e 70%)`, border: `3px solid ${gold}` }}>
        <div style={{ position: 'relative', height: 300, overflow: 'hidden' }}>
          <div style={{ position: 'absolute', right: 18, top: 16, zIndex: 2 }}><TeamLogo team={team} size={84} /></div>
          {photo
            ? <img src={photo} alt="" style={{ position: 'absolute', right: 90, bottom: 0, height: 300, objectFit: 'contain', objectPosition: 'bottom right' }} />
            : <span className="font-display" style={{ position: 'absolute', right: 130, bottom: 30, fontSize: 150, fontWeight: 700, color: 'rgba(255,255,255,.3)' }}>{initials(bowler.name)}</span>}
          <span className="font-display" style={{ position: 'absolute', left: 18, bottom: 14, padding: '2px 14px', background: gold, color: '#000', fontSize: 26, fontWeight: 700, letterSpacing: 3 }}>NEW BOWLER</span>
        </div>
        <div className="font-display" style={{ padding: '12px 22px 10px', background: 'linear-gradient(270deg, rgba(255,255,255,.12), transparent)', borderTop: `3px solid ${gold}`, textTransform: 'uppercase', lineHeight: 1.02 }}>
          {firstLine && <div style={{ fontSize: 34, fontWeight: 500, letterSpacing: 2 }}>{firstLine}</div>}
          <div style={{ fontSize: 60, fontWeight: 700, letterSpacing: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{lastLine}</div>
        </div>
        {rows.length > 0 && (
          <div className="font-display" style={{ padding: '10px 22px 18px' }}>
            <div style={{ fontSize: 26, fontWeight: 700, letterSpacing: 2, color: gold, marginBottom: 4 }}>THIS MATCH</div>
            {rows.map(([label, value]) => (
              <div key={label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 28, fontWeight: 500, borderTop: '1px solid rgba(255,255,255,.28)', padding: '3px 0' }}>
                <span>{label}</span><span style={{ fontWeight: 700 }}>{value}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
