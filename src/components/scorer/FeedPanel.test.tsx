import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { FeedSettings } from './FeedPanel'

const get = vi.fn(); const put = vi.fn(); const post = vi.fn()
vi.mock('../../lib/api', async (orig) => ({
  ...(await orig<typeof import('../../lib/api')>()),
  api: { get: (...a: unknown[]) => get(...a), put: (...a: unknown[]) => put(...a), post: (...a: unknown[]) => post(...a) },
}))

import { FeedPanel } from './FeedPanel'

const settings = (over: Partial<FeedSettings> = {}): FeedSettings => ({
  provider: 'CricketData.org', feedMatchId: 'm1', autoSync: false, autoSyncMinutes: 3, lastSyncAt: null, status: null,
  hasApiKey: true, keyFromConfiguration: false, ...over,
})
const show = (apply = vi.fn()) => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><FeedPanel matchId="x1" apply={apply} /></QueryClientProvider>,
)

beforeEach(() => { get.mockReset(); put.mockReset(); post.mockReset() })

describe('data feed panel', () => {
  it('asks for the API key first and saves it without auto-sync', async () => {
    get.mockResolvedValue(settings({ hasApiKey: false, feedMatchId: null }))
    put.mockResolvedValue(settings({ feedMatchId: null }))
    show()
    await userEvent.type(await screen.findByLabelText('CricketData.org API key'), ' abc123 ')
    await userEvent.click(screen.getByRole('button', { name: /Save/ }))
    expect(put).toHaveBeenCalledWith('/api/feed/match/x1', { feedMatchId: null, autoSync: false, apiKey: 'abc123' })
  })

  it('lets the scorer pick the match from the current matches', async () => {
    get.mockImplementation(async (url: string) => url.includes('current-matches')
      ? { matches: [{ id: 'm9', name: 'India vs Australia, 1st ODI', status: 'Live', teams: [] }], hitsToday: 1, hitsLimit: 100 }
      : settings({ feedMatchId: null }))
    put.mockResolvedValue(settings({ feedMatchId: 'm9' }))
    show()
    await userEvent.click(await screen.findByRole('button', { name: /Find current matches/ }))
    await userEvent.selectOptions(await screen.findByLabelText('Data feed match'), 'm9')
    expect(put).toHaveBeenCalledWith('/api/feed/match/x1', { feedMatchId: 'm9', autoSync: false })
  })

  it('syncs the score (1 request) or the full scorecard (10) on demand and hands the new state to the console', async () => {
    get.mockResolvedValue(settings())
    const state = { matchId: 'x1', version: 9 }
    post.mockResolvedValue({ state, feed: settings({ status: 'Synced score of India Inning 1 · 5/100 requests today', lastSyncAt: new Date().toISOString() }), unmatched: [] })
    const apply = vi.fn()
    show(apply)
    await userEvent.click(await screen.findByRole('button', { name: /Sync score/ }))
    expect(post).toHaveBeenLastCalledWith('/api/feed/match/x1/sync')
    expect(apply).toHaveBeenCalledWith(state)
    expect(await screen.findByText(/5\/100 requests today/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /Full scorecard/ }))
    expect(post).toHaveBeenLastCalledWith('/api/feed/match/x1/sync?full=true')
  })

  it('switches auto-sync on and off', async () => {
    get.mockResolvedValue(settings())
    put.mockResolvedValue(settings({ autoSync: true }))
    show()
    const toggle = await screen.findByRole('switch', { name: 'Auto-sync' })
    expect(toggle).toHaveAttribute('aria-checked', 'false')
    await userEvent.click(toggle)
    expect(put).toHaveBeenCalledWith('/api/feed/match/x1', { feedMatchId: 'm1', autoSync: true })
    expect(await screen.findByRole('switch', { name: 'Auto-sync' })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByText(/AUTO · 3 min/)).toBeInTheDocument()
  })
})
