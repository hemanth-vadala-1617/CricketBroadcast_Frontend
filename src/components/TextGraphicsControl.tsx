import { useEffect, useRef, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { api, errorMessage } from '../lib/api'
import type { GraphicKey, MatchState } from '../lib/types'
import { toast } from '../store/useToast'
import { Badge, Button, Field, Input } from './ui'
import { cn } from '../lib/utils'

type TextKey = Extract<GraphicKey, 'PitchReport' | 'Disclaimer' | 'Subscriber'>

export const PITCH_PRESETS = [
  'Good batting wicket', 'Flat track, runs will flow', 'Green top, helps the seamers', 'Dry and dusty, will turn',
  'Slow and low', 'Two-paced, hard to time', 'Bouncy, good for pace', 'Damp, covered till now',
]
export const DISCLAIMER_PRESETS = [
  'For entertainment purposes only.',
  'Views expressed are those of the commentators and not of the broadcaster.',
  'Live scores are provided as they happen and may be corrected.',
]
const NAMES_KEY = 'cs.subscribers'
const loadNames = (): string[] => { try { const v = JSON.parse(localStorage.getItem(NAMES_KEY) ?? '[]') as unknown; return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').slice(0, 8) : [] } catch { return [] } }
const saveNames = (n: string[]) => { try { localStorage.setItem(NAMES_KEY, JSON.stringify(n.slice(0, 8))) } catch { /* private mode */ } }

/**
 * One typed-text graphic: quick-pick chips fill the box (you can still edit it), or just type your own. SHOW puts it on air, HIDE takes it off.
 * `autoHideSeconds` adds a button that shows it and takes it down again by itself (a subscriber thank-you).
 */
function TypedGraphic({ state, apply, gKey, title, label, placeholder, max, presets, multiline, autoHideSeconds, recent, onShown }: {
  state: MatchState; apply: (s: MatchState) => void; gKey: TextKey; title: string; label: string; placeholder: string; max: number
  presets?: string[]; multiline?: boolean; autoHideSeconds?: number; recent?: string[]; onShown?: (text: string) => void
}) {
  const g = state.graphics[gKey]
  const onAir = g?.isVisible === true
  const [text, setText] = useState(typeof g?.payload?.text === 'string' ? g.payload.text : '')
  const [busy, setBusy] = useState<'show' | 'hide' | 'timed' | null>(null)
  const timer = useRef<number>(0)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  const clean = text.trim()

  async function send(isVisible: boolean, kind: 'show' | 'hide' | 'timed') {
    window.clearTimeout(timer.current)
    setBusy(kind)
    try {
      apply(await api.put<MatchState>(`/api/graphics/match/${state.matchId}/${gKey}`, isVisible ? { isVisible, payload: { text: clean } } : { isVisible: false }))
      if (isVisible) onShown?.(clean)
      if (isVisible && kind === 'timed' && autoHideSeconds) {
        timer.current = window.setTimeout(() => { void api.put<MatchState>(`/api/graphics/match/${state.matchId}/${gKey}`, { isVisible: false }).then(apply).catch(() => undefined) }, autoHideSeconds * 1000)
      }
      toast.success(isVisible ? `${title} on air` : `${title} hidden`)
    } catch (e) { toast.error(errorMessage(e)) } finally { setBusy(null) }
  }

  const chips = [...(recent ?? []), ...(presets ?? [])]
  return (
    <div className="flex flex-col gap-3" data-testid={`text-graphic-${gKey}`}>
      <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-slate-500">{title}<Badge tone={onAir ? 'green' : 'gray'}>{onAir ? 'ON AIR' : 'off'}</Badge></h2>
      {chips.length > 0 && (
        <div className="flex flex-wrap gap-2" role="group" aria-label={`${title} quick picks`}>
          {chips.map((c) => (
            <button key={c} type="button" onClick={() => setText(c.slice(0, max))} aria-pressed={clean === c}
              className={cn('rounded-full border px-3 py-1 text-left text-xs font-semibold transition', clean === c ? 'border-brand bg-brand text-white' : 'border-slate-300 bg-white text-slate-700 hover:border-brand')}>{c}</button>
          ))}
        </div>
      )}
      <Field label={label} hint={`${clean.length}/${max}`}>
        {(id) => multiline
          ? <textarea id={id} value={text} maxLength={max} rows={3} onChange={(e) => setText(e.target.value)} placeholder={placeholder} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-brand" />
          : <Input id={id} value={text} maxLength={max} onChange={(e) => setText(e.target.value)} placeholder={placeholder} />}
      </Field>
      <div className="flex flex-wrap gap-2">
        <Button variant="success" disabled={!clean} loading={busy === 'show'} onClick={() => void send(true, 'show')}><Eye className="size-4" aria-hidden />{onAir && clean !== (g?.payload?.text ?? '') ? 'Switch' : 'Show'}</Button>
        {autoHideSeconds && <Button variant="primary" disabled={!clean} loading={busy === 'timed'} onClick={() => void send(true, 'timed')}>Show for {autoHideSeconds} s</Button>}
        <Button variant="danger" disabled={!onAir} loading={busy === 'hide'} onClick={() => void send(false, 'hide')}><EyeOff className="size-4" aria-hidden />Hide</Button>
      </div>
    </div>
  )
}

export function PitchReportControl(p: { state: MatchState; apply: (s: MatchState) => void }) {
  return <TypedGraphic {...p} gKey="PitchReport" title="Pitch report" label="Pitch conditions" placeholder="Pick one above or type your own" max={160} presets={PITCH_PRESETS} />
}
export function DisclaimerControl(p: { state: MatchState; apply: (s: MatchState) => void }) {
  return <TypedGraphic {...p} gKey="Disclaimer" title="Disclaimer" label="Disclaimer text" placeholder="Type the disclaimer to show along the bottom" max={240} presets={DISCLAIMER_PRESETS} multiline />
}
export function SubscriberControl(p: { state: MatchState; apply: (s: MatchState) => void }) {
  const [names, setNames] = useState(loadNames)
  const remember = (n: string) => { const next = [n, ...names.filter((x) => x !== n)].slice(0, 8); setNames(next); saveNames(next) }
  return <TypedGraphic {...p} gKey="Subscriber" title="New subscriber" label="Subscriber name" placeholder="Type the name to thank" max={60} autoHideSeconds={8} recent={names} onShown={remember} />
}

const ALERT_SECONDS = 6
/** Flash a big alert across the picture: one tap for "WICKET ALERT" or "BIG OVER COMING", or type your own. It comes off by itself. */
export function AlertControl({ state, apply, compact = false }: { state: MatchState; apply: (s: MatchState) => void; compact?: boolean }) {
  const g = state.graphics.Alert
  const onAir = g?.isVisible === true
  const [custom, setCustom] = useState('')
  const [busy, setBusy] = useState<string | null>(null)
  const timer = useRef<number>(0)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  const url = `/api/graphics/match/${state.matchId}/Alert`

  async function show(text: string, tone: 'wicket' | 'info') {
    window.clearTimeout(timer.current)
    setBusy(text)
    try {
      apply(await api.put<MatchState>(url, { isVisible: true, payload: { text, tone } }))
      timer.current = window.setTimeout(() => { void api.put<MatchState>(url, { isVisible: false }).then(apply).catch(() => undefined) }, ALERT_SECONDS * 1000)
    } catch (e) { toast.error(errorMessage(e)) } finally { setBusy(null) }
  }
  async function hide() {
    window.clearTimeout(timer.current)
    setBusy('hide')
    try { apply(await api.put<MatchState>(url, { isVisible: false })) } catch (e) { toast.error(errorMessage(e)) } finally { setBusy(null) }
  }
  const clean = custom.trim()
  return (
    <div className="flex flex-col gap-3" data-testid="alert-control">
      {!compact && <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-slate-500">Alerts<Badge tone={onAir ? 'red' : 'gray'}>{onAir ? 'ON AIR' : 'off'}</Badge></h2>}
      <div className="grid grid-cols-2 gap-2">
        <Button variant="danger" size="lg" loading={busy === 'WICKET ALERT'} onClick={() => void show('WICKET ALERT', 'wicket')}>Wicket alert</Button>
        <Button variant="primary" size="lg" loading={busy === 'BIG OVER COMING'} onClick={() => void show('BIG OVER COMING', 'info')}>Big over coming</Button>
      </div>
      <div className="flex gap-2">
        <Input aria-label="Custom alert text" value={custom} maxLength={60} onChange={(e) => setCustom(e.target.value)} placeholder="Or type your own alert" />
        <Button variant="secondary" disabled={!clean} loading={busy === clean} onClick={() => void show(clean.toUpperCase(), 'info')}>Flash</Button>
      </div>
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-slate-500">Stays on screen for {ALERT_SECONDS} seconds.</p>
        <Button size="sm" variant="secondary" disabled={!onAir} loading={busy === 'hide'} onClick={() => void hide()}>Hide now</Button>
      </div>
    </div>
  )
}
