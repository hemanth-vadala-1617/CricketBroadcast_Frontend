import { describe, expect, it } from 'vitest'
import type { MatchState, MatchSummary } from '../../lib/types'
import { battingPositionMatrix, collectInnings, fixtureCalendar, statusCounts, topBatters, topBowlers, totals, wicketsByOver } from './dashboardStats'

const match = (id: string, status: string, scheduledStart: string | null = null): MatchSummary => ({ id, status, scheduledStart, homeShortName: 'NZ', awayShortName: 'IND', seriesLabel: null } as unknown as MatchSummary)
const bat = (id: string, name: string, runs: number, fours = 0, sixes = 0) => ({ playerId: id, name, runs, balls: runs + 2, fours, sixes })
const state = { ballsPerOver: 6, scorecard: [{
  inningsNumber: 1, battingTeam: { shortName: 'NZ' }, runs: 150, wickets: 3, overs: '20.0', extras: 8, runRate: 7.5,
  batting: [bat('a', 'Ann', 70, 6, 2), bat('b', 'Bob', 30, 2, 0), bat('c', 'Cy', 0)],
  bowling: [{ playerId: 'x', name: 'Xan', overs: '4.0', maidens: 0, runs: 30, wickets: 2 }],
  fallOfWickets: [{ overs: '3.2' }, { overs: '3.5' }, { overs: '19.1' }],
}] } as unknown as MatchState

describe('dashboard stats', () => {
  const rows = collectInnings([match('m1', 'Completed', '2026-05-01')], { m1: state })

  it('flattens scorecards into innings rows', () => {
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ team: 'NZ', runs: 150, fours: 8, sixes: 2, legalBalls: 120 })
  })
  it('totals runs, boundaries and the average run rate', () => {
    expect(totals(rows)).toMatchObject({ innings: 1, runs: 150, wickets: 3, fours: 8, sixes: 2, extras: 8, avgRunRate: 7.5 })
  })
  it('builds the batting position and wicket heat maps', () => {
    expect(battingPositionMatrix(rows)[0]!.cells.slice(0, 4)).toEqual([70, 30, 0, null])
    const w = wicketsByOver(rows)
    expect(w.size).toBe(2)
    expect(w.rows[0]!.cells[1]).toBe(2) // overs 3-4
    expect(w.rows[0]!.cells[9]).toBe(1) // over 20
  })
  it('ranks batters and bowlers', () => {
    expect(topBatters(rows)[0]).toMatchObject({ name: 'Ann', value: 70 })
    expect(topBowlers(rows)[0]).toMatchObject({ name: 'Xan', value: 2 })
  })
  it('counts matches by status', () => {
    expect(statusCounts([match('1', 'Live'), match('2', 'Scheduled'), match('3', 'Completed'), match('4', 'Abandoned')])).toEqual({ live: 1, upcoming: 1, completed: 1, other: 1 })
  })
  it('lays out the fixtures calendar Monday first, and marks days to come', () => {
    const cal = fixtureCalendar([match('1', 'Completed', new Date(2026, 4, 6, 10).toISOString())], new Date(2026, 4, 6), 4)
    expect(cal).toHaveLength(4)
    expect(cal[3]![2]).toMatchObject({ count: 1, future: false }) // Wed 6 May 2026
    expect(cal[3]![3]!.future).toBe(true)
    expect(cal.flat().filter((d) => d.date.getDay() === 1)).toHaveLength(4)
  })
})
