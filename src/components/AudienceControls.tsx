import { useEffect, useRef, useState } from 'react'
import { Eye, EyeOff, Minus, Plus } from 'lucide-react'
import { api, errorMessage } from '../lib/api'
import type { GraphicKey, MatchState } from '../lib/types'
import { cn } from '../lib/utils'
import { toast } from '../store/useToast'
import { Badge, Button, Field, ImageUpload, Input } from './ui'
import { PLATFORMS } from './overlay/AudienceCards'

/** Show / hide one graphic with a payload; `seconds` takes it down again by itself. */
export function useAir(state: MatchState, apply: (s: MatchState) => void, key: GraphicKey, title: string) {
  const onAir = state.graphics[key]?.isVisible === true
  const [busy, setBusy] = useState<'show' | 'timed' | 'hide' | null>(null)
  const timer = useRef<number>(0)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  const url = `/api/graphics/match/${state.matchId}/${key}`
  async function show(payload: unknown, kind: 'show' | 'timed' = 'show', seconds = 10) {
    window.clearTimeout(timer.current)
    setBusy(kind)
    try {
      apply(await api.put<MatchState>(url, { isVisible: true, payload }))
      if (kind === 'timed') timer.current = window.setTimeout(() => { void api.put<MatchState>(url, { isVisible: false }).then(apply).catch(() => undefined) }, seconds * 1000)
      toast.success(`${title} on air`)
    } catch (e) { toast.error(errorMessage(e)) } finally { setBusy(null) }
  }
  async function hide() {
    window.clearTimeout(timer.current)
    setBusy('hide')
    try { apply(await api.put<MatchState>(url, { isVisible: false })); toast.success(`${title} hidden`) } catch (e) { toast.error(errorMessage(e)) } finally { setBusy(null) }
  }
  return { onAir, busy, show, hide }
}

const Title = ({ children, onAir }: { children: string; onAir: boolean }) => (
  <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-slate-500">{children}<Badge tone={onAir ? 'green' : 'gray'}>{onAir ? 'ON AIR' : 'off'}</Badge></h2>
)
const Chip = ({ on, onClick, children }: { on: boolean; onClick: () => void; children: string }) => (
  <button type="button" aria-pressed={on} onClick={onClick} className={cn('rounded-full border px-3 py-1 text-xs font-semibold transition', on ? 'border-brand bg-brand text-white' : 'border-slate-300 bg-white text-slate-700 hover:border-brand')}>{children}</button>
)

type Props = { state: MatchState; apply: (s: MatchState) => void }

export function SuperChatControl({ state, apply }: Props) {
  const air = useAir(state, apply, 'SuperChat', 'Super chat')
  const [kind, setKind] = useState<'superchat' | 'member'>('superchat')
  const [name, setName] = useState(''); const [amount, setAmount] = useState(''); const [message, setMessage] = useState('')
  const ready = name.trim() !== '' && (kind === 'member' || amount.trim() !== '')
  const payload = () => ({ kind, name: name.trim(), amount: kind === 'superchat' ? amount.trim() : '', message: message.trim() })
  return (
    <div className="flex flex-col gap-3" data-testid="super-chat-control">
      <Title onAir={air.onAir}>Super chat / new member</Title>
      <div className="flex gap-2" role="group" aria-label="Kind"><Chip on={kind === 'superchat'} onClick={() => setKind('superchat')}>Super Chat</Chip><Chip on={kind === 'member'} onClick={() => setKind('member')}>New member</Chip></div>
      <Field label="Viewer's name">{(id) => <Input id={id} value={name} maxLength={40} onChange={(e) => setName(e.target.value)} />}</Field>
      {kind === 'superchat' && <Field label="Amount" hint="e.g. ₹500 or $5">{(id) => <Input id={id} value={amount} maxLength={20} onChange={(e) => setAmount(e.target.value)} />}</Field>}
      <Field label="Message (optional)" hint={`${message.trim().length}/120`}>{(id) => <Input id={id} value={message} maxLength={120} onChange={(e) => setMessage(e.target.value)} />}</Field>
      <div className="flex flex-wrap gap-2">
        <Button variant="success" disabled={!ready} loading={air.busy === 'show'} onClick={() => void air.show(payload())}><Eye className="size-4" aria-hidden />Show</Button>
        <Button variant="primary" disabled={!ready} loading={air.busy === 'timed'} onClick={() => void air.show(payload(), 'timed', 10)}>Show for 10 s</Button>
        <Button variant="danger" disabled={!air.onAir} loading={air.busy === 'hide'} onClick={() => void air.hide()}><EyeOff className="size-4" aria-hidden />Hide</Button>
      </div>
    </div>
  )
}

