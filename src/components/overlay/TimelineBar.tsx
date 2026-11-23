import type { MatchState } from '../../lib/types'
import { BallChipView } from './BallChipView'
import { BAR_H, STRIP_H } from './Scorebug'

/** Twin Shields: the over timeline is the row right under the info strip. */
export const TIMELINE_TOP = BAR_H + STRIP_H
export const TIMELINE_H = 64

/** A hollow circle for a legal ball still to be bowled in the current over (as on the TV graphic). */
function EmptySlot({ size }: { size: number }) {
  return <span data-testid="empty-slot" style={{ width: size, height: size, flexShrink: 0, borderRadius: '50%', border: '3px solid rgba(255,255,255,.55)', boxSizing: 'border-box' }} />
}

/** The last two overs ball by ball: "OV 95 ● ● ● = 6 | THIS OVER ● ● ○ ○ = 5". */
export function TimelineBar({ state }: { state: MatchState }) {
  const { theme, timeline, ballsPerOver } = state
  return (
    <div data-testid="timeline" style={{ position: 'absolute', left: 0, right: 0, top: TIMELINE_TOP, height: TIMELINE_H, display: 'flex', alignItems: 'center', gap: 26, padding: '0 40px', background: 'rgba(11,18,32,.86)', color: '#fff', boxSizing: 'border-box' }}>
      {timeline.length === 0 && <span className="font-display" style={{ fontSize: 26, opacity: 0.75 }}>First ball awaited</span>}
      {timeline.map((o, i) => {
        const remaining = o.isCompleted ? 0 : Math.max(0, ballsPerOver - (o.legalBalls ?? o.balls.length))
        const current = !o.isCompleted && i === timeline.length - 1
        return (
          <div key={o.overNumber} style={{ display: 'flex', alignItems: 'center', gap: 10, paddingLeft: i ? 26 : 0, borderLeft: i ? '2px solid #334155' : 'none' }}>
            <span className="font-display" style={{ fontSize: 26, fontWeight: 700, letterSpacing: 1, color: current ? theme.accentColor : '#94a3b8' }}>{current ? 'THIS OVER' : `OV ${o.overNumber}`}</span>
            {o.balls.map((b, j) => <BallChipView key={j} chip={b} size={46} />)}
            {Array.from({ length: remaining }, (_, j) => <EmptySlot key={`e${j}`} size={46} />)}
            <span className="font-display" style={{ fontSize: 28, fontWeight: 700, color: '#94a3b8' }}>{`= ${o.runs}`}</span>
          </div>
        )
      })}
    </div>
  )
}
