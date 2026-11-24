import { useMemo, type CSSProperties, type ReactNode } from 'react'
import { useQueries } from '@tanstack/react-query'
import { Activity, CalendarRange, CircleDot, Flame, Grid3x3, Layers, Target, Trophy, Zap } from 'lucide-react'
import { api } from '../../lib/api'
import CountUp from '../../components/CountUp'
import { cn } from '../../lib/utils'
import type { MatchState, MatchSummary } from '../../lib/types'
import { STATUS_GROUPS, battingPositionMatrix, collectInnings, fixtureCalendar, statusCounts, topBatters, topBowlers, totals, wicketsByOver, type Leader } from './dashboardStats'

/** Heat colour: one hue, light to dark with the value (navy on light, gold on dark), so the number reads as depth. */
const HEAT = '[--heat:#14295f] dark:[--heat:#f5c542]'
function heatStyle(v: number | null, max: number) {
  if (v === null) return undefined
  if (v <= 0 || max <= 0) return { backgroundColor: 'color-mix(in srgb, var(--heat) 6%, transparent)' }
  const pct = 14 + Math.round((v / max) * 76)
  return { backgroundColor: `color-mix(in srgb, var(--heat) ${pct}%, transparent)` }
}
const strong = (v: number | null, max: number) => v !== null && max > 0 && v / max > 0.55

function Panel({ icon: Icon, title, hint, children, className, order = 0 }: { icon: typeof Activity; title: string; hint?: string; children: ReactNode; className?: string; order?: number }) {
  return (
    <section style={{ '--i': order } as CSSProperties} className={cn('fx-rise ui-card min-w-0 rounded-[20px] border border-slate-200 bg-white p-4 sm:p-5', className)}>
      <div className="mb-3 flex items-start gap-2.5">
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#0c1838] text-[#f5c542]"><Icon className="size-4" aria-hidden /></span>
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-slate-900">{title}</h3>
          {hint && <p className="text-xs text-slate-600">{hint}</p>}
        </div>
      </div>
      {children}
    </section>
  )
}

const Empty = ({ children }: { children: ReactNode }) => <p className="rounded-xl bg-slate-50 px-3 py-6 text-center text-xs text-slate-600">{children}</p>