export function ShoutoutControl({ state, apply }: Props) {
  const air = useAir(state, apply, 'ChatShoutout', 'Chat shout-out')
  const [name, setName] = useState(''); const [message, setMessage] = useState('')
  const ready = name.trim() !== '' && message.trim() !== ''
  const payload = () => ({ name: name.trim(), message: message.trim() })
  return (
    <div className="flex flex-col gap-3" data-testid="shoutout-control">
      <Title onAir={air.onAir}>Chat shout-out</Title>
      <Field label="Viewer's name">{(id) => <Input id={id} value={name} maxLength={40} onChange={(e) => setName(e.target.value)} />}</Field>
      <Field label="Their comment" hint={`${message.trim().length}/140`}>{(id) => <Input id={id} value={message} maxLength={140} onChange={(e) => setMessage(e.target.value)} placeholder="Paste a comment from the chat" />}</Field>
      <div className="flex flex-wrap gap-2">
        <Button variant="success" disabled={!ready} loading={air.busy === 'show'} onClick={() => void air.show(payload())}><Eye className="size-4" aria-hidden />Show</Button>
        <Button variant="primary" disabled={!ready} loading={air.busy === 'timed'} onClick={() => void air.show(payload(), 'timed', 10)}>Show for 10 s</Button>
        <Button variant="danger" disabled={!air.onAir} loading={air.busy === 'hide'} onClick={() => void air.hide()}><EyeOff className="size-4" aria-hidden />Hide</Button>
      </div>
    </div>
  )
}

export function PollControl({ state, apply }: Props) {
  const air = useAir(state, apply, 'Poll', 'Poll')
  const [question, setQuestion] = useState('')
  const [options, setOptions] = useState([{ label: '', votes: 0 }, { label: '', votes: 0 }])
  const filled = options.filter((o) => o.label.trim())
  const ready = question.trim() !== '' && filled.length >= 2
  const payload = (opts = options) => ({ question: question.trim(), options: opts.filter((o) => o.label.trim()).map((o) => ({ label: o.label.trim(), votes: o.votes })) })
  const setOpt = (i: number, patch: Partial<{ label: string; votes: number }>) => setOptions((os) => os.map((o, j) => (j === i ? { ...o, ...patch } : o)))
  function vote(i: number, by: number) {
    const next = options.map((o, j) => (j === i ? { ...o, votes: Math.max(0, o.votes + by) } : o))
    setOptions(next)
    if (air.onAir && ready) void air.show(payload(next))     // the bars move as you count
  }
  return (
    <div className="flex flex-col gap-3" data-testid="poll-control">
      <Title onAir={air.onAir}>Poll / question</Title>
      <Field label="Question">{(id) => <Input id={id} value={question} maxLength={100} onChange={(e) => setQuestion(e.target.value)} placeholder="Who wins today?" />}</Field>
      <div className="flex flex-col gap-2">
        {options.map((o, i) => (
          <div key={i} className="flex items-center gap-2">
            <Input aria-label={`Option ${i + 1}`} value={o.label} maxLength={40} onChange={(e) => setOpt(i, { label: e.target.value })} placeholder={`Option ${String.fromCharCode(65 + i)}`} />
            <Button size="sm" variant="secondary" aria-label={`Less votes for option ${i + 1}`} onClick={() => vote(i, -1)}><Minus className="size-4" aria-hidden /></Button>
            <Input aria-label={`Votes for option ${i + 1}`} className="w-20 text-center" inputMode="numeric" value={String(o.votes)} onChange={(e) => setOpt(i, { votes: Math.min(1_000_000, Number(e.target.value.replace(/\D/g, '')) || 0) })} />
            <Button size="sm" variant="secondary" aria-label={`One more vote for option ${i + 1}`} onClick={() => vote(i, 1)}><Plus className="size-4" aria-hidden /></Button>
          </div>
        ))}
      </div>
      <div className="flex gap-2">
        {options.length < 4 && <Button size="sm" variant="secondary" onClick={() => setOptions((os) => [...os, { label: '', votes: 0 }])}>Add option</Button>}
        {options.length > 2 && <Button size="sm" variant="ghost" onClick={() => setOptions((os) => os.slice(0, -1))}>Remove last</Button>}
      </div>
      <p className="text-xs text-slate-500">Count the votes from the chat with + and −: the bars on screen move as you click.</p>
      <div className="flex flex-wrap gap-2">
        <Button variant="success" disabled={!ready} loading={air.busy === 'show'} onClick={() => void air.show(payload())}><Eye className="size-4" aria-hidden />{air.onAir ? 'Update' : 'Show'}</Button>
        <Button variant="danger" disabled={!air.onAir} loading={air.busy === 'hide'} onClick={() => void air.hide()}><EyeOff className="size-4" aria-hidden />Hide</Button>
      </div>
    </div>
  )
}

