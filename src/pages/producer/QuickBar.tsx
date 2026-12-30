import { useState } from 'react'
import { Keyboard } from 'lucide-react'
import { Button, Card, Field, Modal, Select } from '../../components/ui'
import type { GraphicKey, MatchState } from '../../lib/types'
import { DEFAULT_PINS, SCENE_GRAPHICS, graphicLabel, savePins } from './scenes'

const keyCap = 'inline-flex min-w-5 items-center justify-center rounded-md border border-b-2 border-slate-300 bg-white px-1.5 py-0.5 text-xs font-bold text-slate-800'
const SHORTCUTS: [string, string][] = [
  ['Shift + 1 to 6', 'Switch scene'], ['1 to 9', 'Show or hide a pinned graphic'], ['H', 'Hide everything except the scorebug'], ['Space', 'Hide the newest graphic'],
]

export function QuickBar({ graphics, pins, setPins, onToggle }: { graphics: MatchState['graphics']; pins: GraphicKey[]; setPins: (p: GraphicKey[]) => void; onToggle: (key: GraphicKey) => void }) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState(pins)
  return (
    <Card className="p-4">
      <h2 className="mb-1 flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-slate-500"><Keyboard className="size-4" aria-hidden />Quick show bar</h2>
      <p className="mb-3 text-xs text-slate-500">Press the number, or tap. Green means on air. Keys are ignored while you type in a box.</p>
      <div className="flex flex-wrap gap-2">
        {pins.map((g, i) => {
          const on = graphics[g]?.isVisible ?? false
          return (
            <button
              key={i} type="button" aria-pressed={on} onClick={() => onToggle(g)}
              className={`inline-flex min-h-11 items-center gap-2 rounded-lg border-2 px-3 text-sm font-semibold transition ${on ? 'border-emerald-600 bg-emerald-50 text-emerald-800' : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'}`}
            >
              <span className={keyCap}>{i + 1}</span>{graphicLabel(g)}
            </button>
          )
        })}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button variant="secondary" onClick={() => { setDraft(pins); setOpen(true) }}>Change pinned graphics</Button>
      </div>
      <dl className="mt-3 divide-y divide-slate-200 border-t border-slate-200 text-sm">
        {SHORTCUTS.map(([k, d]) => <div key={k} className="flex items-center justify-between gap-3 py-2"><dt className="text-slate-700">{d}</dt><dd><span className={keyCap}>{k}</span></dd></div>)}
      </dl>
      <Modal open={open} onClose={() => setOpen(false)} title="Pinned graphics" footer={<>
        <Button variant="secondary" className="mr-auto" onClick={() => setDraft(DEFAULT_PINS)}>Reset</Button>
        <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
        <Button onClick={() => { setPins(draft); savePins(draft); setOpen(false) }}>Save</Button>
      </>}>
        <div className="grid gap-3 sm:grid-cols-2">
          {draft.map((g, i) => (
            <Field key={i} label={`Key ${i + 1}`}>
              {(id) => <Select id={id} value={g} onChange={(e) => setDraft(draft.map((d, j) => (j === i ? (e.target.value as GraphicKey) : d)))}>{SCENE_GRAPHICS.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}</Select>}
            </Field>
          ))}
        </div>
      </Modal>
    </Card>
  )
}
