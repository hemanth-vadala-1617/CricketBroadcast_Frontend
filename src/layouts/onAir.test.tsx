import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { MatchState, MatchSummary } from '../lib/types'
import { noteChanges, pickOnAir, type LiveMatch } from './onAir'

const match = (id: string, home: string, away: string, status = 'Live') => ({ id, title: `${home} vs ${away}`, homeShortName: home, awayShortName: away, status }) as unknown as MatchSummary
const state = (version: number, shortName: string, runs: number, wickets: number, overs: string) => ({ version, innings: { battingTeam: { shortName }, runs, wickets, overs } }) as unknown as MatchState
const live = (id: string, runs: number, overs: string): LiveMatch => ({ match: match(id, 'IND', 'AUS'), state: state(1, 'IND', runs, 0, overs) })

const replies: Record<string, unknown> = {}
vi.mock('../lib/api', async (orig) => ({ ...(await orig<typeof import('../lib/api')>()), api: { get: vi.fn(async (url: string) => replies[url]) } }))
import { OnAirChip } from './OnAirChip'

beforeEach(() => { localStorage.clear(); for (const k of Object.keys(replies)) delete replies[k] })

describe('which live match the top bar shows', () => {
  it('does not count the first look at a match as a change, and notes a later one', () => {
    const first = noteChanges({}, [{ id: 'a', version: 5 }], 100)
    expect(first).toEqual({ a: { version: 5, at: 0 } })
    expect(noteChanges(first, [{ id: 'a', version: 5 }], 200)).toBe(first)
    expect(noteChanges(first, [{ id: 'a', version: 6 }], 300)).toEqual({ a: { version: 6, at: 300 } })
  })

  it('prefers the match scored last, then one under way over one still on 0/0', () => {
    const list = [live('new', 0, '0.0'), live('a', 134, '46.0'), live('b', 132, '4.4')]
    expect(pickOnAir(list, {})?.match.id).toBe('a')
    expect(pickOnAir(list, { a: { version: 1, at: 10 }, b: { version: 9, at: 20 } })?.match.id).toBe('b')
    expect(pickOnAir([], {})).toBeNull()
    const test = live('test', 134, '46.0')
    test.state.isTest = true
    expect(pickOnAir([test, live('t20', 132, '4.4')], {})?.match.id).toBe('t20')
  })

  const chip = () => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><MemoryRouter><OnAirChip /></MemoryRouter></QueryClientProvider>)

  it('shows one score that links to its match', async () => {
    replies['/api/matches'] = [match('m1', 'AUS', 'IND'), match('m2', 'IND', 'AUS'), match('m3', 'AUS', 'ENG', 'Completed')]
    replies['/api/matches/m1/state'] = state(1, 'AUS', 0, 0, '0.0')
    replies['/api/matches/m2/state'] = state(8, 'IND', 132, 4, '4.4')
    chip()
    expect(await screen.findByText('IND 132/4')).toBeInTheDocument()
    expect(screen.getAllByRole('link')).toHaveLength(1)
    expect(screen.getByTestId('on-air')).toHaveAttribute('href', '/admin/matches/m2')
  })

  it('shows nothing when no match is live', async () => {
    replies['/api/matches'] = [match('m3', 'AUS', 'ENG', 'Completed')]
    chip()
    await new Promise((r) => setTimeout(r, 30))
    expect(screen.queryByTestId('on-air')).toBeNull()
  })
})
