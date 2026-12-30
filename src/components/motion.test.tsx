import { act, render, renderHook, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import ScoreStrip, { OVER_BANNER_MS } from './scorer/ScoreStrip'
import { useChange, Scorebug } from './overlay/Scorebug'
import { SkeletonCards, SkeletonList } from './ui'
import { limitedOversState } from './overlay/fixtures'
import type { MatchState } from '../lib/types'

afterEach(() => vi.useRealTimers())
const at = (s: MatchState, patch: Partial<NonNullable<MatchState['innings']>>): MatchState => ({ ...s, innings: { ...s.innings!, ...patch } })

describe('end-of-over banner on the scorer', () => {
  it('appears when an over completes, says how many runs it cost, and goes away by itself', () => {
    vi.useFakeTimers()
    const base = at(limitedOversState(), { overs: '5.5' })
    base.timeline = [{ overNumber: 6, bowlerName: 'X', runs: 14, wickets: 0, legalBalls: 6, isCompleted: true, balls: [] }]
    const { rerender } = render(<ScoreStrip state={base} />)
    expect(screen.queryByTestId('over-banner')).toBeNull()
    rerender(<ScoreStrip state={at(base, { overs: '6.0' })} />)
    expect(screen.getByTestId('over-banner')).toHaveTextContent('OVER 6 COMPLETE · 14 RUNS')
    act(() => { vi.advanceTimersByTime(OVER_BANNER_MS + 10) })
    expect(screen.queryByTestId('over-banner')).toBeNull()
  })
  it('stays quiet mid-over and when the page first loads on a finished over', () => {
    const base = at(limitedOversState(), { overs: '6.0' })
    const { rerender } = render(<ScoreStrip state={base} />)
    expect(screen.queryByTestId('over-banner')).toBeNull()
    rerender(<ScoreStrip state={at(base, { overs: '6.1' })} />)
    expect(screen.queryByTestId('over-banner')).toBeNull()
  })
})

describe('change detection for the on-air score', () => {
  it('counts changes, not the first draw, and reports how much a number rose', () => {
    const { result, rerender } = renderHook(({ v }) => useChange(v), { initialProps: { v: 40 } })
    expect(result.current).toEqual({ n: 0, rise: 0 })
    rerender({ v: 44 })
    expect(result.current).toEqual({ n: 1, rise: 4 })
    rerender({ v: 44 })
    expect(result.current.n).toBe(1)
  })
  it('the scorebug sweeps on a boundary only, and rolls the score on any change', () => {
    const s = limitedOversState()
    const { rerender } = render(<Scorebug state={s} />)
    expect(screen.queryByTestId('score-sweep')).toBeNull()
    rerender(<Scorebug state={at(s, { runs: s.innings!.runs + 1 })} />)
    expect(screen.queryByTestId('score-sweep')).toBeNull()
    expect(screen.getByTestId('score').className).toContain('ov-roll')
    rerender(<Scorebug state={at(s, { runs: s.innings!.runs + 5 })} />)
    expect(screen.getByTestId('score-sweep')).toBeInTheDocument()
  })
})

describe('skeleton placeholders', () => {
  it('say they are loading for screen readers and keep the layout of a list and of cards', () => {
    const { container, rerender } = render(<SkeletonList rows={3} label="Loading teams…" />)
    expect(screen.getByRole('status')).toHaveTextContent('Loading teams…')
    expect(container.querySelectorAll('.ui-skeleton').length).toBeGreaterThanOrEqual(9)
    rerender(<SkeletonCards count={4} />)
    expect(screen.getByRole('status')).toHaveTextContent('Loading…')
  })
})
