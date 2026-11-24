import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import TooltipHost from './TooltipHost'

describe('TooltipHost', () => {
  beforeEach(() => { vi.useFakeTimers() })
  afterEach(() => { vi.useRealTimers() })

  it('shows data-tip after a pause, links it to the control, and hides on Escape', () => {
    render(<><TooltipHost /><span data-tip="Explains it">Hover me</span></>)
    const el = screen.getByText('Hover me')
    fireEvent.mouseOver(el)
    expect(screen.queryByRole('tooltip')).toBeNull()
    act(() => { vi.advanceTimersByTime(400) })
    const tip = screen.getByRole('tooltip')
    expect(tip).toHaveTextContent('Explains it')
    expect(el).toHaveAttribute('aria-describedby', tip.id)
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('tooltip')).toBeNull()
    expect(el).not.toHaveAttribute('aria-describedby')
  })

  it('takes over a title and puts it back afterwards', () => {
    render(<><TooltipHost /><span title="Native">x</span></>)
    const el = screen.getByText('x')
    fireEvent.mouseOver(el)
    expect(el).not.toHaveAttribute('title')
    act(() => { vi.advanceTimersByTime(400) })
    expect(screen.getByRole('tooltip')).toHaveTextContent('Native')
    fireEvent.mouseOut(el)
    act(() => { vi.advanceTimersByTime(200) })
    expect(el).toHaveAttribute('title', 'Native')
  })

  it('uses the aria-label of an icon-only button', () => {
    render(<><TooltipHost /><button aria-label="Delete team"><svg /></button></>)
    fireEvent.mouseOver(screen.getByRole('button'))
    act(() => { vi.advanceTimersByTime(400) })
    expect(screen.getByRole('tooltip')).toHaveTextContent('Delete team')
  })

  it('does not tooltip a button that already has visible text', () => {
    render(<><TooltipHost /><button aria-label="Save changes">Save</button></>)
    fireEvent.mouseOver(screen.getByRole('button'))
    act(() => { vi.advanceTimersByTime(400) })
    expect(screen.queryByRole('tooltip')).toBeNull()
  })
})
