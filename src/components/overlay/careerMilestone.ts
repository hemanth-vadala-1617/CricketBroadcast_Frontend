import type { MatchState } from '../../lib/types'

/** What can be counted. "Custom" lets the producer type anything (catches, stumpings, ducks...). */
export const CAREER_STATS = ['Centuries', 'Half centuries', 'Sixes', 'Fours', 'Wickets', 'Runs', 'Matches', 'Catches', '5-wicket hauls'] as const

/** The next round number to aim for: 49 -> 50, 99 -> 100, 149 -> 150, runs 7,950 -> 8,000. Already on it, the one after. */
export function nextMilestone(stat: string, current: number): number {
  if (!Number.isFinite(current) || current < 0) return 10
  const runs = stat.trim().toLowerCase() === 'runs'
  const step = runs ? (current < 1000 ? 100 : 1000) : current < 10 ? 5 : current < 100 ? 10 : current < 500 ? 50 : current < 1000 ? 100 : 500
  return (Math.floor(current / step) + 1) * step
}

export interface CareerMilestoneView { name: string; photoUrl: string | null; stat: string; current: number; target: number; remaining: number; reached: boolean; progress: number }

/** The career-milestone card's figures from the graphic's payload, or null when something is missing. */
export function careerMilestoneView(state: MatchState): CareerMilestoneView | null {
  const p = state.graphics.CareerMilestone?.payload
  if (!p) return null
  const name = typeof p.name === 'string' ? p.name.trim() : ''
  const stat = typeof p.stat === 'string' ? p.stat.trim() : ''
  const current = typeof p.current === 'number' ? p.current : NaN
  const target = typeof p.target === 'number' ? p.target : NaN
  if (!name || !stat || !Number.isFinite(current) || !Number.isFinite(target) || target < 1) return null
  const photoUrl = typeof p.photoUrl === 'string' && p.photoUrl ? p.photoUrl : null
  return { name, photoUrl, stat, current, target, remaining: Math.max(0, target - current), reached: current >= target, progress: Math.min(1, Math.max(0, current / target)) }
}
