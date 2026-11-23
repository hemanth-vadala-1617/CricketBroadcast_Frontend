import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import type { MatchState } from '../../lib/types'
import { referenceState } from './fixtures'
import { BroadcastOverlay } from './BroadcastOverlay'
import { tossWinner } from './TossCard'
import PreInnings from '../scorer/PreInnings'

const preMatch = (status: MatchState['status'], tossText: string | null, canRecordToss = false): MatchState => {
  const s = referenceState()
  return { ...s, status, tossText, innings: null, actions: { ...s.actions, canRecordToss, canStartMatch: status === 'TossCompleted' } }
}

describe('coin toss on the overlay', () => {
  it('plays the coin toss with the result after the toss, instead of the "starts soon" card', () => {
    render(<BroadcastOverlay state={preMatch('TossCompleted', 'Australia won the toss and chose to bowl')} />)
    expect(screen.getByTestId('toss-coin')).toBeInTheDocument()
    expect(screen.getByTestId('toss-result')).toHaveTextContent('Australia won the toss and chose to bowl')
    expect(screen.queryByTestId('info-card')).toBeNull()
  })
  it('shows "match starts soon" before the toss, and nothing of the toss once the match is live', () => {
    const { rerender } = render(<BroadcastOverlay state={preMatch('Scheduled', null)} />)
    expect(screen.getByTestId('info-card')).toHaveTextContent('Match starts soon')
    expect(screen.queryByTestId('toss-card')).toBeNull()
    rerender(<BroadcastOverlay state={{ ...referenceState(), version: 50 }} />)
    expect(screen.queryByTestId('toss-card')).toBeNull()
  })
  it('reads the winner from the toss text', () => {
    expect(tossWinner(preMatch('TossCompleted', 'Bangladesh won the toss and chose to bat'))?.shortName).toBe('BAN')
    expect(tossWinner(preMatch('TossCompleted', null))).toBeNull()
  })
})

describe('toss in the scorer console', () => {
  const renderPre = (state: MatchState, onRecordToss = vi.fn()) => {
    render(<MemoryRouter><PreInnings state={state} busy={false} matchId="m1" onRecordToss={onRecordToss} onStartMatch={vi.fn()} onStart={vi.fn()} onComplete={vi.fn()} /></MemoryRouter>)
    return onRecordToss
  }
  it('records who won and what they chose', () => {
    const onRecordToss = renderPre(preMatch('Scheduled', null, true))
    const record = screen.getByRole('button', { name: 'Record toss' })
    expect(record).toBeDisabled()
    fireEvent.click(screen.getByRole('radio', { name: /Bangladesh/ }))
    fireEvent.click(screen.getByRole('radio', { name: 'Bowl' }))
    expect(screen.getByText('Bangladesh won the toss and chose to bowl.')).toBeInTheDocument()
    fireEvent.click(record)
    expect(onRecordToss).toHaveBeenCalledWith('ban', 'Bowl')
  })
  it('asks for the playing XIs first when they are not set', () => {
    renderPre(preMatch('Scheduled', null, false))
    expect(screen.queryByTestId('toss-form')).toBeNull()
    expect(screen.getByRole('link', { name: 'Set playing XIs' })).toHaveAttribute('href', '/admin/matches/m1/setup')
  })
  it('after the toss offers Start match', () => {
    renderPre(preMatch('TossCompleted', 'Australia won the toss and chose to bowl'))
    expect(screen.getByRole('button', { name: 'Start match' })).toBeEnabled()
  })
})
