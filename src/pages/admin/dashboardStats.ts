import type { MatchState, MatchSummary } from '../../lib/types'

/** One innings of one match, flattened for the dashboard's analytics (built from the match states the dashboard already loads). */
export interface InningsRow {
  matchId: string
  label: string
  team: string
  inningsNumber: number
  runs: number
  wickets: number
  overs: string
  legalBalls: number
  runRate: number
  extras: number
  fours: number
  sixes: number
  batting: { playerId: string; name: string; runs: number; balls: number }[]
  bowling: { playerId: string; name: string; wickets: number; runs: number; overs: string }[]
  fallOfWickets: { overs: string }[]
}

const ballsOf = (overs: string, perOver: number) => {
  const [o, b] = overs.split('.').map(Number)
  return (o ?? 0) * perOver + (b ?? 0)
}

/** Every innings with a scorecard, newest match first. */
export function collectInnings(matches: MatchSummary[], states: Record<string, MatchState | undefined>): InningsRow[] {
  const order = [...matches].sort((a, b) => (b.scheduledStart ?? '').localeCompare(a.scheduledStart ?? ''))
  const rows: InningsRow[] = []
  for (const m of order) {
    const st = states[m.id]
    if (!st?.scorecard?.length) continue
    for (const c of st.scorecard) {
      rows.push({
        matchId: m.id,
        label: `${c.battingTeam.shortName} · ${m.seriesLabel ?? `${m.homeShortName} v ${m.awayShortName}`}`,
        team: c.battingTeam.shortName,
        inningsNumber: c.inningsNumber,
        runs: c.runs, wickets: c.wickets, overs: c.overs, legalBalls: ballsOf(c.overs, st.ballsPerOver), runRate: c.runRate, extras: c.extras,
        fours: c.batting.reduce((s, b) => s + b.fours, 0),
        sixes: c.batting.reduce((s, b) => s + b.sixes, 0),
        batting: c.batting.map((b) => ({ playerId: b.playerId, name: b.name, runs: b.runs, balls: b.balls })),
        bowling: c.bowling.map((b) => ({ playerId: b.playerId, name: b.name, wickets: b.wickets, runs: b.runs, overs: b.overs })),
        fallOfWickets: c.fallOfWickets.map((f) => ({ overs: f.overs })),
      })
    }
  }
  return rows
}

export interface Totals { innings: number; runs: number; wickets: number; fours: number; sixes: number; extras: number; avgRunRate: number }
export function totals(rows: InningsRow[]): Totals {
  const t = rows.reduce((a, r) => ({ runs: a.runs + r.runs, wickets: a.wickets + r.wickets, fours: a.fours + r.fours, sixes: a.sixes + r.sixes, extras: a.extras + r.extras, balls: a.balls + r.legalBalls }),
    { runs: 0, wickets: 0, fours: 0, sixes: 0, extras: 0, balls: 0 })
  return { innings: rows.length, runs: t.runs, wickets: t.wickets, fours: t.fours, sixes: t.sixes, extras: t.extras, avgRunRate: t.balls ? Math.round((t.runs / t.balls) * 6 * 100) / 100 : 0 }
}

/** Runs scored by each batting position (1 to 11), one row per innings; positions not used stay null. */
export function battingPositionMatrix(rows: InningsRow[], limit = 8): { label: string; cells: (number | null)[] }[] {
  return rows.slice(0, limit).map((r) => ({
    label: r.label,
    cells: Array.from({ length: 11 }, (_, i) => (r.batting[i] ? r.batting[i]!.runs : null)),
  }))
}

