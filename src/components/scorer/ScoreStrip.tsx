import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Badge, Avatar, Card, TeamBadge } from '../ui'
import { cn } from '../../lib/utils'
import type { BallKind, Batter, MatchState } from '../../lib/types'

const chipClass: Record<BallKind, string> = {
  Dot: 'bg-slate-200 text-slate-700',
  Runs: 'bg-blue-600 text-white',
  Four: 'bg-emerald-700 text-white',
  Six: 'bg-purple-600 text-white',
  Wicket: 'bg-red-600 text-white',
  Wide: 'bg-amber-700 text-white',
  NoBall: 'bg-amber-700 text-white',
  Bye: 'bg-teal-700 text-white',
  LegBye: 'bg-teal-700 text-white',
}

export function BallChip({ label, kind, big }: { label: string; kind: BallKind; big?: boolean }) {
  return (
    <span aria-label={`${kind} ${label}`} className={cn(big ? '' : 'fx-pop', 'inline-grid place-items-center rounded-full font-bold', big ? 'h-16 min-w-16 px-4 text-2xl whitespace-nowrap' : 'min-w-9 px-1 h-9 text-sm whitespace-nowrap', chipClass[kind])}>
      {kind === 'Dot' ? '•' : label}
    </span>
  )
}

/** Wraps a figure and lets it glow gold for a moment whenever its value changes (colour only, so nothing on the page moves). */
function Tick({ value, children }: { value: string; children: ReactNode }) {
  const first = useRef(true)
  const [n, setN] = useState(0)
  useEffect(() => { if (first.current) { first.current = false; return } setN((x) => x + 1) }, [value])
  return <span key={n} className={n ? 'fx-tick fx-roll' : undefined}>{children}</span>
}

/** The end of an over: a short banner over the card ("OVER 7 COMPLETE · 14 RUNS"). It floats above the card, so nothing under the scorer's finger moves. */
export const OVER_BANNER_MS = 2600
function useOverBanner(state: MatchState): string | null {
  const overs = state.innings?.overs ?? null
  const inningsNo = state.innings?.inningsNumber ?? 0
  const prev = useRef<{ overs: string | null; inn: number }>({ overs, inn: inningsNo })
  const [text, setText] = useState<string | null>(null)
  useEffect(() => {
    const before = prev.current
    prev.current = { overs, inn: inningsNo }
    if (!overs || before.inn !== inningsNo || before.overs === overs || !/^[1-9]\d*\.0$/.test(overs)) return
    const n = parseInt(overs, 10)
    const runs = state.timeline.find((o) => o.overNumber === n)?.runs
    setText(`OVER ${n} COMPLETE${runs === undefined ? '' : ` · ${runs} RUN${runs === 1 ? '' : 'S'}`}`)
    const t = window.setTimeout(() => setText(null), OVER_BANNER_MS)
    return () => window.clearTimeout(t)
  }, [overs, inningsNo, state.timeline])
  return text
}

function BatterRow({ b }: { b: Batter | null }) {
  if (!b) return <div className="rounded-lg border border-dashed border-slate-300 p-3 text-sm text-slate-400">Waiting for batter…</div>
  return (
    <div className={cn('flex items-center gap-3 rounded-lg border p-2', b.onStrike ? 'border-emerald-400 bg-emerald-50' : 'border-slate-200')}>
      <Avatar name={b.name} src={b.photoUrl} size={36} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-slate-900">{b.name}{b.onStrike && <span aria-label="on strike" className="ml-1 text-emerald-600"> ●</span>}</p>
        <p className="truncate text-xs text-slate-500">4s {b.fours} · 6s {b.sixes} · SR {b.strikeRate.toFixed(1)}</p>
      </div>
      <p className="font-mono text-xl font-bold tabular-nums">{b.runs}<span className="text-sm font-medium text-slate-500"> ({b.balls})</span></p>
    </div>
  )
}

