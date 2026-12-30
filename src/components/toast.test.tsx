import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Toaster } from './ui'
import { MAX_TOASTS, TOAST_MS, toast, useToast } from '../store/useToast'

beforeEach(() => { vi.useFakeTimers(); useToast.setState({ items: [] }) })
afterEach(() => vi.useRealTimers())

describe('toasts', () => {
  it('shows the four kinds with a title and message', () => {
    render(<Toaster />)
    act(() => { toast.success('Saved'); toast.error('Broke'); toast.info('FYI'); toast.warning('Careful now') })
    expect(screen.getAllByRole('status')).toHaveLength(3)
    expect(screen.getByRole('alert')).toHaveTextContent('Broke')
    expect(screen.getByText('Careful now')).toBeInTheDocument()
    expect(screen.getByText('Careful')).toBeInTheDocument()
  })
  it('counts a repeated message instead of stacking it', () => {
    render(<Toaster />)
    act(() => { toast.error('Same'); toast.error('Same'); toast.error('Same') })
    expect(screen.getAllByRole('alert')).toHaveLength(1)
    expect(screen.getByLabelText('3 times')).toHaveTextContent('×3')
  })
  it('keeps at most four and drops the oldest', () => {
    render(<Toaster />)
    act(() => { for (let i = 0; i < 6; i++) toast.info(`m${i}`) })
    expect(useToast.getState().items).toHaveLength(MAX_TOASTS)
    expect(screen.queryByText('m0')).toBeNull(); expect(screen.getByText('m5')).toBeInTheDocument()
  })
  it('goes away after its time, and waits while the pointer is over it', () => {
    render(<Toaster />)
    act(() => { toast.success('Quick') })
    const card = screen.getByRole('status')
    act(() => { vi.advanceTimersByTime(TOAST_MS.success - 1000) })
    fireEvent.mouseEnter(card)
    act(() => { vi.advanceTimersByTime(20000) })
    expect(screen.getByText('Quick')).toBeInTheDocument()
    fireEvent.mouseLeave(card)
    act(() => { vi.advanceTimersByTime(1100) })
    expect(screen.queryByText('Quick')).toBeNull()
  })
  it('runs the action once and closes, and Esc or the cross closes too', () => {
    const undo = vi.fn()
    render(<Toaster />)
    act(() => { toast.success('Ball scored', 'Done', { label: 'Undo', onClick: undo }) })
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(undo).toHaveBeenCalledTimes(1)
    expect(screen.queryByText('Ball scored')).toBeNull()
    act(() => { toast.info('Esc me') })
    fireEvent.keyDown(screen.getByRole('status'), { key: 'Escape' })
    expect(screen.queryByText('Esc me')).toBeNull()
    act(() => { toast.info('Cross me') })
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }))
    expect(screen.queryByText('Cross me')).toBeNull()
  })
})
