import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { referenceState, withGraphics, lineupState } from './overlay/fixtures'
import { ImpactPlayerCard, ReviewCard, reviewVerdict } from './overlay/DecisionCards'
import { LineupPanel } from './overlay/LineupPanel'
import { PlayerIntroCard } from './overlay/PlayerIntroCard'
import { PlayerIntroControl } from './PlayerIntroControl'
import { cardWidth, cardWidthBoth, showsTraits } from './overlay/lineup'
import { DecisionControl } from './DecisionControl'
import { legacyCounts, seriesPlan, seriesSummary } from '../lib/series'
import type { DecisionReview, GraphicKey, MatchState, Substitution } from '../lib/types'

const put = vi.fn(); const post = vi.fn(); const del = vi.fn()
vi.mock('../lib/api', () => ({ api: { put: (...a: unknown[]) => put(...a), post: (...a: unknown[]) => post(...a), del: (...a: unknown[]) => del(...a), get: vi.fn(async () => []) }, errorMessage: (e: unknown) => String(e) }))

const review = (o: Partial<DecisionReview> = {}): DecisionReview => ({
  id: 'r1', teamId: 'aus', teamName: 'Australia', teamShortName: 'AUS', kind: 'LBW', batterName: 'Virat Kohli', bowlerName: 'Pat Cummins', overText: '18.3', inningsNumber: 1,
  steps: ['Pitching', 'Impact', 'Wickets'], stage: 1, isDecided: false, finalCall: null, outcome: null, reviewLost: false, ...o,
})
const on = (key: GraphicKey, s: MatchState): MatchState => { const w = withGraphics(s, { [key]: true }); return { ...w, graphics: { ...w.graphics, [key]: { isVisible: true, payload: {} } } } }
const withReview = (r: DecisionReview | null, left = 1): MatchState => ({ ...referenceState(), reviews: { current: r, teams: [{ teamId: 'aus', shortName: 'AUS', left, total: 2 }, { teamId: 'ind', shortName: 'IND', left: 2, total: 2 }] } })
const sub = (o: Partial<Substitution> = {}): Substitution => ({
  id: 's1', teamId: 'ind', teamName: 'India', teamShortName: 'IND', kind: 'Impact', overText: '10.1', inningsNumber: 1,
  out: { playerId: 'a', name: 'KL Rahul', shortName: 'KL Rahul', photoUrl: null, role: 'Batter' }, in: { playerId: 'b', name: 'Shivam Dube', shortName: 'S Dube', photoUrl: null, role: 'AllRounder' }, ...o,
})
const withSubs = (items: Substitution[]): MatchState => ({ ...referenceState(), substitutions: { items, impact: [{ teamId: 'ind', shortName: 'IND', left: 0 }, { teamId: 'aus', shortName: 'AUS', left: 1 }] } })

describe('review card', () => {
  it('shows who took the review, the check being looked at and the reviews left', () => {
    render(<ReviewCard state={withReview(review())} />)
    expect(screen.getByTestId('review-team')).toHaveTextContent('Australia')
    expect(screen.getByTestId('review-circle')).toHaveTextContent('CHECKING')
    expect(screen.getAllByTestId('review-step').map((e) => e.getAttribute('data-state'))).toEqual(['done', 'active', 'next'])
    expect(screen.getByTestId('review-dots')).toHaveAttribute('data-left', '1')
    expect(screen.getByText(/18.3 OVERS · LBW/)).toBeInTheDocument()
    expect(screen.getByText(/Virat Kohli · b Pat Cummins/)).toBeInTheDocument()
    expect(screen.queryByTestId('review-final')).toBeNull()
  })
  it('shows the final call and what happened to the review once decided', () => {
    render(<ReviewCard state={withReview(review({ isDecided: true, finalCall: 'Out', outcome: 'Upheld', reviewLost: true }), 0)} />)
    expect(screen.getByTestId('review-circle')).toHaveTextContent('OUT')
    expect(screen.getByTestId('review-team')).toHaveTextContent('AUS REVIEW LOST')
    expect(screen.getByTestId('review-final')).toHaveTextContent('OUT')
    expect(screen.getAllByTestId('review-step').every((e) => e.getAttribute('data-state') === 'done')).toBe(true)
    expect(screen.getByTestId('review-dots')).toHaveAttribute('data-left', '0')
  })
  it('words the three outcomes and draws nothing without a review', () => {
    expect(reviewVerdict('Overturned')).toEqual({ title: 'DECISION OVERTURNED', note: 'REVIEW KEPT' })
    expect(reviewVerdict("Umpire's call")).toEqual({ title: "UMPIRE'S CALL", note: 'REVIEW KEPT' })
    expect(reviewVerdict('Upheld')).toEqual({ title: 'DECISION STANDS', note: 'REVIEW LOST' })
    const { container } = render(<ReviewCard state={withReview(null)} />)
    expect(container).toBeEmptyDOMElement()
  })
})

