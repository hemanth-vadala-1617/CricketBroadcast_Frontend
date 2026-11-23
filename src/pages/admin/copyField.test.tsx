import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { CopyField } from './MatchHub'

describe('overlay / public page address', () => {
  it('is shown as dots, can be revealed, and Copy copies the real address', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    render(<CopyField value="http://localhost:5173/overlay/m1" label="Overlay address" />)

    const box = screen.getByLabelText('Overlay address')
    expect(box).toHaveAttribute('type', 'password')                    // dots on a shared screen / stream

    await userEvent.click(screen.getByRole('button', { name: 'Copy' }))
    expect(writeText).toHaveBeenCalledWith('http://localhost:5173/overlay/m1')

    await userEvent.click(screen.getByRole('button', { name: 'Show overlay address' }))
    expect(box).toHaveAttribute('type', 'text')
    expect(box).toHaveValue('http://localhost:5173/overlay/m1')
    await userEvent.click(screen.getByRole('button', { name: 'Hide overlay address' }))
    expect(box).toHaveAttribute('type', 'password')
  })
})
