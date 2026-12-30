import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { WELCOME_MS, WelcomeSplash } from './WelcomeSplash'
import { useWelcome } from '../store/useWelcome'
import { greetingName, nameFromEmail, useAuthStore } from '../store/useAuthStore'

beforeEach(() => { useWelcome.getState().hide() })
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); useWelcome.getState().hide(); useAuthStore.getState().logout() })

describe('welcome splash', () => {
  it('shows nothing until someone signs in', () => {
    render(<WelcomeSplash />)
    expect(screen.queryByTestId('welcome-splash')).toBeNull()
  })
  it('greets the person by name with their initials, then goes away on its own', () => {
    vi.useFakeTimers()
    render(<WelcomeSplash />)
    act(() => useWelcome.getState().show('Gnana Nikhil'))
    expect(screen.getByRole('status')).toHaveTextContent('Welcome back, Gnana Nikhil')
    expect(screen.getByText('GN')).toBeInTheDocument()
    act(() => { vi.advanceTimersByTime(WELCOME_MS - 1) })
    expect(screen.getByTestId('welcome-splash')).toBeInTheDocument()
    act(() => { vi.advanceTimersByTime(2) })
    expect(screen.queryByTestId('welcome-splash')).toBeNull()
  })
  it('can be skipped with a click or a key', async () => {
    const user = userEvent.setup()
    render(<WelcomeSplash />)
    act(() => useWelcome.getState().show('Gnana Nikhil'))
    await user.click(screen.getByTestId('welcome-splash'))
    expect(screen.queryByTestId('welcome-splash')).toBeNull()
    act(() => useWelcome.getState().show('Gnana Nikhil'))
    await user.keyboard('{Escape}')
    expect(screen.queryByTestId('welcome-splash')).toBeNull()
  })
  it('stays only a moment when the person asked for reduced motion', () => {
    vi.useFakeTimers()
    document.documentElement.classList.add('reduce-motion')
    try {
      render(<WelcomeSplash />)
      act(() => useWelcome.getState().show('Gnana Nikhil'))
      act(() => { vi.advanceTimersByTime(1200) })
      expect(screen.queryByTestId('welcome-splash')).toBeNull()
    } finally { document.documentElement.classList.remove('reduce-motion') }
  })
})

describe('the name used in the greeting', () => {
  it('is made from the e-mail when the server has none saved', () => {
    expect(nameFromEmail('gnana.nikhil@example.com')).toBe('Gnana Nikhil')
    expect(nameFromEmail('SCORER_one-two@x.io')).toBe('Scorer One Two')
    expect(greetingName({ userId: '1', email: 'admin@cricketstream.com', roles: [] })).toBe('Admin')
  })
  it('prefers the saved name', () => {
    expect(greetingName({ userId: '1', email: 'a@b.c', roles: [], displayName: ' Gnana Nikhil ' })).toBe('Gnana Nikhil')
  })
  it('signing in starts the welcome with that name, and restoring a saved session does not', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ token: 't', refreshToken: 'r', userId: 'u1', email: 'a@b.c', roles: ['Admin'], displayName: 'Gnana Nikhil' }), { status: 200 })))
    await useAuthStore.getState().login('a@b.c', 'pw')
    expect(useWelcome.getState().name).toBe('Gnana Nikhil')
    useWelcome.getState().hide()
    useAuthStore.getState().adopt({ token: 't2', refreshToken: 'r2', user: { userId: 'u1', email: 'a@b.c', roles: ['Admin'] } })
    expect(useWelcome.getState().name).toBeNull()
  })
})