describe('impact player card', () => {
  it('shows the player going out, the player coming in and the impact players left', () => {
    render(<ImpactPlayerCard state={withSubs([sub()])} />)
    expect(screen.getByTestId('impact-title')).toHaveTextContent('IMPACT PLAYER')
    expect(screen.getByTestId('impact-out')).toHaveTextContent('KL Rahul')
    expect(screen.getByTestId('impact-in')).toHaveTextContent('Shivam Dube')
    expect(screen.getByTestId('impact-in')).toHaveTextContent('ALL ROUNDER')
    expect(screen.getByTestId('impact-left')).toHaveTextContent('IND 0 · AUS 1')
  })
  it('a substitute fielder has nobody going out, and a concussion substitute has its own title', () => {
    const { rerender } = render(<ImpactPlayerCard state={withSubs([sub({ kind: 'Fielder', out: null })])} />)
    expect(screen.queryByTestId('impact-out')).toBeNull()
    expect(screen.getByTestId('impact-title')).toHaveTextContent('SUBSTITUTE FIELDER')
    expect(screen.getByText(/may not bat or bowl/)).toBeInTheDocument()
    rerender(<ImpactPlayerCard state={withSubs([sub({ kind: 'Concussion' })])} />)
    expect(screen.getByTestId('impact-title')).toHaveTextContent('CONCUSSION SUBSTITUTE')
  })
  it('shows the newest substitution and nothing when there is none', () => {
    render(<ImpactPlayerCard state={withSubs([sub({ id: 'new', in: { playerId: 'c', name: 'Newest Man', shortName: 'N Man', photoUrl: null, role: 'Batter' } }), sub()])} />)
    expect(screen.getByTestId('impact-in')).toHaveTextContent('Newest Man')
    const { container } = render(<ImpactPlayerCard state={withSubs([])} />)
    expect(container.querySelector('[data-testid="impact-card"]')).toBeNull()
  })
})

describe('strengths and weaknesses on the player introduction', () => {
  const stateWith = (traits: boolean) => {
    const s = on('TeamLineup', lineupState())
    const teamId = s.lineups.home.team.id
    s.graphics.TeamLineup = { isVisible: true, payload: { teamId } }
    if (traits) s.lineups.home.players[0] = { ...s.lineups.home.players[0]!, strengths: ['Chasing targets', 'Drives'], weaknesses: ['Outswing outside off'] }
    return s
  }
  it('adds a strip with the first strength and weakness under the card of a player who has them', () => {
    render(<LineupPanel state={stateWith(true)} />)
    const strips = screen.getAllByTestId('lineup-traits')
    expect(strips).toHaveLength(11)                                        // every card makes room, so the cards stay level
    expect(strips[0]).toHaveTextContent('Chasing targets')
    expect(strips[0]).toHaveTextContent('Outswing outside off')
    expect(strips[0]).not.toHaveTextContent('Drives')
    expect(strips[1]!.textContent).toBe('')
  })
  it('changes nothing when nobody has any, and the cards get smaller to leave room', () => {
    render(<LineupPanel state={stateWith(false)} />)
    expect(screen.queryByTestId('lineup-traits')).toBeNull()
    expect(showsTraits([stateWith(false).lineups.home])).toBe(false)
    expect(showsTraits([stateWith(true).lineups.home])).toBe(true)
    expect(cardWidth(3, true)).toBeLessThan(cardWidth(3, false))
    expect(cardWidthBoth(3, true)).toBeLessThan(cardWidthBoth(3, false))
    for (const rows of [2, 3, 4]) expect(rows * Math.round(cardWidth(rows, true) * 1.8) + (rows - 1) * 22).toBeLessThanOrEqual(900)   // still fits the picture
  })
})

