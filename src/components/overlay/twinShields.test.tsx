import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { MatchState } from '../../lib/types'
import { referenceState } from './fixtures'
import { BroadcastOverlay } from './BroadcastOverlay'
import { footerTiles, lastWicket } from './twinShields'

/** The reference state with a scorecard for the current innings: one batter out (with a photo in the XI), one still in. */
function withWicket(): MatchState {
  const s = referenceState()
  const inn = s.innings!
  return {
    ...s,
    innings: { ...inn, lastFiveOvers: { overs: 5, runs: 25, wickets: 1 }, extras: 26 },
    lineups: {
      home: { team: s.homeTeam, players: [{ playerId: 'yj', firstName: 'Yashasvi', lastName: 'Jaiswal', displayName: 'Y Jaiswal', photoUrl: '/uploads/yj.png', isCaptain: false, isWicketKeeper: false, battingOrder: 1 }] },
      away: { team: s.awayTeam, players: [] },
    },
    scorecard: [{
      inningsNumber: inn.inningsNumber, battingTeam: inn.battingTeam, runs: inn.runs, wickets: inn.wickets, overs: inn.overs, extras: 26, runRate: 3, extrasText: '', isCompleted: false,
      batting: [
        { playerId: 'yj', name: 'Y Jaiswal', isCaptain: false, isWicketKeeper: false, runs: 85, balls: 140, fours: 9, sixes: 2, strikeRate: 60.7, status: 'out', dismissalText: 'c Blundell b Henry' },
        { playerId: 'sg', name: 'S Gill', isCaptain: false, isWicketKeeper: false, runs: 60, balls: 80, fours: 6, sixes: 1, strikeRate: 75, status: 'batting', dismissalText: '' },
      ],
      bowling: [], fallOfWickets: [{ wicketNumber: 1, score: 140, overs: '45.2', batterName: 'Y Jaiswal' }], yetToBat: ['D Jurel', 'R Jadeja'],
    }],
  }
}

describe('Twin Shields helpers', () => {
  it('finds the last batter out with his figures, dismissal, fall of wicket and photo', () => {
    expect(lastWicket(withWicket())).toEqual({
      playerId: 'yj', name: 'Y Jaiswal', runs: 85, balls: 140, dismissal: 'c Blundell b Henry', photoUrl: '/uploads/yj.png', fall: '140-1 (45.2)',
    })
    expect(lastWicket(referenceState())).toBeNull()                    // no scorecard for this innings yet
  })

  it('builds the footer tiles (win probability is no longer one of them)', () => {
    const tiles = footerTiles(withWicket())
    expect(tiles.map((t) => [t.label, t.value])).toEqual([
      ['OUT', 'Y Jaiswal 85'], ['YET TO BAT', 'D Jurel'], ['LAST 5 OVERS', '25/1'], ['BOUNDARIES', '4s 15 · 6s 3'], ['EXTRAS', '26'],
    ])
    expect(footerTiles(withWicket()).map((t) => t.label)).not.toContain('MATCH PROGRESS')
  })

  it('names fewer overs early in an innings', () => {
    const s = withWicket()
    const early: MatchState = { ...s, innings: { ...s.innings!, lastFiveOvers: { overs: 2, runs: 9, wickets: 0 } } }
    expect(footerTiles(early).find((t) => t.key === 'recent')).toMatchObject({ label: 'LAST 2 OVERS', value: '9/0' })
  })

  it('never takes the overlay down on a partial scorecard', () => {
    const s = withWicket()
    const partial = { ...s, scorecard: [{ inningsNumber: s.innings!.inningsNumber } as MatchState['scorecard'][number]] }
    expect(lastWicket(partial)).toBeNull()
    expect(() => footerTiles(partial)).not.toThrow()
  })
})

describe('Twin Shields on screen', () => {
  it('shows the last wicket with the player photo, and the stats footer', () => {
    render(<BroadcastOverlay state={withWicket()} />)
    const card = screen.getByTestId('last-wicket')
    expect(card).toHaveTextContent('LAST WICKET')
    expect(card).toHaveTextContent('Y Jaiswal')
    expect(card).toHaveTextContent('85 (140)')
    expect(card).toHaveTextContent('c Blundell b Henry')
    expect(card.querySelector('img')?.getAttribute('src')).toMatch(/\/uploads\/yj\.png$/)
    expect(screen.getByTestId('stats-footer')).toHaveTextContent('Y Jaiswal 85')
    expect(screen.getByTestId('tile-recent')).toHaveTextContent('25/1')
  })

  it('shows no last-wicket card before the first wicket, and a silhouette when there is no photo', () => {
    const { rerender } = render(<BroadcastOverlay state={referenceState()} />)
    expect(screen.queryByTestId('last-wicket')).toBeNull()
    const s = withWicket()
    rerender(<BroadcastOverlay state={{ ...s, version: 99, lineups: { ...s.lineups, home: { ...s.lineups.home, players: [] } } }} />)
    expect(screen.getByTestId('last-wicket').querySelector('img')).toBeNull()
    // (the overlay is aria-hidden as a whole, so the silhouette is found by its label rather than by role)
    expect(screen.getByTestId('last-wicket').querySelector('svg[aria-label="No photo for Y Jaiswal"]')).not.toBeNull()
  })
})
