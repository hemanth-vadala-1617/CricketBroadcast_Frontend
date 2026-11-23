import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { Button } from '../ui'
import { api, errorMessage } from '../../lib/api'
import type { MatchState } from '../../lib/types'
import { toast } from '../../store/useToast'

/** Test matches: today's sessions at a glance, and SHOW / HIDE for the session summary card on the overlay. */
export function SessionSummaryControl({ state, apply }: { state: MatchState; apply: (s: MatchState) => void }) {
  const [busy, setBusy] = useState<boolean | null>(null)
  const sessions = state.testClock?.sessions ?? []
  const onAir = state.graphics.SessionSummary?.isVisible === true

  async function send(isVisible: boolean) {
    setBusy(isVisible)
    try {
      apply(await api.put<MatchState>(`/api/graphics/match/${state.matchId}/SessionSummary`, { isVisible }))
      toast.success(isVisible ? 'Session summary on air' : 'Session summary hidden')
    } catch (e) { toast.error(errorMessage(e)) } finally { setBusy(null) }
  }

  return (
    <div className="flex flex-col gap-3" data-testid="session-summary-control">
      {sessions.length === 0
        ? <p className="text-sm text-slate-500">Session figures appear once the API is updated and play starts.</p>
        : (
          <ul className="grid grid-cols-3 gap-2 text-center">
            {sessions.map((s) => (
              <li key={s.session} className={`rounded-lg border p-2 ${s.isCurrent ? 'border-amber-400 bg-amber-50' : 'border-slate-200'} ${s.started ? '' : 'opacity-50'}`}>
                <div className="text-[11px] font-bold uppercase tracking-wide text-slate-500">Session {s.session}</div>
                <div className="font-mono text-lg font-bold text-slate-900">{s.started ? `${s.runs}/${s.wickets}` : '—'}</div>
                {s.started && <div className="text-[11px] text-slate-500">{s.overs} ov · RR {s.runRate.toFixed(2)}</div>}
              </li>
            ))}
          </ul>
        )}
      <div className="flex gap-2">
        <Button variant="success" disabled={onAir || sessions.length === 0} loading={busy === true} onClick={() => void send(true)}><Eye className="size-4" aria-hidden />Show on overlay</Button>
        <Button variant="danger" disabled={!onAir} loading={busy === false} onClick={() => void send(false)}><EyeOff className="size-4" aria-hidden />Hide</Button>
      </div>
    </div>
  )
}
