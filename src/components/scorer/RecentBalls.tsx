import { History } from 'lucide-react'
import type { MatchState } from '../../lib/types'
import { Button, Card } from '../ui'
import { BallChip } from './ScoreStrip'

/** The last five balls, each with a way to fix it. Later balls are replayed on top of the fix by the server. */
export function RecentBalls({ state, busy, onFix, onUndo }: { state: MatchState; busy: boolean; onFix: (ballId: string) => void; onUndo: () => void }) {
  const balls = state.recentBalls ?? []
  if (balls.length === 0) return null
  const newestFirst = [...balls].reverse()
  return (
    <Card className="p-4" data-testid="recent-balls">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-slate-500"><History className="size-4" aria-hidden />Last 5 balls</h2>
        <Button size="sm" variant="warning" disabled={busy || !state.actions.canUndo} onClick={onUndo}>Undo last ball</Button>
      </div>
      <ul className="divide-y divide-slate-200">
        {newestFirst.map((b) => (
          <li key={b.ballId} className="flex items-center gap-3 py-2">
            <span className="w-10 shrink-0 text-sm font-semibold text-slate-500">{b.over}</span>
            <BallChip label={b.label} kind={b.kind} />
            <span className="min-w-0 flex-1 truncate text-sm text-slate-700">{b.bowler} to {b.batter}</span>
            <Button size="sm" variant="secondary" disabled={busy} aria-label={`Fix ball ${b.over}`} onClick={() => onFix(b.ballId)}>Fix this ball</Button>
          </li>
        ))}
      </ul>
    </Card>
  )
}