describe('series with Tests, ODIs and T20s', () => {
  it('lists the matches in playing order and numbers each format on its own', () => {
    expect(seriesPlan(2, 3, 1).map((m) => `${m.number}:${m.label}`)).toEqual(['1:1st Test', '2:2nd Test', '3:1st ODI', '4:2nd ODI', '5:3rd ODI', '6:1st T20'])
    expect(seriesPlan(0, 0, 0)).toEqual([])
    expect(seriesPlan(0, 0, 12).at(-1)?.label).toBe('12th T20')
    expect(seriesPlan(0, 0, 13).at(-1)?.label).toBe('13th T20')
    expect(seriesPlan(0, 0, 3).map((m) => m.format)).toEqual(['T20', 'T20', 'T20'])
  })
  it('describes a series and opens an older one-format series in the three counters', () => {
    expect(seriesSummary({ seriesMatches: 6, seriesTests: 2, seriesOdis: 3, seriesT20s: 1 })).toBe('2 Tests · 3 ODIs · 1 T20')
    expect(seriesSummary({ seriesMatches: 3 })).toBe('3 matches')
    expect(legacyCounts('ODI', 3)).toEqual({ tests: 0, odis: 3, t20s: 0 })
    expect(legacyCounts('TEST', 2)).toEqual({ tests: 2, odis: 0, t20s: 0 })
    expect(legacyCounts('T20', null)).toEqual({ tests: 0, odis: 0, t20s: 3 })
  })
})

describe('review and substitution controls', () => {
  beforeEach(() => { put.mockReset(); post.mockReset(); del.mockReset(); put.mockResolvedValue(referenceState()); post.mockResolvedValue(referenceState()); del.mockResolvedValue(referenceState()) })
  const renderControl = (state: MatchState) => render(<QueryClientProvider client={new QueryClient()}><DecisionControl state={state} apply={vi.fn()} /></QueryClientProvider>)

  it('starts a review for a side with its kind and batter', async () => {
    const s = referenceState()
    renderControl({ ...s, status: 'Live', reviews: { current: null, teams: [{ teamId: s.homeTeam.id, shortName: s.homeTeam.shortName, left: 2, total: 2 }, { teamId: s.awayTeam.id, shortName: s.awayTeam.shortName, left: 1, total: 2 }] } })
    expect(screen.getByText(`${s.awayTeam.shortName}: 1 of 2 left`)).toBeInTheDocument()
    const user = userEvent.setup()
    await user.selectOptions(screen.getByLabelText('Review taken by'), s.awayTeam.id)
    await user.selectOptions(screen.getByLabelText('Kind of review'), 'Caught behind')
    await user.click(screen.getByRole('button', { name: 'Start review' }))
    await waitFor(() => expect(post).toHaveBeenCalledTimes(1))
    expect(post.mock.calls[0][0]).toBe(`/api/matches/${s.matchId}/reviews`)
    expect(post.mock.calls[0][1]).toEqual({ teamId: s.awayTeam.id, kind: 'Caught behind', batterId: null })
  })

  it('moves a review through its checks, decides it, or takes it back', async () => {
    renderControl({ ...withReview(review()), status: 'Live' })
    const user = userEvent.setup()
    expect(screen.queryByRole('button', { name: 'Start review' })).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Check Wickets' }))
    await waitFor(() => expect(put).toHaveBeenCalledWith(expect.stringMatching(/\/reviews\/r1\/stage$/), { stage: 2 }))
    await user.selectOptions(screen.getByLabelText('Final call'), 'Not out')
    await user.selectOptions(screen.getByLabelText('Review outcome'), 'Overturned')
    await user.click(screen.getByRole('button', { name: 'Decide' }))
    await waitFor(() => expect(post).toHaveBeenCalledWith(expect.stringMatching(/\/reviews\/r1\/decide$/), { finalCall: 'Not out', outcome: 'Overturned' }))
    await user.click(screen.getByRole('button', { name: 'Take back' }))
    await waitFor(() => expect(del).toHaveBeenCalledWith(expect.stringMatching(/\/reviews\/r1$/)))
  })

  it('makes an Impact substitution with the player going out and coming in, and shows its card', async () => {
    const s = lineupState()
    const home = { ...s.lineups.home, bench: [{ playerId: 'bench1', firstName: 'Shivam', lastName: 'Dube', displayName: 'Shivam Dube', photoUrl: null, isCaptain: false, isWicketKeeper: false, battingOrder: 0 }] }
    const state: MatchState = { ...s, status: 'Live', lineups: { ...s.lineups, home }, substitutions: { items: [sub()], impact: [{ teamId: home.team.id, shortName: home.team.shortName, left: 1 }] } }
    renderControl(state)
    const user = userEvent.setup()
    await user.selectOptions(screen.getByLabelText('Substitution team'), home.team.id)
    const out = home.players[5]!
    await user.selectOptions(screen.getByLabelText('Player going out'), out.playerId)
    await user.selectOptions(screen.getByLabelText('Player coming in'), 'bench1')
    await user.click(screen.getByRole('button', { name: 'Make substitution' }))
    await waitFor(() => expect(post).toHaveBeenCalledTimes(1))
    expect(post.mock.calls[0][0]).toBe(`/api/matches/${s.matchId}/substitutions`)
    expect(post.mock.calls[0][1]).toEqual({ teamId: home.team.id, kind: 'Impact', outPlayerId: out.playerId, inPlayerId: 'bench1', showOnAir: true })
    await user.click(screen.getByRole('button', { name: 'Show Impact player' }))
    await waitFor(() => expect(put).toHaveBeenCalledWith(expect.stringMatching(/\/ImpactPlayer$/), { isVisible: true, payload: {} }))
  })

  it('a substitute fielder needs nobody going out, and the button waits for a player coming in', async () => {
    const s = referenceState()
    renderControl({ ...s, status: 'Live' })
    const user = userEvent.setup()
    await user.selectOptions(screen.getByLabelText('Kind of substitution'), 'Fielder')
    expect(screen.queryByLabelText('Player going out')).toBeNull()
    expect(screen.getByRole('button', { name: 'Make substitution' })).toBeDisabled()
  })
})

