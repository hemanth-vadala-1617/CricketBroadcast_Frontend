import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { lineupState, referenceState, withGraphics } from './overlay/fixtures'
import { CareerMilestoneCard } from './overlay/CareerMilestoneCard'
import { nextMilestone } from './overlay/careerMilestone'
import { CareerMilestoneControl } from './CareerMilestoneControl'
import type { MatchState } from '../lib/types'

const put = vi.fn()
vi.mock('../lib/api', () => ({ api: { put: (...a: unknown[]) => put(...a) }, errorMessage: (e: unknown) => String(e) }))

const onAir = (payload: Record<string, unknown>): MatchState => {
  const s = withGraphics(referenceState(), { CareerMilestone: true })
  return { ...s, graphics: { ...s.graphics, CareerMilestone: { isVisible: true, payload } } }
}

describe('next milestone', () => {
  it.each([['Centuries', 49, 50], ['Sixes', 99, 100], ['Wickets', 99, 100], ['Half centuries', 149, 150], ['Sixes', 3, 5], ['Runs', 7950, 8000], ['Runs', 850, 900], ['Centuries', 50, 60]])('%s %i -> %i', (stat, cur, next) => {
    expect(nextMilestone(stat, cur)).toBe(next)
  })
})

describe('career milestone card', () => {
  it('shows the count so far and how many are pending', () => {
    render(<CareerMilestoneCard state={onAir({ name: 'Virat Kohli', photoUrl: null, stat: 'Centuries', current: 49, target: 50 })} />)
    const card = screen.getByTestId('career-milestone')
    expect(card).toHaveTextContent('MILESTONE WATCH')
    expect(card).toHaveTextContent('Virat Kohli')
    expect(screen.getByTestId('career-current')).toHaveTextContent('49')
    expect(screen.getByTestId('career-remaining')).toHaveTextContent('1')
    expect(card).toHaveTextContent('to reach 50')
    expect(card).toHaveAttribute('data-reached', 'false')
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '49')
  })
  it('says reached when the count has got there', () => {
    render(<CareerMilestoneCard state={onAir({ name: 'Rohit Sharma', stat: 'Sixes', current: 100, target: 100 })} />)
    expect(screen.getByTestId('career-milestone')).toHaveTextContent('MILESTONE REACHED')
    expect(screen.getByTestId('career-milestone')).toHaveAttribute('data-reached', 'true')
  })
  it('draws nothing when the figures are missing', () => {
    const { container } = render(<CareerMilestoneCard state={onAir({ name: 'X', stat: 'Sixes' })} />)
    expect(container).toBeEmptyDOMElement()
  })
})

describe('career milestone control', () => {
  beforeEach(() => { put.mockReset(); put.mockImplementation(async () => referenceState()) })

  it('suggests the next milestone, then puts the picked player on air', async () => {
    const apply = vi.fn()
    const state = lineupState()
    render(<CareerMilestoneControl state={state} apply={apply} />)
    const user = userEvent.setup()
    expect(screen.getByRole('button', { name: /^show$/i })).toBeDisabled()
    const first = state.lineups.home.players[0]
    await user.selectOptions(screen.getByLabelText('Player'), first.playerId)
    await user.click(screen.getByRole('button', { name: 'Sixes' }))
    await user.type(screen.getByLabelText('Career count so far'), '99')
    expect(screen.getByLabelText('Milestone to reach')).toHaveValue('100')
    expect(screen.getByTestId('career-summary')).toHaveTextContent('1 to go to reach 100 career sixes')
    await user.click(screen.getByRole('button', { name: /^show$/i }))
    await waitFor(() => expect(put).toHaveBeenCalled())
    expect(put.mock.calls[0][0]).toBe(`/api/graphics/match/${state.matchId}/CareerMilestone`)
    expect(put.mock.calls[0][1]).toEqual({ isVisible: true, payload: { name: first.displayName, photoUrl: first.photoUrl, stat: 'Sixes', current: 99, target: 100 } })
    expect(apply).toHaveBeenCalled()
  })

  it('takes a typed name, a typed milestone and a custom stat', async () => {
    render(<CareerMilestoneControl state={referenceState()} apply={vi.fn()} />)
    const user = userEvent.setup()
    await user.type(screen.getByLabelText('Player name'), 'MS Dhoni')
    await user.click(screen.getByRole('button', { name: 'Other…' }))
    await user.type(screen.getByLabelText('What is counted'), 'Stumpings')
    await user.type(screen.getByLabelText('Career count so far'), '195')
    await user.clear(screen.getByLabelText('Milestone to reach'))
    await user.type(screen.getByLabelText('Milestone to reach'), '200')
    await user.click(screen.getByRole('button', { name: /^show$/i }))
    await waitFor(() => expect(put).toHaveBeenCalled())
    expect(put.mock.calls[0][1].payload).toEqual({ name: 'MS Dhoni', photoUrl: null, stat: 'Stumpings', current: 195, target: 200 })
  })
})
