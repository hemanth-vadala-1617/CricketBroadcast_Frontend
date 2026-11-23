import type { CreateMatchInput, MatchFormat, MatchRules, MatchSummary, Tournament } from '../../lib/types'
import { fromLocalInput, toLocalInput } from '../../lib/utils'

export interface MatchFormValues {
  tournamentId: string
  homeTeamId: string
  awayTeamId: string
  venueId: string
  matchRulesId: string
  overlayThemeId: string
  title: string
  scheduledStart: string // datetime-local value
  /** In a series: which match this is ('' = the next free number). */
  seriesMatchNumber: string
}

export const emptyMatchForm: MatchFormValues = {
  tournamentId: '', homeTeamId: '', awayTeamId: '', venueId: '', matchRulesId: '', overlayThemeId: '', title: '', scheduledStart: '', seriesMatchNumber: '',
}

export function fromSummary(m: MatchSummary): MatchFormValues {
  return {
    tournamentId: m.tournamentId, homeTeamId: m.homeTeamId, awayTeamId: m.awayTeamId, venueId: m.venueId,
    matchRulesId: m.matchRulesId, overlayThemeId: m.overlayThemeId ?? '', title: m.title, scheduledStart: toLocalInput(m.scheduledStart),
    seriesMatchNumber: m.seriesMatchNumber ? String(m.seriesMatchNumber) : '',
  }
}

/** Picking a tournament pre-fills rules and theme from its defaults (rules must still exist). */
export function applyTournament(form: MatchFormValues, tournament: Tournament | undefined, rules: MatchRules[]): MatchFormValues {
  if (!tournament) return { ...form, tournamentId: '', seriesMatchNumber: '' }
  const rulesOk = tournament.defaultMatchRulesId && rules.some((r) => r.id === tournament.defaultMatchRulesId)
  // a series is always between its two teams: fill them in (keeping the home/away order the user already chose)
  const pair = seriesTeams(tournament)
  const teams = pair && !(pair.includes(form.homeTeamId) && pair.includes(form.awayTeamId)) ? { homeTeamId: pair[0], awayTeamId: pair[1] } : {}
  return {
    ...form,
    ...teams,
    seriesMatchNumber: pair ? form.seriesMatchNumber : '',
    tournamentId: tournament.id,
    matchRulesId: rulesOk ? tournament.defaultMatchRulesId! : form.matchRulesId,
    overlayThemeId: tournament.overlayThemeId ?? form.overlayThemeId,
  }
}

/** Test rules always mean a TEST match; otherwise the tournament's format applies. */
export function matchFormatFor(rules: MatchRules | undefined, tournament: Tournament | undefined): MatchFormat {
  if (rules?.isTest) return 'TEST'
  return tournament?.format ?? 'T20'
}

/** The two teams of a series (null for a tournament). */
export function seriesTeams(t: Tournament | undefined): [string, string] | null {
  return t?.kind === 'Series' && t.seriesTeamAId && t.seriesTeamBId ? [t.seriesTeamAId, t.seriesTeamBId] : null
}

export function validateMatchForm(f: MatchFormValues, tournament?: Tournament): string | null {
  if (!f.tournamentId) return 'Choose a tournament.'
  if (!f.homeTeamId || !f.awayTeamId) return 'Choose both teams.'
  if (f.homeTeamId === f.awayTeamId) return 'Home and away teams must be different.'
  const pair = seriesTeams(tournament)
  if (pair && !(pair.includes(f.homeTeamId) && pair.includes(f.awayTeamId))) return 'A series match is between the two teams of the series.'
  if (!f.venueId) return 'Choose a venue.'
  if (!f.matchRulesId) return 'Choose the match rules.'
  return null
}

export function toCreateInput(f: MatchFormValues, rules: MatchRules | undefined, tournament: Tournament | undefined): CreateMatchInput {
  return {
    tournamentId: f.tournamentId, homeTeamId: f.homeTeamId, awayTeamId: f.awayTeamId, venueId: f.venueId, matchRulesId: f.matchRulesId,
    overlayThemeId: f.overlayThemeId || null, title: f.title.trim() || null,
    matchFormat: matchFormatFor(rules, tournament), scheduledStart: fromLocalInput(f.scheduledStart),
    seriesMatchNumber: seriesTeams(tournament) && f.seriesMatchNumber ? Number(f.seriesMatchNumber) : null,
  }
}

/**
 * Picks the home or away team. Choosing the team already on the other side swaps the two, so the order can always be changed
 * (in a series both lists hold the same two teams, so there is no other way to put the away side at home).
 */
export function pickTeam(form: MatchFormValues, side: 'home' | 'away', teamId: string): MatchFormValues {
  const [mine, other] = side === 'home' ? ['homeTeamId', 'awayTeamId'] as const : ['awayTeamId', 'homeTeamId'] as const
  if (teamId && teamId === form[other]) return { ...form, [mine]: teamId, [other]: form[mine] }
  return { ...form, [mine]: teamId }
}
