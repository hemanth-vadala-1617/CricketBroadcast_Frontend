import { describe, expect, it } from 'vitest'
import { render } from '@testing-library/react'
import { blursBackground } from './backdrop'
import { BroadcastOverlay } from './BroadcastOverlay'
import { referenceState, withGraphics } from './fixtures'
import type { GraphicKey, MatchState } from '../../lib/types'

const liveState = (): MatchState => referenceState()
const on = (s: MatchState, key: string): MatchState => {
  const w = withGraphics(s, { [key]: true })
  return { ...w, graphics: { ...w.graphics, [key as GraphicKey]: { isVisible: true, payload: {} } } }
}

describe('background blur behind centre cards', () => {
  it('stays sharp in normal play, with only the scorebug and bottom cards on air', () => {
    expect(blursBackground(liveState(), true)).toBe(false)
  })
  it('blurs for a card in the middle of the picture', () => {
    for (const key of ['WinWorm', 'HeadToHead', 'Partnership', 'WagonWheel', 'PitchMap', 'OverComparison', 'PitchReport', 'Subscriber', 'CareerMilestone', 'SuperChat', 'Alert', 'Poll', 'SocialHandles', 'Sponsors', 'Banner'])
      expect(blursBackground(on(liveState(), key), true), key).toBe(true)
  })
  it('does not blur for the pop-up photo, the player spotlight, the playing XI or the strips at the edges', () => {
    for (const key of ['Photo', 'PlayerIntro', 'TeamLineup', 'Disclaimer'])
      expect(blursBackground(on(liveState(), key), true), key).toBe(false)
  })
  it('blurs while a milestone, a batter coming in or out, a new bowler or the six meter is on air, and not for a stale flag outside play', () => {
    for (const k of ['newBatter', 'newBowler', 'outBatter', 'milestone', 'sixMeter'] as const) {
      expect(blursBackground(liveState(), true, { [k]: true }), k).toBe(true)
      expect(blursBackground(liveState(), false, { [k]: true }), k).toBe(false)
    }
    expect(blursBackground(liveState(), true, {})).toBe(false)
  })
  it('does not blur for a card that is not drawn yet (no review started, no substitution made)', () => {
    expect(blursBackground(on(liveState(), 'Review'), true)).toBe(false)
    expect(blursBackground(on(liveState(), 'ImpactPlayer'), true)).toBe(false)
  })
  it('blurs the overlay background layer, and only that layer, while a centre card is on air', () => {
    const { getByTestId, rerender } = render(<BroadcastOverlay state={liveState()} showBackground />)
    expect(getByTestId('overlay-bg').getAttribute('data-blurred')).toBe('false')
    expect(getByTestId('overlay-bg').style.filter).toBe('none')
    rerender(<BroadcastOverlay state={on(liveState(), 'WinWorm')} showBackground />)
    expect(getByTestId('overlay-bg').getAttribute('data-blurred')).toBe('true')
    expect(getByTestId('overlay-bg').style.filter).toContain('blur(')
    expect(getByTestId('overlay-canvas').style.filter).toBe('')       // the scorebug and cards on the canvas are not blurred
  })
  it('blurs the scoreboard behind a pop-up as well, on a transparent page (OBS) too, and not behind a photo', () => {
    const { getByTestId, rerender } = render(<BroadcastOverlay state={liveState()} />)
    expect(getByTestId('overlay-base').getAttribute('data-blurred')).toBe('false')
    rerender(<BroadcastOverlay state={on(liveState(), 'HeadToHead')} />)
    expect(getByTestId('overlay-base').getAttribute('data-blurred')).toBe('true')
    expect(getByTestId('overlay-base').style.filter).toContain('blur(')
    rerender(<BroadcastOverlay state={on(liveState(), 'Photo')} />)
    expect(getByTestId('overlay-base').getAttribute('data-blurred')).toBe('false')
  })
  it('a banner or the sponsor strip blurs the picture but leaves the scoreboard sharp', () => {
    const { getByTestId, rerender } = render(<BroadcastOverlay state={on(liveState(), 'Banner')} showBackground />)
    expect(getByTestId('overlay-bg').getAttribute('data-blurred')).toBe('true')
    expect(getByTestId('overlay-base').getAttribute('data-blurred')).toBe('false')
    rerender(<BroadcastOverlay state={on(liveState(), 'Sponsors')} showBackground />)
    expect(getByTestId('overlay-bg').getAttribute('data-blurred')).toBe('true')
    expect(getByTestId('overlay-base').getAttribute('data-blurred')).toBe('false')
  })
  it('has no background layer at all on a transparent page (OBS)', () => {
    const { queryByTestId } = render(<BroadcastOverlay state={on(liveState(), 'WinWorm')} />)
    expect(queryByTestId('overlay-bg')).toBeNull()
  })
})
