import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { MatchState } from '../../lib/types'
import { referenceState } from './fixtures'
import { LiveBadge } from './LiveBadge'

const at = (status: MatchState['status']): MatchState => ({ ...referenceState(), status })

describe('LIVE badge', () => {
  it.each(['Live', 'InningsBreak', 'RainDelay', 'Paused'] as const)('shows while the match is on (%s)', (status) => {
    render(<LiveBadge state={at(status)} />)
    expect(screen.getByTestId('live-badge')).toHaveTextContent('LIVE')
  })
  it.each(['Scheduled', 'TossCompleted', 'Completed', 'Abandoned'] as const)('is not shown before or after the match (%s)', (status) => {
    render(<LiveBadge state={at(status)} />)
    expect(screen.queryByTestId('live-badge')).toBeNull()
  })
})
