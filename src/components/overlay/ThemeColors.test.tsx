import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { BroadcastOverlay } from './BroadcastOverlay'
import { lineupState, referenceState } from './fixtures'
import type { MatchState } from '../../lib/types'

// referenceState: BAN bats (#15803d green), AUS bowls (#facc15 gold), theme primary #0f6b4f
const BAN_GREEN = 'rgb(21, 128, 61)'
const AUS_GOLD = 'rgb(250, 204, 21)'

const withTheme = (s: MatchState, theme: Partial<MatchState['theme']>): MatchState => ({ ...s, theme: { ...s.theme, ...theme } })
// Twin Shields: the batting panel (left) wears the theme primary, the bowling panel (right) the theme secondary,
// unless the theme asks for team colours. The panel's own colour is the middle stop of its gradient ("<colour> 62%").
const panel = (side: 'bat' | 'bowl') => screen.getByTestId(`${side}-panel`).getAttribute('style') ?? ''
const wears = (rgb: string) => `${rgb} 62%`

describe('score panel colours follow the theme', () => {
  it('uses the theme primary for the batting panel and the secondary for the bowling panel by default, ignoring the team colours', () => {
    render(<BroadcastOverlay state={withTheme(referenceState(), { primaryColor: '#0f6b6b', secondaryColor: '#7a1fa2' })} />)
    expect(panel('bat')).toContain(wears('rgb(15, 107, 107)'))
    expect(panel('bowl')).toContain(wears('rgb(122, 31, 162)'))
    expect(panel('bat')).not.toContain(wears(BAN_GREEN))
    expect(panel('bowl')).not.toContain(wears(AUS_GOLD))
  })

  it('changing the theme colours changes the panels (the reported bug)', () => {
    const { rerender } = render(<BroadcastOverlay state={withTheme(referenceState(), { primaryColor: '#0f6b4f' })} />)
    expect(panel('bat')).toContain(wears('rgb(15, 107, 79)'))
    rerender(<BroadcastOverlay state={{ ...withTheme(referenceState(), { primaryColor: '#112233', secondaryColor: '#445566' }), version: 11 }} />)
    expect(panel('bat')).toContain(wears('rgb(17, 34, 51)'))
    expect(panel('bowl')).toContain(wears('rgb(68, 85, 102)'))
    expect(panel('bat')).not.toContain(wears('rgb(15, 107, 79)'))
  })

  it('wears each team\'s own colour only when the theme asks for it', () => {
    render(<BroadcastOverlay state={withTheme(referenceState(), { useTeamColors: true })} />)
    expect(panel('bat')).toContain(wears(BAN_GREEN))
    expect(panel('bowl')).toContain(wears(AUS_GOLD))
  })

  it('falls back to the theme colour for a team that has none', () => {
    const s = withTheme(referenceState(), { useTeamColors: true, primaryColor: '#0f6b4f' })
    const noColour: MatchState = { ...s, innings: { ...s.innings!, battingTeam: { ...s.innings!.battingTeam, primaryColor: null } } }
    render(<BroadcastOverlay state={noColour} />)
    expect(panel('bat')).toContain(wears('rgb(15, 107, 79)'))
    expect(panel('bowl')).toContain(wears(AUS_GOLD))                 // the bowling team still has a colour
  })

  it('the player-intro cards follow the same rule', () => {
    const on = lineupState()                                          // fixture: useTeamColors true, India blue
    const { unmount } = render(<BroadcastOverlay state={on} />)
    expect(screen.getAllByTestId('lineup-card')[0]!.innerHTML).toContain('rgb(29, 78, 216)')
    unmount()
    render(<BroadcastOverlay state={withTheme(on, { useTeamColors: false, primaryColor: '#0f6b4f' })} />)
    expect(screen.getAllByTestId('lineup-card')[0]!.innerHTML).not.toContain('rgb(29, 78, 216)')
    expect(screen.getAllByTestId('lineup-card')[0]!.innerHTML).toContain('rgb(15, 107, 79)')
  })
})
