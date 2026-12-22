import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { referenceState, withGraphics } from './overlay/fixtures'
import { ChatShoutoutCard, PollCard, SocialCard, SponsorStrip, SuperChatCard } from './overlay/AudienceCards'
import { OverComparisonCard, PartnershipCard, PitchMapCard, WagonWheelCard } from './overlay/StatsCards'
import { PollControl, StatsCardsControl, SuperChatControl } from './AudienceControls'
import PlacementPad, { fieldPoint, pitchPoint } from './scorer/PlacementPad'
import type { GraphicKey, MatchState, Shot } from '../lib/types'

const put = vi.fn()
vi.mock('../lib/api', () => ({ api: { put: (...a: unknown[]) => put(...a) }, errorMessage: (e: unknown) => String(e) }))

const on = (key: GraphicKey, payload: Record<string, unknown> | null, base: MatchState = referenceState()): MatchState => {
  const s = withGraphics(base, { [key]: true })
  return { ...s, graphics: { ...s.graphics, [key]: { isVisible: true, payload } } }
}
const shot = (o: Partial<Shot>): Shot => ({ ballId: 'b', batterId: 'p1', batterName: 'Mehidy Hasan', bowlerId: 'p3', bowlerName: 'Pat Cummins', runs: 0, kind: 'Dot', shotX: null, shotY: null, pitchX: null, pitchY: null, ...o })
const withShots = (shots: Shot[], graphics?: MatchState['graphics']): MatchState => {
  const s = referenceState()
  return { ...s, innings: { ...s.innings!, shots }, ...(graphics ? { graphics } : {}) }
}

describe('audience cards', () => {
  it('a super chat shows name, amount and message; a new member shows a welcome and no amount', () => {
    const { rerender } = render(<SuperChatCard state={on('SuperChat', { kind: 'superchat', name: 'Ravi Kumar', amount: '₹500', message: 'Go India' })} />)
    expect(screen.getByTestId('super-chat')).toHaveTextContent('SUPER CHAT')
    expect(screen.getByTestId('super-chat')).toHaveTextContent('Ravi Kumar')
    expect(screen.getByTestId('super-chat-amount')).toHaveTextContent('₹500')
    expect(screen.getByTestId('super-chat')).toHaveTextContent('Go India')
    rerender(<SuperChatCard state={on('SuperChat', { kind: 'member', name: 'Asha' })} />)
    expect(screen.getByTestId('super-chat')).toHaveTextContent('NEW MEMBER')
    expect(screen.queryByTestId('super-chat-amount')).toBeNull()
  })
  it('a shout-out shows the viewer and the comment', () => {
    render(<ChatShoutoutCard state={on('ChatShoutout', { name: 'Ravi', message: 'What a shot!' })} />)
    expect(screen.getByTestId('chat-shoutout')).toHaveTextContent('Ravi')
    expect(screen.getByTestId('chat-shoutout')).toHaveTextContent('What a shot!')
  })
  it('a poll lists its options and shows percentages once there are votes', () => {
    const { rerender } = render(<PollCard state={on('Poll', { question: 'Who wins?', options: [{ label: 'AUS', votes: 0 }, { label: 'IND', votes: 0 }] })} />)
    expect(screen.getAllByTestId('poll-option')).toHaveLength(2)
    expect(screen.queryAllByTestId('poll-pct')).toHaveLength(0)
    rerender(<PollCard state={on('Poll', { question: 'Who wins?', options: [{ label: 'AUS', votes: 1 }, { label: 'IND', votes: 3 }] })} />)
    expect(screen.getAllByTestId('poll-pct').map((e) => e.textContent)).toEqual(['25%', '75%'])
  })
  it('sponsors show logos or names, social handles show the platform and handle', () => {
    render(<>
      <SponsorStrip state={on('Sponsors', { heading: 'Brought to you by', items: [{ name: 'Acme' }, { name: 'Zed', logoUrl: '/uploads/z.png' }] })} />
      <SocialCard state={on('SocialHandles', { items: [{ platform: 'youtube', handle: '@pavilionone' }, { platform: 'instagram', handle: '@pavilion.one' }] })} />
    </>)
    expect(screen.getByTestId('sponsor-strip')).toHaveTextContent('Brought to you by')
    expect(screen.getAllByTestId('sponsor-item')).toHaveLength(2)
    expect(screen.getByAltText('Zed').getAttribute('src')).toMatch(/\/uploads\/z\.png$/)
    expect(screen.getAllByTestId('social-row').map((e) => e.textContent)).toEqual(['YT@pavilionone', 'IG@pavilion.one'])
  })
  it('draw nothing without their details', () => {
    const { container } = render(<><SuperChatCard state={referenceState()} /><PollCard state={on('Poll', { question: 'x', options: [{ label: 'only one' }] })} /><SponsorStrip state={on('Sponsors', { items: [] })} /></>)
    expect(container).toBeEmptyDOMElement()
  })
})

