import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { MatchState } from '../../lib/types'
import { referenceState } from './fixtures'
import { BroadcastOverlay } from './BroadcastOverlay'

const sessions = [
  { session: 1, runs: 80, wickets: 0, legalBalls: 162, overs: '27.0', runRate: 2.96, isCurrent: false, started: true },
  { session: 2, runs: 41, wickets: 2, legalBalls: 60, overs: '10.0', runRate: 4.1, isCurrent: true, started: true },
  { session: 3, runs: 0, wickets: 0, legalBalls: 0, overs: '0.0', runRate: 0, isCurrent: false, started: false },
]
const withSummary = (on: boolean, over: Partial<MatchState> = {}): MatchState => {
  const s = referenceState(over)
  return { ...s, testClock: { day: 3, session: 2, oversLeftToday: '50.0', oversLostToday: 0, sessions }, graphics: { ...s.graphics, SessionSummary: { isVisible: on, payload: null } } }
}

describe('session summary', () => {
  it('shows today\'s sessions when the producer switches it on', () => {
    render(<BroadcastOverlay state={withSummary(true)} />)
    expect(screen.getByTestId('session-summary')).toHaveTextContent('DAY 3 · SESSION SUMMARY')
    expect(screen.getByTestId('session-1-score')).toHaveTextContent('80/0')
    expect(screen.getByTestId('session-1')).toHaveTextContent('27.0 OV · RR 2.96')
    expect(screen.getByTestId('session-2')).toHaveTextContent('SESSION 2 · LIVE')
    expect(screen.getByTestId('session-3')).toHaveTextContent('SESSION 3')
    expect(screen.queryByTestId('session-3-score')).toBeNull()
  })
  it('is off by default, and only says LIVE while play is on', () => {
    const { rerender } = render(<BroadcastOverlay state={withSummary(false)} />)
    expect(screen.queryByTestId('session-summary')).toBeNull()
    rerender(<BroadcastOverlay state={{ ...withSummary(true, { status: 'Paused' }), version: 77 }} />)
    expect(screen.getByTestId('session-2')).not.toHaveTextContent('LIVE')
  })
})