export default function ScoreStrip({ state }: { state: MatchState }) {
  const overBanner = useOverBanner(state)
  const inn = state.innings
  if (!inn) return null
  const over = state.timeline.at(-1)
  const need = inn.runsRequired !== null && inn.target !== null
  return (
    <Card className="relative p-4">
      {overBanner && <div data-testid="over-banner" role="status" className="fx-over font-display pointer-events-none absolute left-1/2 top-2 z-10 whitespace-nowrap rounded-lg bg-[#0c1838] px-4 py-1.5 text-sm font-semibold tracking-[.2em] text-[#f5c542] shadow-lg">{overBanner}</div>}
      {/* Fixed heights below: this card sits above the scoring pad, and anything here growing or shrinking (the first last-ball bubble,
          a wrapping line, a longer over) moved the pad down the page under the scorer's finger, so taps missed the button. */}
      <div className="flex min-h-16 flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <TeamBadge team={inn.battingTeam} size={44} />
          <div>
            <p className="text-sm font-semibold text-slate-500">{inn.battingTeam.name} · {inn.inningsNumber === 1 ? '1st' : inn.inningsNumber === 2 ? '2nd' : inn.inningsNumber === 3 ? '3rd' : `${inn.inningsNumber}th`} innings{inn.isFollowOn ? ' (follow-on)' : ''}</p>
            <p className="font-mono text-4xl font-bold tabular-nums text-slate-900"><Tick value={`${inn.runs}/${inn.wickets}`}>{inn.runs}<span className="text-slate-400">/</span>{inn.wickets}</Tick> <span className="text-lg font-semibold text-slate-500">({inn.overs} ov)</span></p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2" aria-label="Match flags">
          {inn.freeHit && <Badge tone="red" className="animate-pulse">FREE HIT</Badge>}
          {inn.powerplay && <Badge tone="purple">Powerplay</Badge>}
          {inn.newBallDue && <Badge tone="amber">New ball due</Badge>}
          {inn.status === 'Completed' && <Badge tone="gray">Innings over</Badge>}
        </div>
        {state.lastBall && (
          <div className="flex items-center gap-2" aria-label="Last ball">
            <span className="text-xs font-semibold uppercase text-slate-500">Last ball</span>
            <BallChip label={state.lastBall.label} kind={state.lastBall.kind} big />
          </div>
        )}
      </div>

      <dl className="mt-3 flex min-h-5 flex-wrap gap-x-6 gap-y-1 text-sm text-slate-600">
        <div><dt className="inline text-slate-500">CRR </dt><dd className="inline font-semibold">{inn.currentRunRate.toFixed(2)}</dd></div>
        <div><dt className="inline text-slate-500">P'ship </dt><dd className="inline font-semibold">{inn.partnership.runs} ({inn.partnership.balls})</dd></div>
        <div><dt className="inline text-slate-500">Extras </dt><dd className="inline font-semibold">{inn.extras}</dd></div>
        {need && <div><dt className="inline text-slate-500">Target </dt><dd className="inline font-semibold">{inn.target}</dd></div>}
        {need && inn.ballsRemaining !== null && <div><dt className="inline text-slate-500">Need </dt><dd className="inline font-semibold">{inn.runsRequired} off {inn.ballsRemaining}{inn.requiredRunRate !== null ? ` · RRR ${inn.requiredRunRate.toFixed(2)}` : ''}</dd></div>}
        {inn.leadText && <div className="font-semibold text-slate-800">{inn.leadText}</div>}
        {state.testClock && <div className="font-semibold text-slate-800">Day {state.testClock.day} : Session {state.testClock.session} · {state.testClock.oversLeftToday} overs left today</div>}
      </dl>

      <div className="mt-4 grid gap-3 md:grid-cols-3">
        <BatterRow b={inn.striker} />
        <BatterRow b={inn.nonStriker} />
        <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 p-2">
          {inn.bowler ? (
            <>
              <Avatar name={inn.bowler.name} src={inn.bowler.photoUrl} size={36} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-slate-900">{inn.bowler.name}</p>
                <p className="truncate text-xs text-slate-500">Mdns {inn.bowler.maidens} · Econ {inn.bowler.economy.toFixed(2)}</p>
              </div>
              <p className="font-mono text-xl font-bold tabular-nums">{inn.bowler.wickets}-{inn.bowler.runs}<span className="text-sm font-medium text-slate-500"> ({inn.bowler.overs})</span></p>
            </>
          ) : <p className="text-sm text-slate-400">No bowler selected</p>}
        </div>
      </div>

      <div className="mt-4 flex min-h-9 flex-wrap items-center gap-2" aria-label="This over">
        <span className="text-xs font-semibold uppercase text-slate-500">{over ? `Over ${over.overNumber}` : 'This over'}</span>
        {over?.balls.length ? over.balls.map((c, i) => <BallChip key={i} label={c.label} kind={c.kind} />) : <span className="text-sm text-slate-400">No balls yet</span>}
        {over && <span className="ml-1 text-sm font-semibold text-slate-600">= {over.runs}</span>}
      </div>
    </Card>
  )
}