describe('stats cards', () => {
  it('the partnership card shows runs, each batter share and the rates', () => {
    const s = referenceState()
    const state: MatchState = { ...s, innings: { ...s.innings!, currentRunRate: 7.2, requiredRunRate: 9.5, partnership: { runs: 42, balls: 24, batters: [{ playerId: 'p1', name: 'Mehidy Hasan', shortName: 'M Hasan', runs: 30, balls: 16 }, { playerId: 'p2', name: 'Taijul Islam', shortName: 'T Islam', runs: 10, balls: 8 }] } } }
    render(<PartnershipCard state={state} />)
    expect(screen.getByTestId('partnership-runs')).toHaveTextContent('42')
    expect(screen.getAllByTestId('partner-share')).toHaveLength(2)
    expect(screen.getAllByTestId('rate-stat').map((e) => e.textContent)).toEqual(expect.arrayContaining([expect.stringContaining('7.20'), expect.stringContaining('9.50'), expect.stringContaining('10.50')]))
  })
  it('over by over draws one line per innings with the totals in the legend', () => {
    const s = referenceState()
    const state: MatchState = { ...s, overComparison: [
      { inningsNumber: 1, teamShortName: 'AUS', color: '#facc15', overs: [{ over: 1, runs: 8, wickets: 0 }, { over: 2, runs: 12, wickets: 1 }] },
      { inningsNumber: 2, teamShortName: 'IND', color: '#1d4ed8', overs: [{ over: 1, runs: 5, wickets: 0 }] },
    ] }
    render(<OverComparisonCard state={state} />)
    expect(screen.getAllByTestId('oc-line')).toHaveLength(2)
    expect(screen.getAllByTestId('oc-legend').map((e) => e.textContent)).toEqual(['AUS 20/1', 'IND 5/0'])
  })
  it('the wagon wheel draws a line per placed shot and can be limited to one batter', () => {
    const shots = [shot({ ballId: 'a', kind: 'Four', runs: 4, shotX: 60, shotY: 20 }), shot({ ballId: 'b', batterId: 'p2', batterName: 'Taijul Islam', kind: 'Six', runs: 6, shotX: -50, shotY: -30 }), shot({ ballId: 'c', pitchX: 0, pitchY: 30 })]
    const { rerender } = render(<WagonWheelCard state={on('WagonWheel', {}, withShots(shots))} />)
    expect(screen.getAllByTestId('wagon-line')).toHaveLength(2)
    expect(screen.getByTestId('wagon-summary')).toHaveTextContent('2 SHOTS · 10 RUNS')
    rerender(<WagonWheelCard state={on('WagonWheel', { playerId: 'p2' }, withShots(shots))} />)
    expect(screen.getAllByTestId('wagon-line')).toHaveLength(1)
    expect(screen.getByTestId('wagon-line')).toHaveAttribute('data-kind', 'Six')
    expect(screen.getByTestId('wagon-summary')).toHaveTextContent('1 SHOTS · 6 RUNS')
  })
  it('the pitch map draws a dot per pitched ball and counts wickets', () => {
    const shots = [shot({ ballId: 'a', pitchX: -10, pitchY: 40 }), shot({ ballId: 'b', kind: 'Wicket', pitchX: 20, pitchY: 12 }), shot({ ballId: 'c', bowlerId: 'p9', bowlerName: 'Other', pitchX: 0, pitchY: 80 })]
    const { rerender } = render(<PitchMapCard state={on('PitchMap', {}, withShots(shots))} />)
    expect(screen.getAllByTestId('pitch-dot')).toHaveLength(3)
    rerender(<PitchMapCard state={on('PitchMap', { playerId: 'p3' }, withShots(shots))} />)
    expect(screen.getAllByTestId('pitch-dot')).toHaveLength(2)
    expect(screen.getByTestId('pitch-summary')).toHaveTextContent('2 BALLS · 1 WKT')
  })
})