describe('player intro card', () => {
  const intro = (playerId: string, over: Partial<import('../lib/types').LineupPlayer> = {}): MatchState => {
    const s = lineupState()
    s.lineups.home.players[2] = { ...s.lineups.home.players[2]!, role: 'Batter', battingStyle: 'Right-hand bat', jerseyNumber: 18, careerLabel: 'T20I', careerMatches: 117, careerRuns: 4037, careerAverage: 51.75, careerStrikeRate: 137.9, careerHundreds: 1, strengths: ['Chasing targets', 'Drives', 'Running', 'Fourth one'], weaknesses: ['Outswing'], ...over }
    return { ...s, graphics: { ...s.graphics, PlayerIntro: { isVisible: true, payload: { playerId } } } }
  }
  it('shows the player, career figures, top three strengths and weaknesses and the XI with him highlighted', () => {
    const s = intro('ip3'); const id = s.lineups.home.players[2]!.playerId
    render(<PlayerIntroCard state={intro(id)} />)
    expect(screen.getByTestId('intro-position')).toHaveTextContent('PLAYER 3 OF 11')
    expect(screen.getByTestId('intro-stats')).toHaveTextContent('4,037')
    expect(screen.getByTestId('intro-stats')).toHaveTextContent('51.8')
    expect(screen.getByTestId('intro-strengths').querySelectorAll('[data-testid="intro-trait"]')).toHaveLength(3)
    expect(screen.getByTestId('intro-weaknesses')).toHaveTextContent('Outswing')
    expect(screen.getAllByTestId('intro-xi')).toHaveLength(11)
    expect(screen.getAllByTestId('intro-xi').filter((e) => e.getAttribute('data-current') === 'true')).toHaveLength(1)
    expect(screen.getByText('#18')).toBeInTheDocument()
  })
  it('leaves out stats a player has none of, says when nothing was added, and draws nothing for a stranger', () => {
    const id = lineupState().lineups.home.players[2]!.playerId
    const { rerender } = render(<PlayerIntroCard state={intro(id, { careerRuns: null, careerAverage: null, careerStrikeRate: null, careerHundreds: null, strengths: [], weaknesses: [] })} />)
    expect(screen.queryByTestId('intro-stats')).toBeNull()
    expect(screen.getAllByText('Nothing added yet')).toHaveLength(2)
    rerender(<PlayerIntroCard state={intro('nobody')} />)
    expect(screen.queryByTestId('player-intro')).toBeNull()
  })
  it('the control steps down the order and moves the card when it is on air', async () => {
    const s = intro(lineupState().lineups.home.players[2]!.playerId)
    render(<QueryClientProvider client={new QueryClient()}><PlayerIntroControl state={s} apply={vi.fn()} /></QueryClientProvider>)
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Next' }))
    await waitFor(() => expect(put).toHaveBeenCalledWith(expect.stringMatching(/\/PlayerIntro$/), { isVisible: true, payload: { playerId: s.lineups.home.players[3]!.playerId } }))
  })
})
