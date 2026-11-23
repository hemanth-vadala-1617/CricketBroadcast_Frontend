import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Player } from '../../lib/types'

const get = vi.fn()
const put = vi.fn()
vi.mock('../../lib/api', async (orig) => ({ ...(await orig<typeof import('../../lib/api')>()), api: { get: (...a: unknown[]) => get(...a), put: (...a: unknown[]) => put(...a) } }))

import TeamPlayersList from './TeamPlayersList'

const player = (id: string, name: string, over: Partial<Player> = {}): Player => ({
  id, currentTeamId: 't1', currentTeamName: 'India', firstName: '', lastName: '', displayName: name, shortName: name, photoUrl: null,
  jerseyNumber: 0, battingStyle: '', bowlingStyle: '', playerRole: 'Batter', isActive: true,
  careerLabel: '', careerMatches: null, careerRuns: null, careerAverage: null, careerStrikeRate: null, careerFifties: null, careerHundreds: null, ...over,
})

const show = (onOpen = vi.fn()) => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><TeamPlayersList teamId="t1" onOpen={onOpen} /></QueryClientProvider>)

beforeEach(() => { get.mockReset(); put.mockReset() })

const manage = () => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><TeamPlayersList teamId="t1" teamName="India" canManage onOpen={vi.fn()} /></QueryClientProvider>)

describe('managing the players of a team', () => {
  it('shows no add / remove controls to someone who cannot edit', async () => {
    get.mockResolvedValue([player('p1', 'Virat Kohli')])
    show()
    expect(await screen.findByText('Virat Kohli')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Add players/ })).toBeNull()
    expect(screen.queryByRole('button', { name: /Remove Virat Kohli/ })).toBeNull()
  })

  it('removes a player from the team after confirming, keeping everything else about him', async () => {
    const kohli = player('p1', 'Virat Kohli', { jerseyNumber: 18, careerRuns: 12000 })
    get.mockResolvedValue([kohli])
    put.mockResolvedValue({ ...kohli, currentTeamId: null })
    manage()
    await userEvent.click(await screen.findByRole('button', { name: 'Remove Virat Kohli from India' }))
    await userEvent.click(screen.getByRole('button', { name: 'Remove from team' }))
    expect(put).toHaveBeenCalledWith('/api/players/p1', expect.objectContaining({ currentTeamId: null, jerseyNumber: 18, careerRuns: 12000, displayName: 'Virat Kohli' }))
    expect(put.mock.calls[0]![1]).not.toHaveProperty('id')
  })

  it('adds a free player, or moves one across from another team', async () => {
    get.mockImplementation(async (url: string) => url.includes('teamId=t1')
      ? [player('p1', 'Virat Kohli')]
      : [player('p1', 'Virat Kohli'), player('p2', 'Shubman Gill', { currentTeamId: null, currentTeamName: null }), player('p3', 'Steve Smith', { currentTeamId: 't2', currentTeamName: 'Australia' })])
    put.mockResolvedValue({})
    manage()
    await userEvent.click(await screen.findByRole('button', { name: /Add players/ }))
    const picker = await screen.findByTestId('add-players')
    expect(await within(picker).findByText('Shubman Gill')).toBeInTheDocument()
    expect(within(picker).queryByText('Virat Kohli')).toBeNull()                 // already in the team
    expect(within(picker).getByText(/in Australia/)).toBeInTheDocument()

    await userEvent.click(within(picker).getByRole('button', { name: 'Add Shubman Gill to India' }))
    expect(put).toHaveBeenLastCalledWith('/api/players/p2', expect.objectContaining({ currentTeamId: 't1' }))
    await userEvent.click(within(picker).getByRole('button', { name: 'Add Steve Smith to India' }))
    expect(put).toHaveBeenLastCalledWith('/api/players/p3', expect.objectContaining({ currentTeamId: 't1' }))
  })
})

describe('TeamPlayersList', () => {
  it("asks for only that team's players, lists them with role and shirt number, and opens one on a tap", async () => {
    get.mockResolvedValue([player('p1', 'Virat Kohli', { jerseyNumber: 18, battingStyle: 'Right-hand bat' }), player('p2', 'Jasprit Bumrah', { playerRole: 'Bowler' })])
    const onOpen = vi.fn()
    show(onOpen)
    expect(await screen.findByText('Virat Kohli')).toBeInTheDocument()
    expect(get).toHaveBeenCalledWith(expect.stringContaining('teamId=t1'))
    expect(screen.getByText('Players (2)')).toBeInTheDocument()
    expect(screen.getByText('#18')).toBeInTheDocument()
    expect(screen.getByText('Batter · Right-hand bat')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /Jasprit Bumrah/ }))
    expect(onOpen).toHaveBeenCalledWith(expect.objectContaining({ id: 'p2' }))
  })

  it('says so when the team has no players', async () => {
    get.mockResolvedValue([])
    show()
    expect(await screen.findByText(/No players in this team yet/)).toBeInTheDocument()
  })
})