describe('producer controls', () => {
  beforeEach(() => { put.mockReset(); put.mockImplementation(async () => referenceState()) })

  it('a super chat needs an amount, then goes on air with what was typed', async () => {
    render(<SuperChatControl state={referenceState()} apply={vi.fn()} />)
    const user = userEvent.setup()
    await user.type(screen.getByLabelText("Viewer's name"), 'Ravi Kumar')
    expect(screen.getByRole('button', { name: /^show$/i })).toBeDisabled()
    await user.type(screen.getByLabelText('Amount'), '₹500')
    await user.type(screen.getByLabelText(/Message/), 'Go India')
    await user.click(screen.getByRole('button', { name: /^show$/i }))
    await waitFor(() => expect(put).toHaveBeenCalled())
    expect(put.mock.calls[0][0]).toBe(`/api/graphics/match/${referenceState().matchId}/SuperChat`)
    expect(put.mock.calls[0][1]).toEqual({ isVisible: true, payload: { kind: 'superchat', name: 'Ravi Kumar', amount: '₹500', message: 'Go India' } })
  })

  it('a new member needs no amount', async () => {
    render(<SuperChatControl state={referenceState()} apply={vi.fn()} />)
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'New member' }))
    await user.type(screen.getByLabelText("Viewer's name"), 'Asha')
    await user.click(screen.getByRole('button', { name: /^show$/i }))
    await waitFor(() => expect(put.mock.calls[0][1].payload).toEqual({ kind: 'member', name: 'Asha', amount: '', message: '' }))
  })

  it('a poll counts votes with + and sends the new counts at once while it is on air', async () => {
    const state = on('Poll', { question: 'Who wins?', options: [{ label: 'AUS', votes: 0 }, { label: 'IND', votes: 0 }] })
    render(<PollControl state={state} apply={vi.fn()} />)
    const user = userEvent.setup()
    await user.type(screen.getByLabelText('Question'), 'Who wins?')
    await user.type(screen.getByLabelText('Option 1'), 'AUS')
    await user.type(screen.getByLabelText('Option 2'), 'IND')
    await user.click(screen.getByLabelText('One more vote for option 2'))
    await waitFor(() => expect(put).toHaveBeenCalled())
    expect(put.mock.calls[0][1]).toEqual({ isVisible: true, payload: { question: 'Who wins?', options: [{ label: 'AUS', votes: 0 }, { label: 'IND', votes: 1 }] } })
  })

  it('the stats controls show the partnership and a wagon wheel for the picked batter', async () => {
    const state = withShots([shot({ kind: 'Four', runs: 4, shotX: 10, shotY: 10 })])
    render(<StatsCardsControl state={state} apply={vi.fn()} />)
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Show Partnership and run rate' }))
    await waitFor(() => expect(put.mock.calls[0][0]).toMatch(/\/Partnership$/))
    await user.selectOptions(screen.getByLabelText('Wagon wheel batter'), 'p1')
    await user.click(screen.getByRole('button', { name: 'Show Wagon wheel' }))
    await waitFor(() => expect(put.mock.calls[1][1]).toEqual({ isVisible: true, payload: { playerId: 'p1' } }))
    expect(screen.getByRole('button', { name: 'Show Pitch map' })).toBeDisabled()   // no pitched ball yet
  })
})

describe('scorer shot and pitch pad', () => {
  it('turns taps into positions: up the picture is towards the bowler, the pitch length runs 0 to 100', () => {
    const rect = { left: 0, top: 0, width: 200, height: 200 }
    expect(fieldPoint(rect, 100, 100)).toEqual({ x: 0, y: 0 })
    expect(fieldPoint(rect, 200, 0)).toEqual({ x: 100, y: 100 })
    expect(fieldPoint(rect, 0, 200)).toEqual({ x: -100, y: -100 })
    expect(pitchPoint({ left: 0, top: 0, width: 100, height: 200 }, 50, 200)).toEqual({ x: 0, y: 0 })
    expect(pitchPoint({ left: 0, top: 0, width: 100, height: 200 }, 100, 0)).toEqual({ x: 100, y: 100 })
  })
  it('a tap saves the position and keeps the other one; Clear removes both', async () => {
    const onSet = vi.fn()
    const lastBall = { ballId: 'b1', label: '4', kind: 'Four' as const, runs: 4, pitchX: 5, pitchY: 30 }
    render(<PlacementPad lastBall={lastBall} busy={false} onSet={onSet} />)
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: /shot & pitch/i }))       // the panel starts folded
    fireEvent.click(screen.getByTestId('field-pad'), { clientX: 0, clientY: 0 })   // jsdom has no layout: width 0 -> treated as 1
    expect(onSet).toHaveBeenCalledTimes(1)
    expect(onSet.mock.calls[0][0]).toMatchObject({ pitchX: 5, pitchY: 30 })
    expect(onSet.mock.calls[0][0].shotX).not.toBeNull()
    await user.click(screen.getByRole('button', { name: 'Clear' }))
    expect(onSet).toHaveBeenLastCalledWith({ shotX: null, shotY: null, pitchX: null, pitchY: null })
  })
})
