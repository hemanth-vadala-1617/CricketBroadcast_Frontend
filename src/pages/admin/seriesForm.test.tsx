import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { applyTournament, emptyMatchForm, pickTeam, seriesTeams, toCreateInput, validateMatchForm } from './matchForm'
import type { MatchRules, Tournament } from '../../lib/types'
import { referenceState } from '../../components/overlay/fixtures'
import { BroadcastOverlay, seriesLine } from '../../components/overlay/BroadcastOverlay'

const rules = { id: 'r1', name: 'ODI', isTest: false } as MatchRules
const series = { id: 's1', format: 'ODI', kind: 'Series', seriesMatches: 3, seriesTeamAId: 'ind', seriesTeamBId: 'aus', defaultMatchRulesId: null, overlayThemeId: null } as Tournament
const league = { id: 't1', format: 'T20', kind: 'Tournament', seriesMatches: null, seriesTeamAId: null, seriesTeamBId: null, defaultMatchRulesId: null, overlayThemeId: null } as Tournament

describe('scheduling a match of a series', () => {
  it('fills in the two series teams, keeping a home / away order already chosen', () => {
    expect(seriesTeams(series)).toEqual(['ind', 'aus'])
    expect(seriesTeams(league)).toBeNull()
    expect(applyTournament(emptyMatchForm, series, [rules])).toMatchObject({ homeTeamId: 'ind', awayTeamId: 'aus' })
    expect(applyTournament({ ...emptyMatchForm, homeTeamId: 'aus', awayTeamId: 'ind' }, series, [rules])).toMatchObject({ homeTeamId: 'aus', awayTeamId: 'ind' })
  })

  it('swaps home and away when the team on the other side is picked', () => {
    const f = { ...emptyMatchForm, homeTeamId: 'ind', awayTeamId: 'aus' }
    expect(pickTeam(f, 'home', 'aus')).toMatchObject({ homeTeamId: 'aus', awayTeamId: 'ind' })
    expect(pickTeam(f, 'away', 'ind')).toMatchObject({ homeTeamId: 'aus', awayTeamId: 'ind' })
    expect(pickTeam(f, 'away', 'eng')).toMatchObject({ homeTeamId: 'ind', awayTeamId: 'eng' })
    expect(pickTeam(f, 'home', '')).toMatchObject({ homeTeamId: '', awayTeamId: 'aus' })
  })

  it('refuses another team, and sends the chosen match number only for a series', () => {
    const f = { ...emptyMatchForm, tournamentId: 's1', homeTeamId: 'eng', awayTeamId: 'aus', venueId: 'v', matchRulesId: 'r1', seriesMatchNumber: '2' }
    expect(validateMatchForm(f, series)).toMatch(/two teams of the series/)
    expect(validateMatchForm({ ...f, homeTeamId: 'ind' }, series)).toBeNull()
    expect(toCreateInput({ ...f, homeTeamId: 'ind' }, rules, series).seriesMatchNumber).toBe(2)
    expect(toCreateInput({ ...f, homeTeamId: 'ind', seriesMatchNumber: '' }, rules, series).seriesMatchNumber).toBeNull()
    expect(toCreateInput({ ...f, tournamentId: 't1', homeTeamId: 'ind' }, rules, league).seriesMatchNumber).toBeNull()
  })
})

describe('series on the overlay', () => {
  const info = { name: 'India tour of Australia', shortName: 'IND v AUS', matchLabel: '2nd ODI', totalMatches: 3, homeWins: 0, awayWins: 1, scoreText: 'IND lead 1-0' }
  it('shows the match and the series score on the scorebug', () => {
    render(<BroadcastOverlay state={{ ...referenceState(), series: info }} />)
    expect(screen.getByTestId('series-chip')).toHaveTextContent('2nd ODI · IND lead 1-0')
  })
  it('shows nothing for a match outside a series', () => {
    render(<BroadcastOverlay state={referenceState()} />)
    expect(screen.queryByTestId('series-chip')).toBeNull()
    expect(seriesLine(referenceState())).toBeNull()
    expect(seriesLine({ ...referenceState(), series: info })).toBe('2nd ODI, India tour of Australia · IND lead 1-0')
  })
})
