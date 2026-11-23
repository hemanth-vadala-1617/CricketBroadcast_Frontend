import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../lib/api', async (orig) => ({
  ...(await orig<typeof import('../lib/api')>()),
  api: { get: vi.fn(async () => [{ id: 'm1', title: 'New Zealand vs India, 1st Test', homeTeamName: 'New Zealand', awayTeamName: 'India', homeShortName: 'NZ', awayShortName: 'IND', tournamentName: 'India tour of New Zealand 2026', status: 'Live' }]) },
}))

import { useAuthStore } from '../store/useAuthStore'
import { DEFAULT_THEME, applyTheme } from '../store/useTheme'
import AppShell from './AppShell'

beforeEach(() => { useAuthStore.setState({ user: { userId: 'u1', email: 'admin@x.com', roles: ['Admin'] } as never }) })

const shell = () => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <MemoryRouter initialEntries={['/admin']}>
      <Routes><Route path="/admin" element={<AppShell />}><Route index element={<p>Dashboard page</p>} /><Route path="matches/:id" element={<p>Match page</p>} /></Route></Routes>
    </MemoryRouter>
  </QueryClientProvider>,
)

describe('admin look', () => {
  it('is light by default and only applies to the admin pages', () => {
    expect(DEFAULT_THEME).toBe('light')
    applyTheme('light', '/admin/matches')
    expect(document.documentElement.classList.contains('admin-look')).toBe(true)
    applyTheme('light', '/scorer/m1')
    expect(document.documentElement.classList.contains('admin-look')).toBe(false)
    applyTheme('light', '/overlay/m1')
    expect(document.documentElement.classList.contains('admin-look')).toBe(false)
  })

  it('names every icon of the slim rail, and marks the page you are on', () => {
    shell()
    const pages = screen.getByRole('navigation', { name: 'Pages' })
    for (const name of ['Dashboard', 'Matches', 'Tournaments', 'Teams', 'Players', 'Venues', 'Match rules', 'Overlay themes'])
      expect(pages.querySelector(`a[aria-label="${name}"]`)).not.toBeNull()
    expect(pages.querySelector('a[aria-label="Dashboard"]')).toHaveAttribute('aria-current', 'page')
  })

  it('opens the search with Ctrl+K and jumps straight to a match', async () => {
    shell()
    await userEvent.keyboard('{Control>}k{/Control}')
    const box = await screen.findByLabelText('Search pages and matches', { selector: 'input' })
    await userEvent.type(box, 'zealand')
    await userEvent.click(await screen.findByRole('button', { name: /New Zealand vs India, 1st Test/ }))
    expect(await screen.findByText('Match page')).toBeInTheDocument()
  })
})
