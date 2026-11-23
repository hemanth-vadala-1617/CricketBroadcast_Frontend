import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const get = vi.fn(); const put = vi.fn(); const post = vi.fn()
vi.mock('../../lib/api', async (orig) => ({
  ...(await orig<typeof import('../../lib/api')>()),
  api: { get: (...a: unknown[]) => get(...a), put: (...a: unknown[]) => put(...a), post: (...a: unknown[]) => post(...a) },
}))

import FeedImportModal from './FeedImportModal'

const show = (onImported = vi.fn()) => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><FeedImportModal onClose={vi.fn()} onImported={onImported} /></QueryClientProvider>,
)

function routes(hasApiKey = true) {
  get.mockImplementation(async (url: string) => {
    if (url === '/api/feed/key') return { hasApiKey, keyFromConfiguration: false }
    if (url.startsWith('/api/tournaments')) return [{ id: 't1', name: 'India tour of New Zealand 2026' }]
    if (url.startsWith('/api/match-rules')) return [{ id: 'r1', name: 'Test (5 days)' }]
    if (url === '/api/feed/current-matches') return { matches: [
      { id: 'f1', name: 'New Zealand vs India, 1st Test, India tour of New Zealand 2026', status: 'Day 3', teams: ['New Zealand', 'India'] },
      { id: 'f2', name: 'Otago vs Canterbury, 3rd Match, Plunket Shield', status: 'Day 3', teams: ['Otago', 'Canterbury'] },
    ] }
    throw new Error('unexpected ' + url)
  })
}

beforeEach(() => { get.mockReset(); put.mockReset(); post.mockReset() })

describe('import a match from the data feed', () => {
  it('asks for the API key when none is saved', async () => {
    routes(false)
    put.mockResolvedValue({ hasApiKey: true })
    show()
    await userEvent.type(await screen.findByLabelText('CricketData.org API key'), 'abc')
    await userEvent.click(screen.getByRole('button', { name: /Save key/ }))
    expect(put).toHaveBeenCalledWith('/api/feed/key', { apiKey: 'abc' })
  })

  it('lists the feed matches, finds one by team, and imports it into the chosen series', async () => {
    routes()
    const result = { match: { id: 'm9', title: 'New Zealand vs India, 1st Test' }, createdTeams: [], createdPlayers: ['Tom Latham'], reusedPlayers: 21, playingXiKnown: true, notes: [] }
    post.mockResolvedValue(result)
    const onImported = vi.fn()
    show(onImported)
    await userEvent.click(await screen.findByRole('button', { name: /Find current matches/ }))
    await userEvent.type(await screen.findByPlaceholderText(/Search by team/), 'india')
    expect(screen.queryByText(/Otago vs Canterbury/)).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: /New Zealand vs India, 1st Test/ }))
    const importButton = screen.getByRole('button', { name: /Import match/ })
    expect(importButton).toBeDisabled()                                   // the series is still to choose
    await userEvent.selectOptions(screen.getByLabelText('Tournament / series'), 't1')
    await userEvent.click(importButton)
    expect(post).toHaveBeenCalledWith('/api/feed/import', { feedMatchId: 'f1', tournamentId: 't1', matchRulesId: null })
    expect(onImported).toHaveBeenCalledWith(result)
  })
})
