import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { MatchState } from '../../lib/types'
import { referenceState } from './fixtures'
import { BroadcastOverlay } from './BroadcastOverlay'
import { earlierInnings } from './Scorebug'

const withGraphic = (s: MatchState, key: keyof MatchState['graphics'], isVisible: boolean, payload: Record<string, unknown> | null = null): MatchState =>
  ({ ...s, graphics: { ...s.graphics, [key]: { isVisible, payload } } })

describe('earlier innings on the team panels', () => {
  it('shows the bowling side its 1st innings (labelled) and nothing for a batting side that has not batted before', () => {
    render(<BroadcastOverlay state={referenceState()} />)
    expect(screen.getByTestId('their-earlier-label')).toHaveTextContent('1ST INNS')
    expect(screen.getByTestId('their-score')).toHaveTextContent('198/10 · 70.2')
    expect(screen.queryByTestId('our-earlier')).toBeNull()
  })

  it('shows both teams their earlier innings in the 3rd innings and later, numbered per team', () => {
    const s = referenceState()
    const third: MatchState = {
      ...s,
      innings: { ...s.innings!, inningsNumber: 3, battingTeam: s.homeTeam, bowlingTeam: s.awayTeam },
      previousInnings: [
        { inningsNumber: 1, teamShortName: 'AUS', runs: 368, wickets: 10, overs: '110.0', isDeclared: false, text: '' },
        { inningsNumber: 2, teamShortName: 'BAN', runs: 298, wickets: 9, overs: '95.4', isDeclared: true, text: '' },
      ],
    }
    render(<BroadcastOverlay state={third} />)
    expect(screen.getByTestId('our-earlier')).toHaveTextContent('1ST INNS 368/10')
    expect(screen.getByTestId('their-score')).toHaveTextContent('298/9d · 95.4')
    const fourth: MatchState = { ...third, previousInnings: [...third.previousInnings, { inningsNumber: 3, teamShortName: 'AUS', runs: 120, wickets: 4, overs: '30.0', isDeclared: true, text: '' }] }
    expect(earlierInnings(fourth, 'AUS')).toEqual({ label: '2ND INNS', score: '120/4d · 30.0', runs: '120/4d' })
  })
})

describe('LIVE row', () => {
  it('puts win probability to the left of LIVE, and keeps it out of the bottom bar', () => {
    render(<BroadcastOverlay state={referenceState()} />)
    const row = screen.getByTestId('live-row')
    const win = screen.getByTestId('win-probability')
    expect(row.firstElementChild).toBe(win)
    expect(win.nextElementSibling).toBe(screen.getByTestId('live-badge'))
    expect(win).toHaveTextContent('AUS')
    expect(win).toHaveTextContent('DRAW')
    expect(screen.getByTestId('stats-footer')).not.toHaveTextContent('MATCH PROGRESS')
  })

  it('sits behind the pop-up panels (no z-index, rendered before them)', () => {
    render(<BroadcastOverlay state={withGraphic(referenceState(), 'Photo', true, { url: '/uploads/crowd.jpg', caption: 'Crowd' })} />)
    const row = screen.getByTestId('live-row')
    expect(row.style.zIndex).toBe('')
    expect(screen.getByTestId('live-badge').style.zIndex).toBe('')
    const panel = screen.getByTestId('photo-popup')
    expect(row.compareDocumentPosition(panel) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })
})

describe('SUBSCRIBE + channel name watermark', () => {
  it('shows SUBSCRIBE and the theme watermark text', () => {
    const s = referenceState()
    render(<BroadcastOverlay state={{ ...s, theme: { ...s.theme, watermarkText: 'Pavilion One' } }} />)
    expect(screen.getByTestId('subscribe-tag')).toHaveTextContent('SUBSCRIBE')
    expect(screen.getByTestId('channel-name')).toHaveTextContent('Pavilion One')
  })
  it('shows PAVILION ONE when the theme names no channel', () => {
    render(<BroadcastOverlay state={referenceState()} />)
    expect(screen.getByTestId('channel-name')).toHaveTextContent('Pavilion One')
  })
})
