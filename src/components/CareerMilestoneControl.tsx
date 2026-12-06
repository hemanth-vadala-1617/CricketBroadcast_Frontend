import { useEffect, useMemo, useRef, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { api, errorMessage } from '../lib/api'
import type { MatchState } from '../lib/types'
import { cn } from '../lib/utils'
import { toast } from '../store/useToast'
import { Badge, Button, Field, Input } from './ui'
import { CAREER_STATS, nextMilestone } from './overlay/careerMilestone'

const SECONDS = 10
const CUSTOM = '__custom'
const TYPED = ''

/**
 * Career milestone countdown: pick the player (from the two squads, or type a name), what is counted (centuries, sixes, wickets...),
 * the count so far and the milestone he is heading for. "49 centuries - 1 to reach 50" goes on air with SHOW.
 * The milestone is suggested from the count (49 -> 50) until you type your own.
 */
export function CareerMilestoneControl({ state, apply }: { state: MatchState; apply: (s: MatchState) => void }) {
  const g = state.graphics.CareerMilestone
  const onAir = g?.isVisible === true
  const players = useMemo(() => [state.lineups.home, state.lineups.away].flatMap((l) => l.players.map((p) => ({ id: p.playerId, name: p.displayName, photoUrl: p.photoUrl, team: l.team.shortName }))), [state.lineups])
  const [pick, setPick] = useState(TYPED)
  const [typedName, setTypedName] = useState('')
  const [stat, setStat] = useState<string>(CAREER_STATS[0])
  const [customStat, setCustomStat] = useState('')
  const [current, setCurrent] = useState('')
  const [target, setTarget] = useState('')
  const [targetEdited, setTargetEdited] = useState(false)
  const [busy, setBusy] = useState<'show' | 'timed' | 'hide' | null>(null)
  const timer = useRef<number>(0)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const player = players.find((p) => p.id === pick)
  const name = (player?.name ?? typedName).trim()
  const statLabel = (stat === CUSTOM ? customStat : stat).trim()
  const cur = current.trim() === '' ? NaN : Number(current)
  const tgt = target.trim() === '' ? NaN : Number(target)
  const valid = name.length > 0 && statLabel.length > 0 && Number.isInteger(cur) && cur >= 0 && Number.isInteger(tgt) && tgt >= 1
  const remaining = valid ? Math.max(0, tgt - cur) : null

  function onCurrent(v: string) {
    setCurrent(v)
    const n = Number(v)
    if (!targetEdited && v.trim() !== '' && Number.isInteger(n) && n >= 0) setTarget(String(nextMilestone(statLabel, n)))
  }
  function onStat(v: string) {
    setStat(v)
    const n = Number(current)
    if (!targetEdited && current.trim() !== '' && Number.isInteger(n) && n >= 0) setTarget(String(nextMilestone(v === CUSTOM ? customStat : v, n)))
  }

  const url = `/api/graphics/match/${state.matchId}/CareerMilestone`
  async function send(isVisible: boolean, kind: 'show' | 'timed' | 'hide') {
    window.clearTimeout(timer.current)
    setBusy(kind)
    try {
      apply(await api.put<MatchState>(url, isVisible ? { isVisible, payload: { name, photoUrl: player?.photoUrl ?? null, stat: statLabel, current: cur, target: tgt } } : { isVisible: false }))
      if (isVisible && kind === 'timed') timer.current = window.setTimeout(() => { void api.put<MatchState>(url, { isVisible: false }).then(apply).catch(() => undefined) }, SECONDS * 1000)
      toast.success(isVisible ? 'Career milestone on air' : 'Career milestone hidden')
    } catch (e) { toast.error(errorMessage(e)) } finally { setBusy(null) }
  }

  return (
    <div className="flex flex-col gap-3" data-testid="career-milestone-control">
      <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-slate-500">Career milestone<Badge tone={onAir ? 'green' : 'gray'}>{onAir ? 'ON AIR' : 'off'}</Badge></h2>
      <Field label="Player">
        {(id) => (
          <select id={id} value={pick} onChange={(e) => setPick(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-brand">
            <option value={TYPED}>Type a name…</option>
            {players.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.team})</option>)}
          </select>
        )}
      </Field>
      {!player && <Field label="Player name">{(id) => <Input id={id} value={typedName} maxLength={60} onChange={(e) => setTypedName(e.target.value)} placeholder="e.g. Virat Kohli" />}</Field>}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Career stat">
        {[...CAREER_STATS, CUSTOM].map((s) => (
          <button key={s} type="button" aria-pressed={stat === s} onClick={() => onStat(s)}
            className={cn('rounded-full border px-3 py-1 text-xs font-semibold transition', stat === s ? 'border-brand bg-brand text-white' : 'border-slate-300 bg-white text-slate-700 hover:border-brand')}>{s === CUSTOM ? 'Other…' : s}</button>
        ))}
      </div>
      {stat === CUSTOM && <Field label="What is counted">{(id) => <Input id={id} value={customStat} maxLength={30} onChange={(e) => setCustomStat(e.target.value)} placeholder="e.g. Stumpings" />}</Field>}
      <div className="grid grid-cols-2 gap-3">
        <Field label="Career count so far">{(id) => <Input id={id} inputMode="numeric" value={current} onChange={(e) => onCurrent(e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="49" />}</Field>
        <Field label="Milestone to reach" hint={targetEdited ? undefined : 'suggested'}>{(id) => <Input id={id} inputMode="numeric" value={target} onChange={(e) => { setTargetEdited(true); setTarget(e.target.value.replace(/\D/g, '').slice(0, 6)) }} placeholder="50" />}</Field>
      </div>
      {remaining !== null && <p className="text-sm font-semibold text-slate-700" data-testid="career-summary">{remaining === 0 ? `${statLabel}: milestone of ${tgt} reached` : `${remaining} to go to reach ${tgt} career ${statLabel.toLowerCase()}`}</p>}
      <div className="flex flex-wrap gap-2">
        <Button variant="success" disabled={!valid} loading={busy === 'show'} onClick={() => void send(true, 'show')}><Eye className="size-4" aria-hidden />{onAir ? 'Update' : 'Show'}</Button>
        <Button variant="primary" disabled={!valid} loading={busy === 'timed'} onClick={() => void send(true, 'timed')}>Show for {SECONDS} s</Button>
        <Button variant="danger" disabled={!onAir} loading={busy === 'hide'} onClick={() => void send(false, 'hide')}><EyeOff className="size-4" aria-hidden />Hide</Button>
      </div>
    </div>
  )
}
