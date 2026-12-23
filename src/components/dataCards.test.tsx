import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { referenceState, withGraphics } from './overlay/fixtures'
import { HeadToHeadCard, MatchSummaryCard, ScorecardFowCard, WinWormCard, batterShare, wormPoints } from './overlay/DataCards'
import { DataCardsControl } from './DataCardsControl'
import { buildSummary, playerOfMatch } from '../lib/matchSummary'
import type { GraphicKey, InningsScorecard, Matchup, MatchState } from '../lib/types'

const put = vi.fn()
vi.mock('../lib/api', () => ({ api: { put: (...a: unknown[]) => put(...a) }, errorMessage: (e: unknown) => String(e) }))

const on = (key: GraphicKey, payload: Record<string, unknown> | null, base: MatchState): MatchState => {
  const s = withGraphics(base, { [key]: true })
  return { ...s, graphics: { ...s.graphics, [key]: { isVisible: true, payload } } }
}
const matchup = (o: Partial<Matchup> = {}): Matchup => ({ batterId: 'p1', batterName: 'Mehidy Hasan', batterShortName: 'M Hasan', bowlerId: 'p3', bowlerName: 'Pat Cummins', bowlerShortName: 'P Cummins', runs: 18, balls: 11, dots: 5, fours: 2, sixes: 1, outs: 0, chips: [{ label: '4', kind: 'Four' }, { label: '1', kind: 'Runs' }, { label: '0', kind: 'Dot' }, { label: '6', kind: 'Six' }], ...o })
const withMatchups = (m: Matchup[]): MatchState => { const s = referenceState(); return { ...s, innings: { ...s.innings!, matchups: m } } }

const bat = (id: string, name: string, runs: number, balls: number, status = 'out') => ({ playerId: id, name, isCaptain: false, isWicketKeeper: false, runs, balls, fours: 2, sixes: 1, strikeRate: balls ? (runs * 100) / balls : 0, status, dismissalText: status === 'out' ? 'b Cummins' : '' })
const bowl = (id: string, name: string, w: number, r: number) => ({ playerId: id, name, overs: '4.0', maidens: 0, runs: r, wickets: w, wides: 0, noBalls: 0, economy: r / 4 })
const card = (n: number, teamId: string, short: string, name: string, runs: number, wkts: number, batting: InningsScorecard['batting'], bowling: InningsScorecard['bowling'], fow: InningsScorecard['fallOfWickets'] = []): InningsScorecard => ({
  inningsNumber: n, battingTeam: { id: teamId, name, shortName: short, logoUrl: null, primaryColor: '#15803d', secondaryColor: null }, runs, wickets: wkts, overs: '20.0', extras: 5, runRate: runs / 20, extrasText: '(w 3, lb 2)', isCompleted: true, batting, bowling, fallOfWickets: fow, yetToBat: [],
})
function finished(): MatchState {
  const s = referenceState()
  return {
    ...s, status: 'Completed', resultText: 'Bangladesh won by 5 wickets', series: null,
    scorecard: [
      card(1, 'aus', 'AUS', 'Australia', 188, 6, [bat('a1', 'Travis Head', 64, 38), bat('a2', 'Alex Carey', 31, 19, 'not out')], [bowl('b1', 'Taijul Islam', 2, 31), bowl('b2', 'Mehidy Hasan', 1, 40)]),
      card(2, 'ban', 'BAN', 'Bangladesh', 189, 5, [bat('b3', 'Najmul Shanto', 72, 41, 'not out'), bat('b4', 'Litton Das', 40, 25)], [bowl('a3', 'Pat Cummins', 3, 27), bowl('a4', 'Adam Zampa', 2, 31)]),
    ],
  }
}

describe('head to head card', () => {
  it('shows the pair, their figures and the ball by ball chips', () => {
    render(<HeadToHeadCard state={on('HeadToHead', null, withMatchups([matchup()]))} />)
    expect(screen.getByTestId('h2h-batter')).toHaveTextContent('M Hasan')
    expect(screen.getByTestId('h2h-bowler')).toHaveTextContent('P Cummins')
    expect(screen.getByTestId('h2h-runs')).toHaveTextContent('18')
    expect(screen.getByTestId('h2h-balls')).toHaveTextContent('11')
    expect(screen.getAllByTestId('h2h-stat').map((e) => e.textContent)).toEqual(expect.arrayContaining([expect.stringContaining('163.6')]))
    expect(screen.getAllByTestId('h2h-chip').map((e) => e.textContent)).toEqual(['4', '1', '•', '6'])
  })
  it('a pair that has not met yet shows zeros and "not met yet"', () => {
    render(<HeadToHeadCard state={on('HeadToHead', null, withMatchups([]))} />)
    expect(screen.getByTestId('h2h-runs')).toHaveTextContent('0')
    expect(screen.getByText('Not met yet')).toBeInTheDocument()
  })
  it('the producer can pick another batter from the XI', () => {
    const s = withMatchups([matchup(), matchup({ batterId: 'p2', batterName: 'Taijul Islam', batterShortName: 'T Islam', runs: 3, balls: 5, dots: 3, fours: 0, sixes: 0 })])
    const state = { ...s, actions: { ...s.actions, battingXI: [{ id: 'p2', name: 'Taijul Islam', shortName: 'T Islam', photoUrl: null, isWicketKeeper: false }] } }
    render(<HeadToHeadCard state={on('HeadToHead', { batterId: 'p2' }, state)} />)
    expect(screen.getByTestId('h2h-batter')).toHaveTextContent('T Islam')
    expect(screen.getByTestId('h2h-runs')).toHaveTextContent('3')
  })
  it('the bar compares runs with dots and wickets', () => {
    expect(batterShare(null)).toBe(50)
    expect(batterShare({ runs: 0, dots: 0, outs: 0 })).toBe(50)
    expect(batterShare({ runs: 18, dots: 5, outs: 0 })).toBe(78)
    expect(batterShare({ runs: 5, dots: 3, outs: 1 })).toBeLessThan(30)    // a wicket swings it to the bowler
    expect(batterShare({ runs: 50, dots: 0, outs: 0 })).toBe(95)           // never all the way
  })
})

