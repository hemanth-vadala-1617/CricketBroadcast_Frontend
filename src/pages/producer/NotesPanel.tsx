import { NotebookPen } from 'lucide-react'
import { Badge, Button, Card } from '../../components/ui'
import type { MatchState } from '../../lib/types'
import { milestoneWatch } from './notes'
import { useLocal } from './useLocal'

/** Private to the producer: stays in this browser, never sent to the overlay. */
export function NotesPanel({ state }: { state: MatchState }) {
  const [notes, setNotes] = useLocal<string>(`cs.notes.${state.matchId}`, '')
  const watch = milestoneWatch(state)
  return (
    <Card className="p-4">
      <h2 className="mb-2 flex flex-wrap items-center gap-2 text-sm font-bold uppercase tracking-wide text-slate-500"><NotebookPen className="size-4" aria-hidden />Producer notes<Badge tone="red">PRIVATE · NEVER ON AIR</Badge></h2>
      <label htmlFor="producer-notes" className="sr-only">Producer notes</label>
      <textarea
        id="producer-notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={6} maxLength={4000}
        placeholder="Talking points, sponsor reads, names to mention…"
        className="ui-field w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-brand focus:outline-none focus:ring-2"
      />
      <div className="mt-2 flex items-center justify-between gap-2 text-xs text-slate-500">
        <span>Saved on this computer for this match</span>
        <Button size="sm" variant="secondary" disabled={!notes} onClick={() => setNotes('')}>Clear</Button>
      </div>
      <h3 className="mb-1 mt-4 text-xs font-bold uppercase tracking-wide text-slate-500">Close to a milestone</h3>
      {watch.length === 0
        ? <p className="text-sm text-slate-500">Nothing close right now. It updates with every ball.</p>
        : (
          <ul className="divide-y divide-slate-200" data-testid="milestone-watch">
            {watch.map((w) => (
              <li key={w.id} className="flex items-center justify-between gap-3 py-2">
                <div className="min-w-0"><div className="truncate font-semibold text-slate-900">{w.who}</div><div className="text-sm text-slate-600">{w.detail}</div></div>
                <Badge tone="amber">{w.togo} to go</Badge>
              </li>
            ))}
          </ul>
        )}
    </Card>
  )
}
