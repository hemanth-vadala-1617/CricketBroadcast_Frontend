import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { MatchState } from '../../lib/types'
import { referenceState } from './fixtures'
import { BroadcastOverlay } from './BroadcastOverlay'

const withLogo = (watermarkUrl: string | null, logoUrl: string | null = null): MatchState => {
  const s = referenceState()
  return { ...s, theme: { ...s.theme, watermarkUrl, logoUrl } }
}

describe('channel logo badge', () => {
  it('shows the theme watermark as a round badge at the end of the LIVE row, LIVE just to its left', () => {
    render(<BroadcastOverlay state={withLogo('/uploads/pavilion-one.png')} />)
    const logo = screen.getByTestId('channel-logo')
    expect(logo.querySelector('img')?.getAttribute('src')).toMatch(/\/uploads\/pavilion-one\.png$/)
    expect(logo.style.borderRadius).toBe('50%')
    const row = screen.getByTestId('live-row')
    expect(row.style.right).toBe('40px')
    expect(row.lastElementChild).toBe(logo)
    expect(logo.previousElementSibling).toBe(screen.getByTestId('live-badge'))
  })

  it('falls back to the theme logo, and to the built-in Pavilion One logo when the theme has none', () => {
    const { rerender } = render(<BroadcastOverlay state={withLogo(null, '/uploads/theme-logo.png')} />)
    expect(screen.getByTestId('channel-logo').querySelector('img')?.getAttribute('src')).toMatch(/theme-logo\.png$/)
    rerender(<BroadcastOverlay state={{ ...withLogo(null, null), version: 99 }} />)
    expect(screen.getByTestId('channel-logo').querySelector('img')?.getAttribute('src')).toBe('/branding/pavilion-one-logo.png')
    expect(screen.getByTestId('live-row').lastElementChild).toBe(screen.getByTestId('channel-logo'))
  })
})