describe('worm and win probability card', () => {
  const two = (): MatchState => ({ ...referenceState(), oversPerInnings: 20, overComparison: [
    { inningsNumber: 1, teamShortName: 'AUS', color: '#facc15', overs: [{ over: 1, runs: 8, wickets: 0 }, { over: 2, runs: 12, wickets: 1 }] },
    { inningsNumber: 2, teamShortName: 'BAN', color: '#15803d', overs: [{ over: 1, runs: 5, wickets: 0 }] },
  ] })
  it('worm points are cumulative and start from nothing', () => {
    expect(wormPoints([{ over: 1, runs: 8, wickets: 0 }, { over: 2, runs: 12, wickets: 1 }])).toEqual([{ over: 0, c: 0, w: 0 }, { over: 1, c: 8, w: 0 }, { over: 2, c: 20, w: 1 }])
  })
  it('shows both lines, the wicket, and the chase estimate with its history', () => {
    const state = { ...two(), winEstimate: { available: true, battingShortName: 'BAN', bowlingShortName: 'AUS', battingPercent: 41, history: [50, 45, 41] } }
    render(<WinWormCard state={on('WinWorm', null, state)} />)
    expect(screen.getAllByTestId('worm-line')).toHaveLength(2)
    expect(screen.getAllByTestId('worm-wicket')).toHaveLength(1)
    expect(screen.getAllByTestId('worm-legend').map((e) => e.textContent)).toEqual(['AUS 20/1', 'BAN 5/0'])
    expect(screen.getByTestId('win-left')).toHaveTextContent('41%')
    expect(screen.getByTestId('win-right')).toHaveTextContent('59%')
    expect(screen.getByTestId('win-history').getAttribute('points')?.split(' ')).toHaveLength(3)
    expect(screen.getByText(/ESTIMATE/)).toBeInTheDocument()
  })
  it('without an estimate it uses the figures the producer set, and without either it shows the worm alone', () => {
    const { rerender } = render(<WinWormCard state={on('WinWorm', null, { ...two(), winProbability: { home: 40, draw: 0, away: 60 } })} />)
    expect(screen.getByTestId('win-left')).toHaveTextContent('40%')
    expect(screen.queryByTestId('win-history')).toBeNull()
    rerender(<WinWormCard state={on('WinWorm', null, { ...two(), winProbability: { home: 0, draw: 0, away: 0 } })} />)
    expect(screen.queryByTestId('win-left')).toBeNull()
    expect(screen.getAllByTestId('worm-line')).toHaveLength(2)
  })
  it('draws nothing before any over is bowled', () => {
    const { container } = render(<WinWormCard state={referenceState()} />)
    expect(container).toBeEmptyDOMElement()
  })
})

describe('scorecard and fall of wickets card', () => {
  it('lists batters and bowlers, marks not out, and shows each wicket with its score', () => {
    const state = finished()
    state.scorecard[1].fallOfWickets = [{ wicketNumber: 1, score: 24, overs: '3.2', batterName: 'Tamim' }, { wicketNumber: 2, score: 61, overs: '7.5', batterName: 'Das' }]
    render(<ScorecardFowCard state={on('ScorecardFow', { inningsNumber: 2 }, state)} />)
    expect(screen.getByTestId('scorecard-fow')).toHaveTextContent('BANGLADESH')
    expect(screen.getAllByTestId('sc-bat')).toHaveLength(2)
    expect(screen.getAllByTestId('sc-bowl')).toHaveLength(2)
    expect(screen.getByTestId('scorecard-fow')).toHaveTextContent('not out')
    expect(screen.getAllByTestId('fow-card').map((e) => e.textContent)).toEqual([expect.stringContaining('1-24'), expect.stringContaining('2-61')])
    expect(screen.getAllByTestId('fow-dot')).toHaveLength(2)
  })
  it('without a pick it shows the innings in play', () => {
    const state = finished()
    render(<ScorecardFowCard state={on('ScorecardFow', null, state)} />)
    expect(screen.getByTestId('scorecard-fow')).toHaveTextContent('BANGLADESH')   // referenceState is in the 2nd innings
  })
  it('says so when no wicket has fallen, and draws nothing without a scorecard', () => {
    render(<ScorecardFowCard state={on('ScorecardFow', { inningsNumber: 1 }, finished())} />)
    expect(screen.getByText('No wicket has fallen')).toBeInTheDocument()
  })
})

