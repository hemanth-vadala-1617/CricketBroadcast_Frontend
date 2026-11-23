import type { MatchState, MatchStatus, MatchSummary } from '../../lib/types'

/** The columns of the match board, left to right: a match moves along them as it is set up, played and finished. */
export const BOARD_COLUMNS = [
  { key: 'scheduled', label: 'Scheduled', dot: 'bg-slate-400', statuses: ['Scheduled'] },
  { key: 'toss', label: 'Toss done', dot: 'bg-sky-500', statuses: ['TossCompleted'] },
  { key: 'live', label: 'Live', dot: 'bg-emerald-500', statuses: ['Live'] },
  { key: 'break', label: 'Break', dot: 'bg-amber-500', statuses: ['InningsBreak', 'RainDelay', 'Paused'] },
  { key: 'done', label: 'Completed', dot: 'bg-violet-500', statuses: ['Completed', 'Abandoned'] },
] as const satisfies readonly { key: string; label: string; dot: string; statuses: readonly MatchStatus[] }[]

export type BoardKey = (typeof BOARD_COLUMNS)[number]['key']

const isLive = (s: MatchStatus) => s === 'Live' || s === 'InningsBreak' || s === 'RainDelay' || s === 'Paused'
const time = (m: MatchSummary) => (m.scheduledStart ? new Date(m.scheduledStart).getTime() : 0)

/** Matches per column. Upcoming ones soonest first; finished ones latest first, only the last few. Cancelled matches are left off. */
export function boardColumns(matches: MatchSummary[], doneLimit = 6): Record<BoardKey, MatchSummary[]> {
  const out = Object.fromEntries(BOARD_COLUMNS.map((c) => [c.key, [] as MatchSummary[]])) as Record<BoardKey, MatchSummary[]>
  for (const m of matches) {
    const col = BOARD_COLUMNS.find((c) => (c.statuses as readonly MatchStatus[]).includes(m.status))
    if (col) out[col.key].push(m)
  }
  for (const k of ['scheduled', 'toss', 'live', 'break'] as const) out[k].sort((a, b) => time(a) - time(b))
  out.done = out.done.sort((a, b) => time(b) - time(a)).slice(0, doneLimit)
  return out
}

/** The cards across the top: what is on now, then the next few, then the latest results (at most `count`). */
export function spotlight(matches: MatchSummary[], count = 6): MatchSummary[] {
  const live = matches.filter((m) => isLive(m.status))
  const next = matches.filter((m) => m.status === 'Scheduled' || m.status === 'TossCompleted').sort((a, b) => time(a) - time(b))
  const done = matches.filter((m) => m.status === 'Completed').sort((a, b) => time(b) - time(a))
  return [...live, ...next, ...done].slice(0, count)
}

/**
 * How far the match has got, 0-100, for the card's progress bar: overs bowled of the overs available in a limited-overs match
 * (both innings), the day of five in a Test, nothing before the start and full once finished.
 */
export function progressOf(m: MatchSummary, state: MatchState | null | undefined): number {
  if (m.status === 'Completed' || m.status === 'Abandoned') return 100
  if (!isLive(m.status) || !state) return 0
  if (state.isTest) return Math.min(100, Math.round(((state.testClock?.day ?? 1) - 1) / 5 * 100 + 10))
  const perInnings = state.oversPerInnings * state.ballsPerOver
  if (perInnings <= 0) return 0
  const bowled = state.scorecard.reduce((sum, c) => {
    const [o, b] = c.overs.split('.').map(Number)
    return sum + (o ?? 0) * state.ballsPerOver + (b ?? 0)
  }, 0)
  return Math.min(100, Math.round(bowled / (perInnings * 2) * 100))
}

/** "IND 486/4 (125.0)" for the side batting now, or null before the first innings. */
export function scoreLine(state: MatchState | null | undefined): string | null {
  const inn = state?.innings
  return inn ? `${inn.battingTeam.shortName} ${inn.runs}/${inn.wickets} (${inn.overs})` : null
}
