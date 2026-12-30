import type { MatchState } from '../../lib/types'

export interface WatchItem { id: string; who: string; detail: string; togo: number }

const next = (value: number, steps: number[]) => steps.find((s) => s > value)
const STEPS = [50, 100, 150, 200, 250, 300]

/** Things about to happen that the streamer can talk up: a batter near 50 or 100, a bowler one wicket from three, four or five, the team near a hundred, the partnership near 50. Within `window` runs. */
export function milestoneWatch(state: MatchState, window = 10): WatchItem[] {
  const inn = state.innings
  if (!inn || inn.status !== 'InProgress') return []
  const out: WatchItem[] = []
  for (const b of [inn.striker, inn.nonStriker]) {
    if (!b) continue
    const target = next(b.runs, [50, 100, 150, 200])
    if (target && target - b.runs <= window) out.push({ id: `bat-${b.playerId}`, who: b.name, detail: `On ${b.runs}, needs ${target - b.runs} for ${target === 50 ? 'a fifty' : `${target}`}`, togo: target - b.runs })
  }
  const bw = inn.bowler
  if (bw && bw.wickets >= 2 && bw.wickets <= 4) out.push({ id: `bowl-${bw.playerId}`, who: bw.name, detail: `${bw.wickets} wickets, one more for ${bw.wickets + 1}`, togo: 1 })
  const team = next(inn.runs, STEPS)
  if (team && team - inn.runs <= window) out.push({ id: 'team', who: inn.battingTeam.name, detail: `Score ${inn.runs}, needs ${team - inn.runs} for ${team}`, togo: team - inn.runs })
  const ps = next(inn.partnership.runs, [50, 100, 150])
  if (ps && ps - inn.partnership.runs <= window) out.push({ id: 'ps', who: 'Partnership', detail: `On ${inn.partnership.runs}, needs ${ps - inn.partnership.runs} for ${ps}`, togo: ps - inn.partnership.runs })
  return out.sort((a, b) => a.togo - b.togo)
}