const load = <T,>(k: string, fallback: T): T => { try { const v = JSON.parse(localStorage.getItem(k) ?? 'null') as T | null; return v ?? fallback } catch { return fallback } }
const save = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* private mode */ } }

export function SponsorsControl({ state, apply }: Props) {
  const air = useAir(state, apply, 'Sponsors', 'Sponsor strip')
  const [heading, setHeading] = useState(() => load('cs.sponsors.heading', ''))
  const [items, setItems] = useState<{ name: string; logoUrl: string | null }[]>(() => load('cs.sponsors', [{ name: '', logoUrl: null }]))
  const set = (i: number, patch: Partial<{ name: string; logoUrl: string | null }>) => setItems((xs) => xs.map((x, j) => (j === i ? { ...x, ...patch } : x)))
  const usable = items.filter((x) => x.name.trim() || x.logoUrl)
  const ready = usable.length > 0
  function send() {
    save('cs.sponsors', items); save('cs.sponsors.heading', heading)
    void air.show({ heading: heading.trim(), items: usable.map((x) => ({ name: x.name.trim(), logoUrl: x.logoUrl })) })
  }
  return (
    <div className="flex flex-col gap-3" data-testid="sponsors-control">
      <Title onAir={air.onAir}>Sponsor strip</Title>
      <Field label="Heading" hint="Empty = PROUDLY SUPPORTED BY">{(id) => <Input id={id} value={heading} maxLength={40} onChange={(e) => setHeading(e.target.value)} />}</Field>
      {items.map((x, i) => (
        <div key={i} className="flex flex-col gap-2 rounded-lg border border-slate-200 p-3">
          <Field label={`Sponsor ${i + 1} name`}>{(id) => <Input id={id} value={x.name} maxLength={40} onChange={(e) => set(i, { name: e.target.value })} />}</Field>
          <ImageUpload label={`Sponsor ${i + 1} logo (optional)`} preset="logo" value={x.logoUrl} onChange={(u) => set(i, { logoUrl: u })} />
          {items.length > 1 && <div><Button size="sm" variant="ghost" onClick={() => setItems((xs) => xs.filter((_, j) => j !== i))}>Remove sponsor {i + 1}</Button></div>}
        </div>
      ))}
      {items.length < 6 && <div><Button size="sm" variant="secondary" onClick={() => setItems((xs) => [...xs, { name: '', logoUrl: null }])}>Add sponsor</Button></div>}
      <div className="flex flex-wrap gap-2">
        <Button variant="success" disabled={!ready} loading={air.busy === 'show'} onClick={send}><Eye className="size-4" aria-hidden />{air.onAir ? 'Update' : 'Show'}</Button>
        <Button variant="danger" disabled={!air.onAir} loading={air.busy === 'hide'} onClick={() => void air.hide()}><EyeOff className="size-4" aria-hidden />Hide</Button>
      </div>
    </div>
  )
}