/** Wickets per block of overs, one row per innings that was scored ball by ball. `blocks` columns, each `size` overs wide (size grows for long innings). */
export function wicketsByOver(rows: InningsRow[], limit = 8, blocks = 10): { rows: { label: string; cells: number[] }[]; size: number } {
  // an innings entered by hand or imported has its wickets but not when they fell: it is left out rather than shown as zeros
  const picked = rows.filter((r) => r.fallOfWickets.length > 0).slice(0, limit)
  const longest = Math.max(1, ...picked.map((r) => Math.ceil(ballsOf(r.overs, 6) / 6)), ...picked.flatMap((r) => r.fallOfWickets.map((f) => Math.floor(ballsOf(f.overs, 6) / 6) + 1)))
  const size = Math.max(1, Math.ceil(longest / blocks))
  return {
    size,
    rows: picked.map((r) => {
      const cells = Array<number>(blocks).fill(0)
      for (const f of r.fallOfWickets) {
        const over = Math.floor(ballsOf(f.overs, 6) / 6)
        cells[Math.min(blocks - 1, Math.floor(over / size))]! += 1
      }
      return { label: r.label, cells }
    }),
  }
}

export interface Leader { id: string; name: string; value: number; detail: string }

/** Top run scorers across all innings (a player's innings are added up). */
export function topBatters(rows: InningsRow[], n = 5): Leader[] {
  const m = new Map<string, { name: string; runs: number; balls: number; inns: number }>()
  for (const r of rows) for (const b of r.batting) {
    const e = m.get(b.playerId) ?? { name: b.name, runs: 0, balls: 0, inns: 0 }
    e.runs += b.runs; e.balls += b.balls; e.inns += b.balls > 0 || b.runs > 0 ? 1 : 0
    m.set(b.playerId, e)
  }
  return [...m.entries()].map(([id, e]) => ({ id, name: e.name, value: e.runs, detail: `${e.balls} balls` })).filter((l) => l.value > 0).sort((a, b) => b.value - a.value).slice(0, n)
}

/** Top wicket takers across all innings. */
export function topBowlers(rows: InningsRow[], n = 5): Leader[] {
  const m = new Map<string, { name: string; wickets: number; runs: number }>()
  for (const r of rows) for (const b of r.bowling) {
    const e = m.get(b.playerId) ?? { name: b.name, wickets: 0, runs: 0 }
    e.wickets += b.wickets; e.runs += b.runs
    m.set(b.playerId, e)
  }
  return [...m.entries()].map(([id, e]) => ({ id, name: e.name, value: e.wickets, detail: `${e.runs} runs conceded` })).filter((l) => l.value > 0).sort((a, b) => b.value - a.value || a.name.localeCompare(b.name)).slice(0, n)
}

const LIVE_STATUSES = new Set(['Live', 'InningsBreak', 'RainDelay', 'Paused'])
export const STATUS_GROUPS = [
  { key: 'live', label: 'Live' },
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'completed', label: 'Completed' },
  { key: 'other', label: 'Abandoned / cancelled' },
] as const
export type StatusKey = (typeof STATUS_GROUPS)[number]['key']

export function statusCounts(matches: MatchSummary[]): Record<StatusKey, number> {
  const out: Record<StatusKey, number> = { live: 0, upcoming: 0, completed: 0, other: 0 }
  for (const m of matches) {
    if (LIVE_STATUSES.has(m.status)) out.live++
    else if (m.status === 'Scheduled' || m.status === 'TossCompleted') out.upcoming++
    else if (m.status === 'Completed') out.completed++
    else out.other++
  }
  return out
}

export interface CalendarDay { date: Date; count: number; future: boolean }

/** Matches per day for the last `weeks` weeks (Monday first), as columns of seven days. Days after `today` are marked `future`. */
export function fixtureCalendar(matches: MatchSummary[], today = new Date(), weeks = 16): CalendarDay[][] {
  const day = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  const monday = new Date(day); monday.setDate(day.getDate() - ((day.getDay() + 6) % 7))
  const start = new Date(monday); start.setDate(monday.getDate() - (weeks - 1) * 7)
  const counts = new Map<string, number>()
  const key = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
  for (const m of matches) if (m.scheduledStart) { const k = key(new Date(m.scheduledStart)); counts.set(k, (counts.get(k) ?? 0) + 1) }
  return Array.from({ length: weeks }, (_, w) => Array.from({ length: 7 }, (_, d) => {
    const date = new Date(start); date.setDate(start.getDate() + w * 7 + d)
    return { date, count: counts.get(key(date)) ?? 0, future: date > day }
  }))
}
