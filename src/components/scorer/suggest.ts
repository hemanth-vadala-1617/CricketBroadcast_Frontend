import type { GraphicKey, MatchState } from '../../lib/types'

export interface Suggestion {
  id: string
  /** Short label for the moment: WICKET, FIFTY, END OF OVER... */
  event: string
  title: string
  options: { key: GraphicKey; label: string; payload?: Record<string, unknown> }[]
}

/** What just happened between two states of the same match, if it is worth putting a graphic on air for. Wicket first, then a milestone, then the end of an over. */
export function suggestionFor(prev: MatchState | null, cur: MatchState): Suggestion | null {
  const a = prev?.innings, b = cur.innings
  if (!prev || !a || !b || a.inningsId !== b.inningsId || cur.matchId !== prev.matchId) return null
  if (b.wickets > a.wickets) {
    return { id: `w${b.inningsId}-${b.wickets}`, event: 'WICKET', title: 'Show something on air?', options: [
      { key: 'Partnership', label: 'Partnership' }, { key: 'ScorecardFow', label: 'Fall of wickets' }, { key: 'MatchSummary', label: 'Match summary' }] }
  }
  const seen = new Set((prev.milestones ?? []).map((m) => m.id))
  const m = (cur.milestones ?? []).find((x) => !seen.has(x.id) && x.kind === 'Runs')
  if (m) {
    return { id: `m${m.id}`, event: m.value >= 100 ? 'HUNDRED' : 'FIFTY', title: `${m.name} reaches ${m.value}. Put it on air?`, options: [
      { key: 'PlayerIntro', label: 'Player spotlight', payload: { playerId: m.playerId } }, { key: 'WagonWheel', label: 'Wagon wheel' }, { key: 'HeadToHead', label: 'Head to head' }] }
  }
  if (b.legalBalls > a.legalBalls && b.legalBalls > 0 && b.overs.endsWith('.0')) {
    return { id: `o${b.inningsId}-${b.overs}`, event: 'END OF OVER', title: 'Over complete', options: [
      { key: 'OverComparison', label: 'Over comparison' }, { key: 'WinWorm', label: 'Win worm' }, { key: 'Partnership', label: 'Partnership' }] }
  }
  return null
}