export function SocialsControl({ state, apply }: Props) {
  const air = useAir(state, apply, 'SocialHandles', 'Follow us card')
  const [rows, setRows] = useState<{ platform: string; handle: string }[]>(() => load('cs.socials', [{ platform: 'youtube', handle: '' }]))
  const set = (i: number, patch: Partial<{ platform: string; handle: string }>) => setRows((xs) => xs.map((x, j) => (j === i ? { ...x, ...patch } : x)))
  const usable = rows.filter((r) => r.handle.trim())
  function send() { save('cs.socials', rows); void air.show({ items: usable.map((r) => ({ platform: r.platform, handle: r.handle.trim() })) }) }
  return (
    <div className="flex flex-col gap-3" data-testid="socials-control">
      <Title onAir={air.onAir}>Follow us (social handles)</Title>
      {rows.map((r, i) => (
        <div key={i} className="flex items-center gap-2">
          <select aria-label={`Platform ${i + 1}`} value={r.platform} onChange={(e) => set(i, { platform: e.target.value })} className="rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm text-slate-900">
            {Object.entries(PLATFORMS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
          <Input aria-label={`Handle ${i + 1}`} value={r.handle} maxLength={40} onChange={(e) => set(i, { handle: e.target.value })} placeholder="@yourchannel" />
          {rows.length > 1 && <Button size="sm" variant="ghost" aria-label={`Remove handle ${i + 1}`} onClick={() => setRows((xs) => xs.filter((_, j) => j !== i))}><Minus className="size-4" aria-hidden /></Button>}
        </div>
      ))}
      {rows.length < 5 && <div><Button size="sm" variant="secondary" onClick={() => setRows((xs) => [...xs, { platform: 'instagram', handle: '' }])}>Add handle</Button></div>}
      <div className="flex flex-wrap gap-2">
        <Button variant="success" disabled={usable.length === 0} loading={air.busy === 'show'} onClick={send}><Eye className="size-4" aria-hidden />{air.onAir ? 'Update' : 'Show'}</Button>
        <Button variant="primary" disabled={usable.length === 0} loading={air.busy === 'timed'} onClick={() => { save('cs.socials', rows); void air.show({ items: usable.map((r) => ({ platform: r.platform, handle: r.handle.trim() })) }, 'timed', 12) }}>Show for 12 s</Button>
        <Button variant="danger" disabled={!air.onAir} loading={air.busy === 'hide'} onClick={() => void air.hide()}><EyeOff className="size-4" aria-hidden />Hide</Button>
      </div>
    </div>
  )
}

/** Cards drawn from the scoring data: partnership and run rates, over by over, wagon wheel (per batter), pitch map (per bowler). */
export function StatsCardsControl({ state, apply }: Props) {
  const partnership = useAir(state, apply, 'Partnership', 'Partnership card')
  const overs = useAir(state, apply, 'OverComparison', 'Over by over')
  const wagon = useAir(state, apply, 'WagonWheel', 'Wagon wheel')
  const pitch = useAir(state, apply, 'PitchMap', 'Pitch map')
  const shots = state.innings?.shots ?? []
  const batters = [...new Map(shots.filter((s) => s.shotX != null).map((s) => [s.batterId, s.batterName])).entries()]
  const bowlers = [...new Map(shots.filter((s) => s.pitchX != null).map((s) => [s.bowlerId, s.bowlerName])).entries()]
  const [batter, setBatter] = useState(''); const [bowler, setBowler] = useState('')
  const row = (label: string, air: ReturnType<typeof useAir>, payload?: unknown, extra?: React.ReactNode, disabled = false) => (
    <div className="flex flex-wrap items-center gap-2" data-testid={`stats-${label}`}>
      <span className="min-w-40 text-sm font-semibold text-slate-700">{label}</span>
      {extra}
      <Button size="sm" variant="success" disabled={disabled} loading={air.busy === 'show'} onClick={() => void air.show(payload ?? {})} aria-label={`Show ${label}`}>{air.onAir ? 'Update' : 'Show'}</Button>
      <Button size="sm" variant="danger" disabled={!air.onAir} loading={air.busy === 'hide'} onClick={() => void air.hide()} aria-label={`Hide ${label}`}>Hide</Button>
      {air.onAir && <Badge tone="green">ON AIR</Badge>}
    </div>
  )
  const sel = (label: string, value: string, set: (v: string) => void, opts: [string, string][], all: string) => (
    <select aria-label={label} value={value} onChange={(e) => set(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-900">
      <option value="">{all}</option>{opts.map(([id, n]) => <option key={id} value={id}>{n}</option>)}
    </select>
  )
  return (
    <div className="flex flex-col gap-3" data-testid="stats-cards-control">
      <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500">Stats cards</h2>
      {row('Partnership and run rate', partnership, {}, undefined, !state.innings)}
      {row('Over by over', overs, {}, undefined, (state.overComparison ?? []).length === 0)}
      {row('Wagon wheel', wagon, batter ? { playerId: batter } : {}, sel('Wagon wheel batter', batter, setBatter, batters, 'All batters'), batters.length === 0)}
      {row('Pitch map', pitch, bowler ? { playerId: bowler } : {}, sel('Pitch map bowler', bowler, setBowler, bowlers, 'All bowlers'), bowlers.length === 0)}
      <p className="text-xs text-slate-500">The wagon wheel and pitch map fill in as the scorer taps where each ball went and pitched.</p>
    </div>
  )
}
