import { describe, expect, it } from 'vitest'
import type { MatchSummary } from '../../lib/types'
import { duplicateError, planDuplicates } from './duplicate'

const src = { id: 'm', title: 'A v B', tournamentId: 't', tournamentName: 'T', homeTeamId: 'a', awayTeamId: 'b', homeTeamName: 'A', awayTeamName: 'B', homeShortName: 'A', awayShortName: 'B', venueId: 'v', venueName: 'V', matchRulesId: 'r', overlayThemeId: 'th', matchFormat: 'T20', status: 'Completed', scheduledStart: null, tossWinnerTeamId: 'a', tossDecision: 'Bat', resultText: 'A won', squadSize: 22 } as MatchSummary

describe('duplicate plan', () => {
  it('copies the setup but not the result, spaced by the chosen days', () => {
    const plan = planDuplicates(src, { firstStart: '2030-01-10T10:00', count: 3, daysBetween: 2 })
    expect(plan).toHaveLength(3)
    expect(plan[0]).toMatchObject({ homeTeamId: 'a', awayTeamId: 'b', venueId: 'v', matchRulesId: 'r', overlayThemeId: 'th', matchFormat: 'T20', title: null })
    const day = (i: number) => new Date(plan[i].scheduledStart!).getTime()
    expect(day(1) - day(0)).toBeGreaterThan(47 * 3600e3)
    expect(day(2) - day(1)).toBeLessThan(49 * 3600e3)
  })
  it('allows no date and caps the number of copies', () => {
    expect(planDuplicates(src, { firstStart: '', count: 1, daysBetween: 1 })[0].scheduledStart).toBeNull()
    expect(planDuplicates(src, { firstStart: '', count: 99, daysBetween: 1 })).toHaveLength(10)
  })
  it('rejects silly numbers', () => {
    expect(duplicateError({ firstStart: '', count: 0, daysBetween: 1 })).toMatch(/1 to 10/)
    expect(duplicateError({ firstStart: '', count: 2, daysBetween: -1 })).toMatch(/Days/)
    expect(duplicateError({ firstStart: '', count: 2, daysBetween: 2 })).toBeNull()
  })
})
