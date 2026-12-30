import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { limitedOversState } from '../overlay/fixtures'
import type { MatchState } from '../../lib/types'
import { SUGGEST_MS, SuggestBar } from './SuggestBar'
import { suggestionFor } from './suggest'

vi.mock('../../lib/api', () => ({ api: { put: vi.fn(async (_u: string, b: unknown) => ({ ok: b })) }, errorMessage: (e: unknown) => String(e) }))
import { api } from '../../lib/api'

const base = limitedOversState()
const at = (patch: Record<string, unknown>, top: Partial<MatchState> = {}): MatchState => ({ ...base, ...top, innings: { ...base.innings!, ...patch } }) as MatchState

beforeEach(() => localStorage.clear())
afterEach(() => { vi.useRealTimers(); vi.clearAllMocks() })

describe('suggestionFor', () => {
  it('suggests after a wicket, a fifty and the end of an over, in that order of importance', () => {
    expect(suggestionFor(base, at({ wickets: base.innings!.wickets + 1 }))?.event).toBe('WICKET')
    const ms = { id: 'm9', kind: 'Runs' as const, value: 50, playerId: 'p1', name: 'A Carey', photoUrl: null, detail: '' }
    const fifty = suggestionFor(base, at({}, { milestones: [ms] }))
    expect(fifty?.event).toBe('FIFTY')
    expect(fifty?.options[0]).toMatchObject({ key: 'PlayerIntro', payload: { playerId: 'p1' } })
    expect(suggestionFor(base, at({ legalBalls: base.innings!.legalBalls + 1, overs: '7.0' }))?.event).toBe('END OF OVER')
    expect(suggestionFor(base, at({ wickets: base.innings!.wickets + 1, legalBalls: base.innings!.legalBalls + 1, overs: '7.0' }))?.event).toBe('WICKET')
  })
  it('stays quiet for an ordinary ball, the first state, another innings or a milestone already seen', () => {
    expect(suggestionFor(base, at({ runs: base.innings!.runs + 1, legalBalls: base.innings!.legalBalls + 1, overs: '6.4' }))).toBeNull()
    expect(suggestionFor(null, base)).toBeNull()
    expect(suggestionFor(base, at({ inningsId: 'other', wickets: 9 }))).toBeNull()
    const ms = { id: 'm9', kind: 'Runs' as const, value: 50, playerId: 'p1', name: 'A', photoUrl: null, detail: '' }
    expect(suggestionFor(at({}, { milestones: [ms] }), at({}, { milestones: [ms] }))).toBeNull()
  })
})

describe('suggest bar', () => {
  it('shows a hint after a wicket, puts the chosen graphic on air in one tap, and goes away', async () => {
    const apply = vi.fn()
    const { rerender } = render(<SuggestBar state={base} apply={apply} />)
    expect(screen.queryByTestId('suggest-bar')).toBeNull()
    rerender(<SuggestBar state={at({ wickets: base.innings!.wickets + 1 })} apply={apply} />)
    expect(screen.getByTestId('suggest-bar')).toHaveTextContent('WICKET')
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Partnership' })) })
    expect(api.put).toHaveBeenCalledWith(`/api/graphics/match/${base.matchId}/Partnership`, { isVisible: true, payload: undefined })
    expect(screen.queryByTestId('suggest-bar')).toBeNull()
  })
  it('disappears by itself, can be dismissed, and can be turned off', () => {
    vi.useFakeTimers()
    const { rerender } = render(<SuggestBar state={base} apply={() => {}} />)
    rerender(<SuggestBar state={at({ wickets: base.innings!.wickets + 1 })} apply={() => {}} />)
    act(() => { vi.advanceTimersByTime(SUGGEST_MS + 100) })
    expect(screen.queryByTestId('suggest-bar')).toBeNull()
    fireEvent.click(screen.getByLabelText(/Graphic hints/))
    rerender(<SuggestBar state={at({ wickets: base.innings!.wickets + 2 })} apply={() => {}} />)
    expect(screen.queryByTestId('suggest-bar')).toBeNull()
    expect(localStorage.getItem('cs.suggest.v1')).toBe('off')
  })
})
