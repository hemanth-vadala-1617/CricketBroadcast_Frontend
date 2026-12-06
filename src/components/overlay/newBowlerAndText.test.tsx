import { act, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { Bowler, MatchState } from '../../lib/types'
import { NewBowlerCard, useNewBowler } from './NewBowlerCard'
import { detectNewBowler } from './newBowler'
import { DisclaimerBar, PitchCard, SubscriberCard } from './TextGraphics'
import { BroadcastOverlay } from './BroadcastOverlay'
import { referenceState, withGraphics } from './fixtures'

const bowler = (id: string, over: Partial<Bowler> = {}): Bowler => ({ playerId: id, name: `Bo Wler${id}`, shortName: id, photoUrl: null, overs: '0.0', maidens: 0, runs: 0, wickets: 0, economy: 0, ...over })
const stateWith = (b: Bowler | null, inningsId = 'i1'): MatchState => { const base = referenceState(); return { ...base, innings: { ...base.innings!, inningsId, bowler: b } } }

describe('detectNewBowler', () => {
  it('stays quiet on the first look (a page reload) and while the same bowler carries on', () => {
    const first = detectNewBowler(null, stateWith(bowler('a')))
    expect(first.arrival).toBeNull()
    expect(detectNewBowler(first.watch, stateWith(bowler('a', { overs: '1.2' }))).arrival).toBeNull()
  })
  it('announces a different bowler once, also after a gap while the scorer picks him', () => {
    const w = detectNewBowler(null, stateWith(bowler('a'))).watch
    const gap = detectNewBowler(w, stateWith(null))
    expect(gap.arrival).toBeNull()
    const next = detectNewBowler(gap.watch, stateWith(bowler('b')))
    expect(next.arrival?.playerId).toBe('b')
    expect(detectNewBowler(next.watch, stateWith(bowler('b', { overs: '0.1' }))).arrival).toBeNull()
  })
  it('does not announce the same bowler coming back after a gap', () => {
    const w = detectNewBowler(null, stateWith(bowler('a'))).watch
    const gap = detectNewBowler(w, stateWith(null))
    expect(detectNewBowler(gap.watch, stateWith(bowler('a'))).arrival).toBeNull()
  })
  it('starts again for a new innings without announcing the opener', () => {
    const w = detectNewBowler(null, stateWith(bowler('a'))).watch
    expect(detectNewBowler(w, stateWith(bowler('z'), 'i2')).arrival).toBeNull()
  })
})

describe('NewBowlerCard', () => {
  it('shows the name and his figures so far, and no figures before his first ball', () => {
    const s = referenceState()
    const { rerender } = render(<NewBowlerCard bowler={bowler('a', { name: 'Mitchell Starc', overs: '2.0', maidens: 1, runs: 9, wickets: 2, economy: 4.5 })} state={s} />)
    expect(screen.getByText('NEW BOWLER')).toBeInTheDocument()
    expect(screen.getByText('Starc')).toBeInTheDocument()
    expect(screen.getByText('4.50')).toBeInTheDocument()
    rerender(<NewBowlerCard bowler={bowler('b', { name: 'Pat Cummins' })} state={s} />)
    expect(screen.queryByText('ECONOMY')).toBeNull()
  })
})

function Probe({ state }: { state: MatchState }) { const b = useNewBowler(state, true); return <div>{b ? `NEW:${b.playerId}` : 'none'}</div> }
describe('useNewBowler', () => {
  it('shows the new bowler for a few seconds and then takes the card away', () => {
    vi.useFakeTimers()
    const { rerender } = render(<Probe state={stateWith(bowler('a'))} />)
    expect(screen.getByText('none')).toBeInTheDocument()
    rerender(<Probe state={stateWith(bowler('b'))} />)
    act(() => { vi.advanceTimersByTime(50) })
    expect(screen.getByText('NEW:b')).toBeInTheDocument()
    act(() => { vi.advanceTimersByTime(6100) })
    expect(screen.getByText('none')).toBeInTheDocument()
    vi.useRealTimers()
  })
})

const withText = (key: 'Disclaimer' | 'PitchReport' | 'Subscriber', text: string): MatchState => {
  const s = withGraphics(referenceState(), { [key]: true })
  return { ...s, graphics: { ...s.graphics, [key]: { isVisible: true, payload: { text } } } }
}
describe('typed-text graphics', () => {
  it('draw the words the producer typed', () => {
    render(<><DisclaimerBar state={withText('Disclaimer', 'For fun only')} /><PitchCard state={withText('PitchReport', 'Dry and dusty')} /><SubscriberCard state={withText('Subscriber', 'Ravi Kumar')} /></>)
    expect(screen.getByTestId('disclaimer')).toHaveTextContent('For fun only')
    expect(screen.getByTestId('pitch-card')).toHaveTextContent('Dry and dusty')
    expect(screen.getByTestId('subscriber-card')).toHaveTextContent(/THANK YOU\s*FOR SUBSCRIBING/)
    expect(screen.getByTestId('subscriber-card')).toHaveTextContent('Ravi Kumar')
  })
  it('draw nothing without words', () => {
    const { container } = render(<DisclaimerBar state={referenceState()} />)
    expect(container).toBeEmptyDOMElement()
  })
  it('appear in the overlay only while switched on', () => {
    const { rerender } = render(<BroadcastOverlay state={referenceState()} />)
    expect(screen.queryByTestId('pitch-card')).toBeNull()
    rerender(<BroadcastOverlay state={withText('PitchReport', 'Green top')} />)
    expect(screen.getByTestId('pitch-card')).toHaveTextContent('Green top')
  })
})
