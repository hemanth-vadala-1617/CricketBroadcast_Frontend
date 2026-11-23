import { act, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { MatchState, OutBatter } from '../../lib/types'
import { referenceState } from './fixtures'
import { BroadcastOverlay } from './BroadcastOverlay'
import { OUT_CARD_DELAY_MS, OUT_CARD_MS } from './OutBatterCard'

const out = (over: Partial<OutBatter> = {}): OutBatter => ({
  id: 'b9:out', playerId: 'p9', name: 'Virat Kohli', shortName: 'V Kohli', photoUrl: null, runs: 45, balls: 32, fours: 4, sixes: 2,
  strikeRate: 140.62, dismissalText: 'c Smith b Starc', fallOfWicket: '85-3 (10.2)', bowlerName: 'Mitchell Starc', ...over,
})
const wicket = (d: OutBatter | null, ballId = 'b9'): MatchState => ({
  ...referenceState(), lastBall: { ballId, label: 'W', kind: 'Wicket', runs: 0 }, lastDismissal: d,
})

describe('out batter card', () => {
  it('shows a new dismissal after the OUT burst with the final figures, once, and never for one already there on load', () => {
    vi.useFakeTimers()
    try {
      const { rerender } = render(<BroadcastOverlay state={wicket(out({ id: 'old:out' }), 'old')} />)
      act(() => { vi.advanceTimersByTime(OUT_CARD_DELAY_MS + 100) })
      expect(screen.queryByTestId('out-batter-card')).toBeNull()               // already there on load: not replayed

      rerender(<BroadcastOverlay state={wicket(out())} />)
      expect(screen.queryByTestId('out-batter-card')).toBeNull()               // the OUT! burst first
      act(() => { vi.advanceTimersByTime(OUT_CARD_DELAY_MS + 50) })
      expect(screen.getByTestId('out-batter-card')).toHaveTextContent('Virat Kohli')
      expect(screen.getByTestId('out-dismissal')).toHaveTextContent('c Smith b Starc')
      expect(screen.getByTestId('out-runs')).toHaveTextContent('45')
      expect(screen.getByTestId('out-batter-card')).toHaveTextContent('140.62')
      expect(screen.getByTestId('out-batter-card')).toHaveTextContent('85-3 (10.2)')

      act(() => { vi.advanceTimersByTime(OUT_CARD_MS) })
      expect(screen.queryByTestId('out-batter-card')).toBeNull()
      rerender(<BroadcastOverlay state={{ ...wicket(out()), version: 99 }} />)   // same dismissal again (a resync): not replayed
      act(() => { vi.advanceTimersByTime(OUT_CARD_DELAY_MS + 50) })
      expect(screen.queryByTestId('out-batter-card')).toBeNull()
    } finally { vi.useRealTimers() }
  })

  it('takes the card off at once when the wicket is undone', () => {
    vi.useFakeTimers()
    try {
      const { rerender } = render(<BroadcastOverlay state={referenceState()} />)
      rerender(<BroadcastOverlay state={wicket(out())} />)
      act(() => { vi.advanceTimersByTime(OUT_CARD_DELAY_MS + 50) })
      expect(screen.getByTestId('out-batter-card')).toBeInTheDocument()
      rerender(<BroadcastOverlay state={{ ...referenceState(), lastDismissal: null }} />)
      expect(screen.queryByTestId('out-batter-card')).toBeNull()
    } finally { vi.useRealTimers() }
  })
})

describe('photo pop-up', () => {
  const withPhoto = (isVisible: boolean, payload: Record<string, unknown> | null): MatchState => {
    const s = referenceState()
    return { ...s, graphics: { ...s.graphics, Photo: { isVisible, payload } } }
  }
  it('shows the photo and caption only while it is on air', () => {
    const { rerender } = render(<BroadcastOverlay state={withPhoto(false, { url: '/uploads/a.jpg', caption: 'Fans' })} />)
    expect(screen.queryByTestId('photo-popup')).toBeNull()
    rerender(<BroadcastOverlay state={withPhoto(true, { url: '/uploads/a.jpg', caption: 'Fans light up the stands' })} />)
    expect(screen.getByTestId('photo-popup').querySelector('img')?.getAttribute('src')).toMatch(/\/uploads\/a\.jpg$/)
    expect(screen.getByTestId('photo-caption')).toHaveTextContent('Fans light up the stands')
  })
  it('needs a photo', () => {
    render(<BroadcastOverlay state={withPhoto(true, { caption: 'No picture' })} />)
    expect(screen.queryByTestId('photo-popup')).toBeNull()
  })
})