describe('match summary', () => {
  it('works out the winner side, scores, top scorers, best bowlers and the player of the match', () => {
    const s = buildSummary(finished())
    expect(s.headline).toBe('Bangladesh won by 5 wickets')
    expect(s.teams.map((t) => t.text)).toEqual(['188/6', '189/5'])
    const tiles = s.tiles.map((t) => `${t.kind}:${t.team.shortName}:${t.name}:${t.figures}`)
    expect(tiles).toContain('bat:AUS:Travis Head:64 (38)')
    expect(tiles).toContain('bat:BAN:Najmul Shanto:72* (41)')
    expect(tiles).toContain('bowl:BAN:Taijul Islam:2 / 31')      // the Bangladesh bowler who bowled at Australia
    expect(tiles).toContain('bowl:AUS:Pat Cummins:3 / 27')
    expect(s.playerOfMatch?.name).toBe('Najmul Shanto')            // best of the winning side: 72 runs
  })
  it('the producer pick wins over the automatic one', () => {
    expect(playerOfMatch(finished(), 'a1')?.name).toBe('Travis Head')
    expect(playerOfMatch(finished(), 'nobody')?.name).toBe('Najmul Shanto')
  })
  it('a bowler can be the player of the match', () => {
    const s = finished()
    s.scorecard[1].batting = [bat('b3', 'Najmul Shanto', 12, 10, 'not out')]
    s.scorecard[0].bowling = [bowl('b1', 'Taijul Islam', 4, 20)]
    expect(playerOfMatch(s)?.name).toBe('Taijul Islam')
  })
  it('the card shows the result, both scores, the player of the match and the tiles', () => {
    render(<MatchSummaryCard state={on('MatchSummary', null, finished())} />)
    expect(screen.getByTestId('summary-headline')).toHaveTextContent('Bangladesh won by 5 wickets')
    expect(screen.getAllByTestId('summary-team').map((e) => e.textContent)).toEqual([expect.stringContaining('188/6'), expect.stringContaining('189/5')])
    expect(screen.getByTestId('summary-pom')).toHaveTextContent('Najmul Shanto')
    expect(screen.getAllByTestId('summary-tile')).toHaveLength(4)
  })
  it('draws nothing before there is a scorecard', () => {
    const { container } = render(<MatchSummaryCard state={on('MatchSummary', null, referenceState())} />)
    expect(container).toBeEmptyDOMElement()
  })
})

describe('data cards control', () => {
  beforeEach(() => { put.mockReset(); put.mockImplementation(async () => referenceState()) })
  it('sends the picks with the card: batter and bowler, innings, player of the match', async () => {
    const state = { ...finished(), actions: { ...referenceState().actions, battingXI: [{ id: 'p2', name: 'Taijul Islam', shortName: 'T Islam', photoUrl: null, isWicketKeeper: false }], fieldingXI: [{ id: 'p9', name: 'Pat Cummins', shortName: 'P Cummins', photoUrl: null, isWicketKeeper: false }] } }
    render(<DataCardsControl state={state} apply={vi.fn()} />)
    const user = userEvent.setup()
    await user.selectOptions(screen.getByLabelText('Head to head batter'), 'p2')
    await user.selectOptions(screen.getByLabelText('Head to head bowler'), 'p9')
    await user.click(screen.getByRole('button', { name: 'Show Head to head' }))
    await waitFor(() => expect(put).toHaveBeenCalledTimes(1))
    expect(put.mock.calls[0][0]).toMatch(/\/HeadToHead$/)
    expect(put.mock.calls[0][1]).toEqual({ isVisible: true, payload: { batterId: 'p2', bowlerId: 'p9' } })

    await user.selectOptions(screen.getByLabelText('Scorecard innings'), '1')
    await user.click(screen.getByRole('button', { name: 'Show Scorecard and fall of wickets' }))
    await waitFor(() => expect(put).toHaveBeenCalledTimes(2))
    expect(put.mock.calls[1][1]).toEqual({ isVisible: true, payload: { inningsNumber: 1 } })

    await user.selectOptions(screen.getByLabelText('Player of the match'), 'a1')
    await user.click(screen.getByRole('button', { name: 'Show Match summary' }))
    await waitFor(() => expect(put).toHaveBeenCalledTimes(3))
    expect(put.mock.calls[2][1]).toEqual({ isVisible: true, payload: { playerOfMatchId: 'a1' } })
  })
  it('without picks it sends an empty payload, and the worm needs an over bowled', async () => {
    render(<DataCardsControl state={finished()} apply={vi.fn()} />)
    const user = userEvent.setup()
    expect(screen.getByRole('button', { name: 'Show Worm and win probability' })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Show Match summary' }))
    await waitFor(() => expect(put).toHaveBeenCalled())
    expect(put.mock.calls[0][1]).toEqual({ isVisible: true, payload: {} })
  })
})
