import type { CreateMatchInput, MatchSummary } from '../../lib/types'
import { fromLocalInput } from '../../lib/utils'

export interface DuplicateOptions { firstStart: string; count: number; daysBetween: number }
export const MAX_COPIES = 10

/** The matches to create: the same teams, venue, tournament, rules and theme, one every `daysBetween` days. A series gets the next free match numbers. */
export function planDuplicates(src: MatchSummary, o: DuplicateOptions): CreateMatchInput[] {
  const count = Math.min(MAX_COPIES, Math.max(1, Math.floor(o.count)))
  return Array.from({ length: count }, (_, i) => {
    let start: string | null = null
    if (o.firstStart) {
      const d = new Date(o.firstStart)
      d.setDate(d.getDate() + i * Math.max(0, Math.floor(o.daysBetween)))
      start = Number.isNaN(d.getTime()) ? fromLocalInput(o.firstStart) : d.toISOString()
    }
    return {
      tournamentId: src.tournamentId, homeTeamId: src.homeTeamId, awayTeamId: src.awayTeamId, venueId: src.venueId, matchRulesId: src.matchRulesId,
      overlayThemeId: src.overlayThemeId, title: null, matchFormat: src.matchFormat, scheduledStart: start, seriesMatchNumber: null,
    }
  })
}

export function duplicateError(o: DuplicateOptions): string | null {
  if (!Number.isFinite(o.count) || o.count < 1 || o.count > MAX_COPIES) return `Choose 1 to ${MAX_COPIES} matches.`
  if (!Number.isFinite(o.daysBetween) || o.daysBetween < 0 || o.daysBetween > 60) return 'Days between matches: 0 to 60.'
  return null
}
