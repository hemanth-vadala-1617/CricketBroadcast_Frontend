import { useEffect, useRef, useState } from 'react'
import { api, errorMessage } from '../../lib/api'
import type { GraphicKey, MatchState } from '../../lib/types'
import { toast } from '../../store/useToast'
import { Button } from '../ui'
import { suggestionFor, type Suggestion } from './suggest'

export const SUGGEST_MS = 15000
const KEY = 'cs.suggest.v1'

/** After a wicket, a fifty or the end of an over: one tap puts a fitting graphic on air. Shows nothing by itself. */
export function SuggestBar({ state, apply }: { state: MatchState; apply: (s: MatchState) => void }) {
  const prev = useRef<MatchState | null>(null)
  const [enabled, setEnabled] = useState(() => localStorage.getItem(KEY) !== 'off')
  const [shown, setShown] = useState<Suggestion | null>(null)
  const [busy, setBusy] = useState<GraphicKey | null>(null)

  useEffect(() => {
    const found = suggestionFor(prev.current, state)
    prev.current = state
    if (found) setShown(found)
  }, [state])

  useEffect(() => {
    if (!shown) return
    const t = window.setTimeout(() => setShown(null), SUGGEST_MS)
    return () => window.clearTimeout(t)
  }, [shown])

  async function put(key: GraphicKey, payload?: Record<string, unknown>) {
    setBusy(key)
    try { apply(await api.put<MatchState>(`/api/graphics/match/${state.matchId}/${key}`, { isVisible: true, payload })); toast.success('On air'); setShown(null) }
    catch (e) { toast.error(errorMessage(e)) } finally { setBusy(null) }
  }
  const toggle = (on: boolean) => { setEnabled(on); localStorage.setItem(KEY, on ? 'on' : 'off'); if (!on) setShown(null) }

  return (
    <>
      <label className="mt-2 inline-flex min-h-8 cursor-pointer items-center gap-2 text-xs text-slate-500">
        <input type="checkbox" className="size-4 rounded border-slate-300 text-brand" checked={enabled} onChange={(e) => toggle(e.target.checked)} />Graphic hints after a wicket, a fifty or an over
      </label>
      {enabled && shown && (
        <div role="status" data-testid="suggest-bar" className="fixed inset-x-0 bottom-3 z-40 mx-auto flex max-w-4xl flex-wrap items-center gap-3 rounded-2xl bg-slate-900 p-3 text-slate-50 shadow-2xl sm:px-4">
          <div className="min-w-0"><div className="text-xs font-bold tracking-wider text-amber-300">{shown.event}</div><div className="font-bold">{shown.title}</div></div>
          <div className="flex flex-1 flex-wrap gap-2">
            {shown.options.map((o) => <Button key={o.key} variant="secondary" size="lg" loading={busy === o.key} onClick={() => void put(o.key, o.payload)}>{o.label}</Button>)}
          </div>
          <Button variant="ghost" className="!text-slate-300 hover:!bg-slate-800" onClick={() => setShown(null)}>Dismiss</Button>
        </div>
      )}
    </>
  )
}
