import { useEffect, useState } from 'react'
import { ListOrdered } from 'lucide-react'
import { Badge, Button, Card, Checkbox, Select } from '../../components/ui'
import type { GraphicKey } from '../../lib/types'
import { SCENE_GRAPHICS, graphicLabel } from './scenes'

export const QUEUE_SECONDS = [5, 10, 15, 20, 30, 60]
interface QItem { id: number; key: GraphicKey; seconds: number }
interface Running { item: QItem; endsAt: number }
let nextId = 1

/** Line up the next cards; each goes on air, stays for its time, then hides itself (and the next one can follow). */
export function QueuePanel({ show, hide }: { show: (key: GraphicKey) => Promise<boolean>; hide: (key: GraphicKey) => Promise<void> }) {
  const [items, setItems] = useState<QItem[]>([])
  const [run, setRun] = useState<Running | null>(null)
  const [now, setNow] = useState(() => Date.now())
  const [auto, setAuto] = useState(true)
  const [pick, setPick] = useState<GraphicKey>('Partnership')

  async function playNext(list = items) {
    const [item, ...rest] = list
    if (!item) return
    if (await show(item.key)) { setItems(rest); setRun({ item, endsAt: Date.now() + item.seconds * 1000 }) }
  }

  useEffect(() => {
    if (!run) return
    const id = window.setInterval(() => setNow(Date.now()), 250)
    return () => window.clearInterval(id)
  }, [run])

  useEffect(() => {
    if (!run || now < run.endsAt) return
    const done = run
    setRun(null)
    void (async () => { await hide(done.item.key); if (auto) await playNext() })()
  }, [now, run]) // eslint-disable-line react-hooks/exhaustive-deps

  const left = run ? Math.max(0, Math.ceil((run.endsAt - now) / 1000)) : 0
  const pct = run ? Math.min(100, Math.max(0, ((now - (run.endsAt - run.item.seconds * 1000)) / (run.item.seconds * 1000)) * 100)) : 0
  const setSeconds = (id: number, seconds: number) => setItems((xs) => xs.map((x) => (x.id === id ? { ...x, seconds } : x)))

  return (
    <Card className="p-4" data-testid="graphics-queue">
      <h2 className="mb-1 flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-slate-500"><ListOrdered className="size-4" aria-hidden />Graphics queue<Badge tone={run ? 'green' : 'gray'}>{run ? 'playing' : `${items.length} waiting`}</Badge></h2>
      <p className="mb-3 text-xs text-slate-500">Line up the next cards. Each one hides itself when its timer ends, so a card is never left on air by mistake.</p>

      {run && (
        <div className="mb-3 rounded-xl border-2 border-emerald-600 bg-emerald-50 p-3" data-testid="queue-running">
          <div className="flex items-center justify-between gap-2"><span className="font-bold text-slate-900">{graphicLabel(run.item.key)}</span><Badge tone="green">ON AIR</Badge></div>
          <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-emerald-100" role="progressbar" aria-label="Time on air" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)}>
            <div className="h-full bg-emerald-600 transition-[width] duration-200" style={{ width: `${pct}%` }} />
          </div>
          <div className="mt-1 flex justify-between text-sm font-semibold text-emerald-800"><span>Hides in {left} s</span><span>of {run.item.seconds} s</span></div>
          <div className="mt-2 flex flex-wrap gap-2">
            <Button variant="danger" onClick={() => { const d = run; setRun(null); void hide(d.item.key) }}>Hide now</Button>
            <Button variant="secondary" onClick={() => setRun(null)}>Keep on air (stop timer)</Button>
          </div>
          {items[0] && auto && <p className="mt-2 text-xs text-slate-600">Next: <b>{graphicLabel(items[0].key)}</b> starts when this one ends.</p>}
        </div>
      )}

      {items.length > 0 && (
        <ol className="mb-3 flex flex-col gap-2">
          {items.map((x, i) => (
            <li key={x.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-white p-2">
              <span className="grid size-6 place-items-center rounded-full bg-slate-200 text-xs font-bold">{i + 1}</span>
              <span className="min-w-0 flex-1 font-semibold text-slate-900">{graphicLabel(x.key)}</span>
              <Select aria-label={`Show ${graphicLabel(x.key)} for`} className="!w-auto" value={x.seconds} onChange={(e) => setSeconds(x.id, Number(e.target.value))}>
                {QUEUE_SECONDS.map((s) => <option key={s} value={s}>{s} s</option>)}
              </Select>
              <Button size="sm" variant="secondary" disabled={i === 0} aria-label={`Move ${graphicLabel(x.key)} up`} onClick={() => setItems((xs) => { const c = [...xs]; [c[i - 1], c[i]] = [c[i], c[i - 1]]; return c })}>Up</Button>
              <Button size="sm" variant="secondary" aria-label={`Remove ${graphicLabel(x.key)}`} onClick={() => setItems((xs) => xs.filter((y) => y.id !== x.id))}>Remove</Button>
            </li>
          ))}
        </ol>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Select aria-label="Graphic to add" className="!w-auto" value={pick} onChange={(e) => setPick(e.target.value as GraphicKey)}>{SCENE_GRAPHICS.map((g) => <option key={g.key} value={g.key}>{g.label}</option>)}</Select>
        <Button variant="secondary" onClick={() => setItems((xs) => [...xs, { id: nextId++, key: pick, seconds: 10 }])}>Add to queue</Button>
        <Button variant="success" disabled={items.length === 0 || !!run} onClick={() => void playNext()}>Play next card</Button>
        <Button variant="ghost" disabled={items.length === 0} onClick={() => setItems([])}>Clear queue</Button>
      </div>
      <Checkbox className="mt-3" label="Start the next card automatically" checked={auto} onChange={(e) => setAuto(e.target.checked)} />
    </Card>
  )
}
