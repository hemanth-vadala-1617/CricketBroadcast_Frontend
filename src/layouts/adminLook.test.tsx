import { render, screen, within } from '@testing-library/react'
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

  it('lists the pages by name in labelled sections, and marks the page you are on', async () => {
    localStorage.removeItem('nav.collapsed')
    shell()
    const pages = screen.getByRole('navigation', { name: 'Pages' })
    for (const section of ['Main', 'Matchday', 'Master', 'Settings']) expect(within(pages).getByRole('button', { name: section })).toBeInTheDocument()
    for (const name of ['Dashboard', 'Matches', 'Tournaments', 'Teams', 'Players', 'Venues', 'Match rules', 'Overlay themes'])
      expect(within(pages).getByRole('link', { name })).toBeInTheDocument()
    expect(within(pages).getByRole('link', { name: 'Dashboard' })).toHaveAttribute('aria-current', 'page')
    // a section folds away with its chevron, and opens again
    await userEvent.click(within(pages).getByRole('button', { name: 'Master' }))
    expect(within(pages).queryByRole('link', { name: 'Teams' })).toBeNull()
    await userEvent.click(within(pages).getByRole('button', { name: 'Master' }))
    expect(within(pages).getByRole('link', { name: 'Teams' })).toBeInTheDocument()
  })

  it('shows the live match on air with a button to its console, and a LIVE count on Matches', async () => {
    shell()
    const onAir = await screen.findByTestId('on-air')
    expect(onAir).toHaveTextContent('On air')
    expect(within(onAir).getByRole('link', { name: 'Open console' })).toHaveAttribute('href', '/scorer/m1')
    expect(await screen.findByTitle('1 live')).toHaveTextContent('1 LIVE')
  })

  it('opens the account menu from the user row, with settings, theme and sign out', async () => {
    shell()
    await userEvent.click(screen.getByRole('button', { name: 'Account' }))
    const menu = screen.getByRole('menu', { name: 'Account' })
    expect(within(menu).getByRole('menuitem', { name: 'Account settings' })).toHaveAttribute('href', '/admin/account')
    expect(within(menu).getByRole('radio', { name: /Dark/ })).toBeInTheDocument()
    expect(within(menu).getByRole('menuitem', { name: 'Sign out' })).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('menu')).toBeNull()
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
