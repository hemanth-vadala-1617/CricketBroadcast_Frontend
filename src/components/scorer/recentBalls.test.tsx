import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { limitedOversState } from '../overlay/fixtures'
import type { MatchState } from '../../lib/types'
import { RecentBalls } from './RecentBalls'

const balls = [1, 2, 3].map((n) => ({ ballId: `b${n}`, label: String(n), kind: 'Runs' as const, batter: 'A Carey', bowler: 'M Starc', over: `0.${n}` }))
const state = { ...limitedOversState(), recentBalls: balls } as MatchState

describe('last 5 balls', () => {
  it('lists newest first and fixes the ball that was picked', () => {
    const onFix = vi.fn()
    render(<RecentBalls state={state} busy={false} onFix={onFix} onUndo={() => {}} />)
    const buttons = screen.getAllByRole('button', { name: /Fix ball/ })
    expect(buttons.map((b) => b.getAttribute('aria-label'))).toEqual(['Fix ball 0.3', 'Fix ball 0.2', 'Fix ball 0.1'])
    fireEvent.click(buttons[1])
    expect(onFix).toHaveBeenCalledWith('b2')
  })
  it('undoes the last ball, disables while busy, and hides when there are none', () => {
    const onUndo = vi.fn()
    const { rerender, container } = render(<RecentBalls state={state} busy={false} onFix={() => {}} onUndo={onUndo} />)
    fireEvent.click(screen.getByRole('button', { name: 'Undo last ball' }))
    expect(onUndo).toHaveBeenCalled()
    rerender(<RecentBalls state={state} busy onFix={() => {}} onUndo={onUndo} />)
    expect(screen.getAllByRole('button', { name: /Fix ball/ })[0]).toBeDisabled()
    rerender(<RecentBalls state={{ ...state, recentBalls: [] }} busy={false} onFix={() => {}} onUndo={onUndo} />)
    expect(container).toBeEmptyDOMElement()
  })
})
