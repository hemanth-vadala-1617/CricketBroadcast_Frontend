import type { MatchState } from '../../lib/types'

/** "12.3" -> 75 legal balls (6-ball overs). null when it is not a valid overs figure. */
export function oversToBalls(text: string, ballsPerOver: number): number | null {
  const m = /^\s*(\d+)(?:\.(\d*))?\s*$/.exec(text)
  if (!m) return null
  const balls = m[2] ? Number(m[2]) : 0
  if (balls >= ballsPerOver) return null
  return Number(m[1]) * ballsPerOver + balls
}
export function ballsToOvers(balls: number, ballsPerOver: number): string {
  const b = Math.max(0, balls)
  return `${Math.floor(b / ballsPerOver)}.${b % ballsPerOver}`
}

export interface BatRow { playerId: string; name: string; runs: number; balls: number; fours: number; sixes: number; out: boolean; outOnBall: boolean; dismissalText: string }
export interface BowlRow { playerId: string; name: string; overs: string; maidens: number; runs: number; wickets: number }
export interface Draft {
  runs: number; wickets: number; overs: string; extras: number
  batters: BatRow[]; bowlers: BowlRow[]
  strikerId: string; nonStrikerId: string; bowlerId: string
}
/** Team fields the scorer typed himself: they stop following the batters / bowlers. */
export interface Pinned { runs: boolean; wickets: boolean; overs: boolean }

/** The form, filled with what the current innings shows now. */
export function draftFrom(state: MatchState): Draft | null {
  const inn = state.innings
  if (!inn) return null
  const card = state.scorecard.find((c) => c.inningsNumber === inn.inningsNumber)
  return {
    runs: inn.runs, wickets: inn.wickets, overs: inn.overs, extras: inn.extras,
    batters: (card?.batting ?? []).map((b) => ({
      playerId: b.playerId, name: b.name, runs: b.runs, balls: b.balls, fours: b.fours, sixes: b.sixes,
      out: b.status === 'out', outOnBall: b.status === 'out' && !b.outByHand, dismissalText: b.status === 'out' ? b.dismissalText : '',
    })),
    bowlers: (card?.bowling ?? []).map((b) => ({ playerId: b.playerId, name: b.name, overs: b.overs, maidens: b.maidens, runs: b.runs, wickets: b.wickets })),
    strikerId: inn.striker?.playerId ?? '', nonStrikerId: inn.nonStriker?.playerId ?? '', bowlerId: inn.bowler?.playerId ?? '',
  }
}

/**
 * Keeps the team total in step with the lines, as a scorer expects: 4 more runs for a batter is 4 more for the side, a batter marked
 * out is one more wicket, an over more for a bowler is an over more for the innings. A team field the scorer typed is left alone.
 */
export function followTotals(original: Draft, draft: Draft, pinned: Pinned, ballsPerOver: number): Draft {
  const before = new Map(original.batters.map((b) => [b.playerId, b]))
  let runs = 0; let wickets = 0
  for (const b of draft.batters) {
    const o = before.get(b.playerId)
    runs += b.runs - (o?.runs ?? 0)
    wickets += Number(b.out) - Number(o?.out ?? false)
  }
  runs += draft.extras - original.extras
  const bowledBefore = new Map(original.bowlers.map((b) => [b.playerId, oversToBalls(b.overs, ballsPerOver) ?? 0]))
  let balls = 0
  for (const b of draft.bowlers) balls += (oversToBalls(b.overs, ballsPerOver) ?? 0) - (bowledBefore.get(b.playerId) ?? 0)
  const teamBalls = (oversToBalls(original.overs, ballsPerOver) ?? 0) + balls
  return {
    ...draft,
    runs: pinned.runs ? draft.runs : Math.max(0, original.runs + runs),
    wickets: pinned.wickets ? draft.wickets : Math.max(0, original.wickets + wickets),
    overs: pinned.overs ? draft.overs : ballsToOvers(teamBalls, ballsPerOver),
  }
}

export interface ManualScorecardRequest {
  runs: number; wickets: number; overs: string; extras: number
  batters: { playerId: string; runs: number; balls: number; fours: number; sixes: number; out?: boolean; dismissalText?: string | null }[]
  bowlers: { playerId: string; overs: string; maidens: number; runs: number; wickets: number }[]
  strikerId?: string | null; nonStrikerId?: string | null; bowlerId?: string | null
  reason?: string | null
}

/** What to send: the team totals, and only the batters / bowlers / crease that were changed. */
export function toRequest(original: Draft, draft: Draft, reason: string): ManualScorecardRequest {
  const ob = new Map(original.batters.map((b) => [b.playerId, b]))
  const ow = new Map(original.bowlers.map((b) => [b.playerId, b]))
  return {
    runs: draft.runs, wickets: draft.wickets, overs: draft.overs.trim(), extras: draft.extras,
    batters: draft.batters.filter((b) => {
      const o = ob.get(b.playerId)
      return !o || o.runs !== b.runs || o.balls !== b.balls || o.fours !== b.fours || o.sixes !== b.sixes || o.out !== b.out || (b.out && o.dismissalText !== b.dismissalText)
    }).map((b) => ({
      playerId: b.playerId, runs: b.runs, balls: b.balls, fours: b.fours, sixes: b.sixes,
      ...(b.outOnBall ? {} : { out: b.out, dismissalText: b.out ? (b.dismissalText.trim() || null) : null }),
    })),
    bowlers: draft.bowlers.filter((b) => {
      const o = ow.get(b.playerId)
      return !o || o.overs !== b.overs || o.maidens !== b.maidens || o.runs !== b.runs || o.wickets !== b.wickets
    }).map(({ playerId, overs, maidens, runs, wickets }) => ({ playerId, overs: overs.trim(), maidens, runs, wickets })),
    strikerId: draft.strikerId !== original.strikerId ? draft.strikerId || null : null,
    nonStrikerId: draft.nonStrikerId !== original.nonStrikerId ? draft.nonStrikerId || null : null,
    bowlerId: draft.bowlerId !== original.bowlerId ? draft.bowlerId || null : null,
    reason: reason.trim() || null,
  }
}

/** Problems the server would refuse anyway, shown next to the Save button. */
export function draftProblems(draft: Draft, ballsPerOver: number): string[] {
  const out: string[] = []
  if (oversToBalls(draft.overs, ballsPerOver) === null) out.push(`Team overs must look like 12.3 (balls 0 to ${ballsPerOver - 1}).`)
  if (draft.extras > draft.runs) out.push('Extras cannot be more than the total.')
  for (const b of draft.batters) if (b.fours * 4 + b.sixes * 6 > b.runs) out.push(`${b.name}: fours and sixes add up to more than his runs.`)
  for (const b of draft.bowlers) if (oversToBalls(b.overs, ballsPerOver) === null) out.push(`${b.name}: overs must look like 3.4.`)
  if (draft.strikerId && draft.strikerId === draft.nonStrikerId) out.push('The striker and the non-striker must be different players.')
  return out
}