/** A labelled grid: one row per innings, one column per bucket, coloured by value. */
function HeatGrid({ rows, columns, max, label, unit }: { rows: { label: string; cells: (number | null)[] }[]; columns: string[]; max: number; label: string; unit: string }) {
  return (
    <div role="img" aria-label={label} className={cn('overflow-x-auto', HEAT)}>
      <div className="min-w-[420px]">
        <div className="grid items-center gap-1 pb-1" style={{ gridTemplateColumns: `minmax(90px,1.3fr) repeat(${columns.length}, minmax(0,1fr))` }}>
          <span />
          {columns.map((c) => <span key={c} className="text-center text-[10px] font-semibold text-slate-600">{c}</span>)}
        </div>
        {rows.map((r, i) => (
          <div key={`${r.label}-${i}`} className="mb-1 grid items-center gap-1" style={{ gridTemplateColumns: `minmax(90px,1.3fr) repeat(${columns.length}, minmax(0,1fr))` }}>
            <span className="truncate pr-2 text-xs font-medium text-slate-700" title={r.label}>{r.label}</span>
            {r.cells.map((v, j) => (
              <span key={j} style={{ ...heatStyle(v, max), '--i': i * 3 + j } as CSSProperties} title={v === null ? `${columns[j]}: not used` : `${r.label}, ${columns[j]}: ${v} ${unit}`}
                className={cn('fx-cell grid h-7 place-items-center rounded-md text-[11px] font-semibold', v === null ? 'bg-slate-50 text-transparent' : strong(v, max) ? 'text-white dark:text-[#0c1838]' : 'text-slate-800 dark:text-slate-100')}
                >{v === null ? '·' : v}</span>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

function Bars({ items, unit }: { items: Leader[]; unit: string }) {
  const max = Math.max(1, ...items.map((i) => i.value))
  if (!items.length) return <Empty>No {unit} recorded yet.</Empty>
  return (
    <ol className="grid gap-2.5">
      {items.map((it, i) => (
        <li key={it.id} className="grid grid-cols-[1.25rem_minmax(0,1fr)_auto] items-center gap-2 text-sm" title={`${it.name}: ${it.value} ${unit} (${it.detail})`}>
          <span className="text-xs font-bold text-slate-500">{i + 1}</span>
          <div className="min-w-0">
            <div className="flex items-baseline justify-between gap-2"><span className="truncate font-medium text-slate-900">{it.name}</span><span className="shrink-0 text-xs text-slate-600">{it.detail}</span></div>
            <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100"><div className={cn('fx-grow h-full rounded-r-full', i === 0 ? 'bg-[#f5c542]' : 'bg-[#14295f] dark:bg-[#5c76c4]')} style={{ width: `${(it.value / max) * 100}%`, '--i': i } as CSSProperties} /></div>
          </div>
          <span className="w-8 text-right text-base font-bold tabular-nums text-slate-900">{it.value}</span>
        </li>
      ))}
    </ol>
  )
}

function Kpi({ icon: Icon, label, value, sub, order = 0 }: { icon: typeof Activity; label: string; value: string | number; sub?: string; order?: number }) {
  return (
    <div style={{ '--i': order } as CSSProperties} className="fx-rise ui-card flex min-w-0 items-center gap-3 rounded-[20px] border border-slate-200 bg-white p-4">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#0c1838] text-[#f5c542]"><Icon className="size-5" aria-hidden /></span>
      <div className="min-w-0">
        <div className="text-2xl font-bold leading-none tabular-nums text-slate-900">{typeof value === 'number' ? <CountUp value={value} /> : value}</div>
        <div className="mt-1 truncate text-xs font-medium text-slate-600">{label}</div>
        {sub && <div className="truncate text-[11px] text-slate-500">{sub}</div>}
      </div>
    </div>
  )
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const DAYS = ['Mon', '', 'Wed', '', 'Fri', '', 'Sun']

function FixtureCalendar({ matches }: { matches: MatchSummary[] }) {
  const weeks = useMemo(() => fixtureCalendar(matches), [matches])
  const max = Math.max(1, ...weeks.flat().map((d) => d.count))
  const total = weeks.flat().reduce((s, d) => s + d.count, 0)
  return (
    <div role="img" aria-label={`Matches per day over the last ${weeks.length} weeks: ${total} matches`} className={cn('flex gap-1 overflow-x-auto pb-1', HEAT)}>
      <div className="grid shrink-0 grid-rows-[1rem_repeat(7,1fr)] gap-1 pr-1 text-[10px] text-slate-600">
        <span />{DAYS.map((d, i) => <span key={i} className="flex h-4 items-center">{d}</span>)}
      </div>
      {weeks.map((w, wi) => (
        <div key={wi} className="grid grid-rows-[1rem_repeat(7,1fr)] gap-1">
          <span className="h-4 text-[10px] text-slate-600">{w[0]!.date.getDate() <= 7 ? MONTHS[w[0]!.date.getMonth()] : ''}</span>
          {w.map((d, di) => (
            <span key={di} title={`${d.date.toDateString()}: ${d.count} match${d.count === 1 ? '' : 'es'}`}
              className={cn('fx-cell size-4 rounded-[4px]', d.future && d.count === 0 && 'opacity-40')}
              style={d.count > 0 ? { backgroundColor: `color-mix(in srgb, var(--heat) ${25 + Math.round((d.count / max) * 70)}%, transparent)`, '--i': wi + di } as CSSProperties : { backgroundColor: 'color-mix(in srgb, var(--heat) 7%, transparent)', '--i': wi + di } as CSSProperties} />
          ))}
        </div>
      ))}
    </div>
  )
}

function StatusBar({ matches }: { matches: MatchSummary[] }) {
  const counts = statusCounts(matches)
  const total = Math.max(1, matches.length)
  const colour: Record<string, string> = { live: 'bg-emerald-600', upcoming: 'bg-[#14295f] dark:bg-[#5c76c4]', completed: 'bg-[#f5c542]', other: 'bg-slate-400' }
  return (
    <div>
      <div role="img" aria-label={STATUS_GROUPS.map((g) => `${counts[g.key]} ${g.label}`).join(', ')} className="flex h-4 gap-0.5 overflow-hidden rounded-full">
        {STATUS_GROUPS.map((g) => counts[g.key] > 0 && <div key={g.key} className={cn('fx-grow h-full', colour[g.key])} style={{ width: `${(counts[g.key] / total) * 100}%` }} title={`${g.label}: ${counts[g.key]}`} />)}
      </div>
      <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
        {STATUS_GROUPS.map((g) => (
          <li key={g.key} className="flex items-center justify-between gap-2"><span className="flex items-center gap-1.5 text-slate-700"><span className={cn('size-2.5 rounded-sm', colour[g.key])} aria-hidden />{g.label}</span><span className="font-bold tabular-nums text-slate-900">{counts[g.key]}</span></li>
        ))}
      </ul>
    </div>
  )
}

/** The dashboard's analytics: totals, a fixtures calendar and heat maps built from the scorecards of every match played. */
export default function DashboardAnalytics({ matches }: { matches: MatchSummary[] }) {
  const played = useMemo(() => matches.filter((m) => !['Scheduled', 'Cancelled'].includes(m.status)), [matches])
  const results = useQueries({
    queries: played.map((m) => ({
      queryKey: ['dashboard-state', m.id],
      queryFn: () => api.get<MatchState>(`/api/matches/${m.id}/state`),
      staleTime: 30_000,
    })),
  })
  const stateKey = results.map((r) => r.dataUpdatedAt).join(',')
  const rows = useMemo(() => {
    const states: Record<string, MatchState | undefined> = {}
    played.forEach((m, i) => { states[m.id] = results[i]?.data })
    return collectInnings(played, states)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [played, stateKey])

  const t = totals(rows)
  const pos = battingPositionMatrix(rows)
  const posMax = Math.max(0, ...pos.flatMap((r) => r.cells.map((c) => c ?? 0)))
  const wk = wicketsByOver(rows)
  const wkMax = Math.max(0, ...wk.rows.flatMap((r) => r.cells))
  const wkCols = Array.from({ length: 10 }, (_, i) => (wk.size === 1 ? `${i + 1}` : `${i * wk.size + 1}-${(i + 1) * wk.size}`))
  const rr = rows.slice(0, 8)
  const rrMax = Math.max(1, ...rr.map((r) => r.runRate))
  const loading = results.some((r) => r.isLoading)

  return (
    <section aria-label="Analytics" className="mb-8">
      <div className="mb-3 flex items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-slate-900">Analytics</h2>
          <p className="text-xs text-slate-600">{rows.length} innings from {played.length} matches{loading ? ' · loading…' : ''}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 2xl:grid-cols-6">
        <Kpi order={0} icon={Layers} label="Innings played" value={t.innings} sub={`${played.length} matches`} />
        <Kpi order={1} icon={Target} label="Runs scored" value={t.runs} sub={`${t.extras} extras`} />
        <Kpi order={2} icon={CircleDot} label="Wickets" value={t.wickets} />
        <Kpi order={3} icon={Zap} label="Fours · Sixes" value={`${t.fours} · ${t.sixes}`} sub={`${t.fours * 4 + t.sixes * 6} off boundaries`} />
        <Kpi order={4} icon={Activity} label="Average run rate" value={t.avgRunRate.toFixed(2)} sub="runs per over" />
        <Kpi order={5} icon={Trophy} label="Top scorer" value={topBatters(rows, 1)[0]?.value ?? '–'} sub={topBatters(rows, 1)[0]?.name} />
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-3">
        <Panel order={6} icon={CalendarRange} title="Fixtures calendar" hint="Matches per day, last 16 weeks" className="lg:col-span-2"><FixtureCalendar matches={matches} /></Panel>
        <Panel order={7} icon={Layers} title="Matches by status"><StatusBar matches={matches} /></Panel>
      </div>

      <div className="mt-3 grid gap-3 xl:grid-cols-2">
        <Panel order={8} icon={Grid3x3} title="Runs by batting position" hint="Darker means more runs from that spot in the order">
          {pos.length ? <HeatGrid rows={pos} columns={Array.from({ length: 11 }, (_, i) => `${i + 1}`)} max={posMax} unit="runs" label="Heat map of runs scored by batting position for each innings" /> : <Empty>Heat map appears once a match has a scorecard.</Empty>}
        </Panel>
        <Panel order={9} icon={Flame} title="When wickets fall" hint={`Wickets per ${wk.size === 1 ? 'over' : `${wk.size} overs`}, by innings`}>
          {wk.rows.length ? <HeatGrid rows={wk.rows} columns={wkCols} max={wkMax} unit="wickets" label="Heat map of wickets by over for each innings" /> : <Empty>Needs a match scored ball by ball (hand-entered or imported scorecards have no wicket times).</Empty>}
        </Panel>
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-3">
        <Panel order={10} icon={Trophy} title="Top run scorers"><Bars items={topBatters(rows)} unit="runs" /></Panel>
        <Panel order={11} icon={CircleDot} title="Top wicket takers"><Bars items={topBowlers(rows)} unit="wickets" /></Panel>
        <Panel order={12} icon={Activity} title="Run rate by innings" hint="Runs per over">
          {rr.length ? (
            <ol className="grid gap-2.5">
              {rr.map((r, i) => (
                <li key={`${r.matchId}-${r.inningsNumber}-${i}`} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 text-sm" title={`${r.label}: ${r.runs}/${r.wickets} in ${r.overs} overs`}>
                  <div className="min-w-0">
                    <div className="flex items-baseline justify-between gap-2"><span className="truncate text-xs font-medium text-slate-800">{r.label}</span><span className="shrink-0 text-[11px] text-slate-600">{r.runs}/{r.wickets}</span></div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100"><div className="fx-grow h-full rounded-r-full bg-[#14295f] dark:bg-[#5c76c4]" style={{ width: `${(r.runRate / rrMax) * 100}%`, '--i': i } as CSSProperties} /></div>
                  </div>
                  <span className="w-10 text-right text-sm font-bold tabular-nums text-slate-900">{r.runRate.toFixed(2)}</span>
                </li>
              ))}
            </ol>
          ) : <Empty>No innings yet.</Empty>}
        </Panel>
      </div>
    </section>
  )
}
