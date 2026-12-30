import { useState } from 'react'
import { Button, Checkbox, Field, Input, Modal } from '../../components/ui'
import { toast } from '../../store/useToast'
import { cleanLibrary, LIBRARY_KEY } from '../producer/library'
import type { MatchState } from '../../lib/types'
import { FORMATS, buildCardSvg, svgToPng, type CardFormat } from './shareCard'

export function ShareCardModal({ state, channelName, onClose }: { state: MatchState; channelName: string; onClose: () => void }) {
  const [format, setFormat] = useState<CardFormat>('thumbnail')
  const [score, setScore] = useState(true), [result, setResult] = useState(true), [performers, setPerformers] = useState(true), [channel, setChannel] = useState(true), [sponsors, setSponsors] = useState(false)
  const [extra, setExtra] = useState('')
  const [sponsorNames] = useState<string[]>(() => { try { return cleanLibrary(JSON.parse(localStorage.getItem(LIBRARY_KEY) ?? 'null')).sponsors[0]?.items.map((i) => i.name).filter(Boolean) ?? [] } catch { return [] } })
  const opts = { format, score, result, performers, channel, sponsors, extra, channelName, sponsorNames }
  const svg = buildCardSvg(state, opts)
  const { w, h } = FORMATS[format]

  async function download() {
    try {
      const blob = await svgToPng(svg, w, h)
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${state.title.replace(/[^\w]+/g, '-')}-${format}.png`; a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 2000)
    } catch (e) { toast.error((e as Error).message) }
  }
  async function copy() {
    try {
      const blob = await svgToPng(svg, w, h)
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
      toast.success('Image copied')
    } catch { toast.error('Could not copy the image here. Use Download PNG instead.') }
  }

  return (
    <Modal open onClose={onClose} title="Share card" size="lg" footer={<><Button variant="secondary" onClick={() => void copy()}>Copy image</Button><Button onClick={() => void download()}>Download PNG</Button></>}>
      <div className="grid gap-4 md:grid-cols-[1fr_16rem]">
        <div className="grid place-items-center rounded-xl bg-slate-100 p-2" data-testid="share-preview" dangerouslySetInnerHTML={{ __html: svg.replace('<svg ', '<svg style="max-width:100%;max-height:60vh;height:auto" ') }} />
        <div className="flex flex-col gap-3">
          <div role="radiogroup" aria-label="Format" className="flex flex-col gap-1">
            {(Object.keys(FORMATS) as CardFormat[]).map((f) => (
              <label key={f} className="flex cursor-pointer items-center gap-2 text-sm"><input type="radio" name="fmt" checked={format === f} onChange={() => setFormat(f)} />{FORMATS[f].label}</label>
            ))}
          </div>
          <Checkbox label="Final score" checked={score} onChange={(e) => setScore(e.target.checked)} />
          <Checkbox label="Result line" checked={result} onChange={(e) => setResult(e.target.checked)} />
          <Checkbox label="Top performers" checked={performers} onChange={(e) => setPerformers(e.target.checked)} />
          <Checkbox label="Channel name" checked={channel} onChange={(e) => setChannel(e.target.checked)} />
          <Checkbox label="Sponsor strip" checked={sponsors} disabled={sponsorNames.length === 0} onChange={(e) => setSponsors(e.target.checked)} />
          <Field label="Extra line">{(id) => <Input id={id} value={extra} maxLength={60} onChange={(e) => setExtra(e.target.value)} placeholder="Watch the full match on YouTube" />}</Field>
        </div>
      </div>
    </Modal>
  )
}
