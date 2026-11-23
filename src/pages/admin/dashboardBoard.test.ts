import { describe, expect, it } from 'vitest'
import type { MatchState, MatchSummary } from '../../lib/types'
import { boardColumns, progressOf, scoreLine, spotlight } from './dashboardBoard'

const m = (id: string, status: MatchSummary['status'], start: string | null = null): MatchSummary => ({
  id, title: id, tournamentId: 't', tournamentName: 'T', homeTeamId: 'h', awayTeamId: 'a', homeTeamName: 'India', awayTeamName: 'Australia',
  homeShortName: 'IND', awayShortName: 'AUS', venueId: 'v', venueName: 'V', matchRulesId: 'r', overlayThemeId: null, matchFormat: 'T20',
  status, scheduledStart: start, tossWinnerTeamId: null, tossDecision: null, resultText: null, squadSize: 22,
})

describe('dashboard match board', () => {
  it('puts each match in its column, breaks together, cancelled ones left off, upcoming soonest first', () => {
    const cols = boardColumns([
      m('later', 'Scheduled', '2026-12-02T10:00:00Z'), m('soon', 'Scheduled', '2026-12-01T10:00:00Z'), m('toss', 'TossCompleted'),
      m('live', 'Live'), m('rain', 'RainDelay'), m('tea', 'Paused'), m('done', 'Completed'), m('gone', 'Cancelled'),
    ])
    expect(cols.scheduled.map((x) => x.id)).toEqual(['soon', 'later'])
    expect(cols.toss.map((x) => x.id)).toEqual(['toss'])
    expect(cols.live.map((x) => x.id)).toEqual(['live'])
    expect(cols.break.map((x) => x.id).sort()).toEqual(['rain', 'tea'])
    expect(cols.done.map((x) => x.id)).toEqual(['done'])
  })

  it('shows only the latest finished matches', () => {
    const done = Array.from({ length: 9 }, (_, i) => m(`d${i}`, 'Completed', `2026-11-${10 + i}T10:00:00Z`))
    expect(boardColumns(done, 3).done.map((x) => x.id)).toEqual(['d8', 'd7', 'd6'])
  })

  it('spotlights what is on, then what is next, then the latest results', () => {
    const ids = spotlight([m('old', 'Completed', '2026-11-01T00:00:00Z'), m('next', 'Scheduled', '2026-12-01T00:00:00Z'), m('on', 'InningsBreak')], 6).map((x) => x.id)
    expect(ids).toEqual(['on', 'next', 'old'])
  })
})

describe('match card progress and score', () => {
  const state = (over: Partial<MatchState>): MatchState => ({
    isTest: false, oversPerInnings: 20, ballsPerOver: 6, testClock: null,
    scorecard: [{ overs: '20.0' }, { overs: '10.0' }] as MatchState['scorecard'],
    innings: { battingTeam: { shortName: 'AUS' }, runs: 88, wickets: 2, overs: '10.0' } as MatchState['innings'], ...over,
  } as MatchState)

  it('counts overs bowled of both innings in a limited-overs match', () => {
    expect(progressOf(m('x', 'Live'), state({}))).toBe(75)
    expect(scoreLine(state({}))).toBe('AUS 88/2 (10.0)')
  })
  it('uses the day in a Test, and is empty before the start and full once finished', () => {
    expect(progressOf(m('x', 'Live'), state({ isTest: true, testClock: { day: 3 } as MatchState['testClock'] }))).toBe(50)
    expect(progressOf(m('x', 'Scheduled'), undefined)).toBe(0)
    expect(progressOf(m('x', 'Completed'), undefined)).toBe(100)
    expect(scoreLine(null)).toBeNull()
  })
})
