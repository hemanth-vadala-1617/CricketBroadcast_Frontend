import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { limitedOversState } from '../../components/overlay/fixtures'
import type { MatchState } from '../../lib/types'
import { LibraryPanel } from './LibraryPanel'
import { NotesPanel } from './NotesPanel'
import { QueuePanel } from './QueuePanel'
import { cleanLibrary, sponsorsFromNames } from './library'
import { milestoneWatch } from './notes'

beforeEach(() => localStorage.clear())
afterEach(() => vi.useRealTimers())

const withInnings = (patch: Record<string, unknown>): MatchState => { const s = limitedOversState(); return { ...s, innings: { ...s.innings!, ...patch } } as MatchState }

describe('milestone watch', () => {
  it('finds a batter, bowler, team and partnership about to reach something', () => {
    const s = limitedOversState()
    const inn = s.innings!
    const w = milestoneWatch({ ...s, innings: { ...inn, runs: 94, partnership: { runs: 46, balls: 20 }, striker: { ...inn.striker!, runs: 47 }, nonStriker: { ...inn.nonStriker!, runs: 12 }, bowler: { ...inn.bowler!, wickets: 2 } } })
    expect(w.map((x) => x.id)).toEqual(expect.arrayContaining(['bat-' + inn.striker!.playerId, 'bowl-' + inn.bowler!.playerId, 'team', 'ps']))
    expect(w.find((x) => x.id === 'team')).toMatchObject({ togo: 6 })
    expect(w[0].togo).toBeLessThanOrEqual(w[w.length - 1].togo)
    expect(w.find((x) => x.id === 'bat-' + inn.nonStriker!.playerId)).toBeUndefined()
  })
  it('is empty when nothing is close or no innings is in progress', () => {
    expect(milestoneWatch({ ...limitedOversState(), innings: null })).toEqual([])
  })
})

describe('producer notes', () => {
  it('keeps the text per match in this browser and can clear it', () => {
    const s = limitedOversState()
    const { unmount } = render(<NotesPanel state={s} />)
    fireEvent.change(screen.getByLabelText('Producer notes'), { target: { value: 'Thank the sponsor' } })
    unmount()
    render(<NotesPanel state={s} />)
    expect(screen.getByLabelText('Producer notes')).toHaveValue('Thank the sponsor')
    expect(screen.getByText(/NEVER ON AIR/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }))
    expect(screen.getByLabelText('Producer notes')).toHaveValue('')
  })
  it('lists what is close, using the live score', () => {
    render(<NotesPanel state={withInnings({ runs: 95 })} />)
    expect(within(screen.getByTestId('milestone-watch')).getAllByRole('listitem').length).toBeGreaterThan(0)
  })
})

describe('graphics queue', () => {
  it('plays the next card, hides it after its time and starts the following one', async () => {
    vi.useFakeTimers()
    const calls: string[] = []
    const show = vi.fn(async (k: string) => { calls.push('show ' + k); return true })
    const hide = vi.fn(async (k: string) => { calls.push('hide ' + k) })
    render(<QueuePanel show={show as never} hide={hide as never} />)
    fireEvent.change(screen.getByLabelText('Graphic to add'), { target: { value: 'Partnership' } }); fireEvent.click(screen.getByRole('button', { name: 'Add to queue' }))
    fireEvent.change(screen.getByLabelText('Graphic to add'), { target: { value: 'WagonWheel' } }); fireEvent.click(screen.getByRole('button', { name: 'Add to queue' }))
    fireEvent.change(screen.getByLabelText('Show Partnership for'), { target: { value: '5' } })
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Play next card' })) })
    expect(calls).toEqual(['show Partnership'])
    expect(screen.getByTestId('queue-running')).toHaveTextContent('Hides in 5 s')
    await act(async () => { await vi.advanceTimersByTimeAsync(5500) })
    expect(calls).toEqual(['show Partnership', 'hide Partnership', 'show WagonWheel'])
  })
  it('keeps a card in the queue when it cannot be shown', async () => {
    const show = vi.fn(async () => false)
    render(<QueuePanel show={show} hide={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Add to queue' }))
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Play next card' })) })
    expect(screen.queryByTestId('queue-running')).toBeNull()
    expect(screen.getByText('1 waiting')).toBeInTheDocument()
  })
  it('hide now takes it down and stops the timer', async () => {
    const hide = vi.fn(async () => {})
    render(<QueuePanel show={async () => true} hide={hide} />)
    fireEvent.click(screen.getByRole('button', { name: 'Add to queue' }))
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Play next card' })) })
    fireEvent.click(screen.getByRole('button', { name: 'Hide now' }))
    expect(hide).toHaveBeenCalledWith('Partnership')
    expect(screen.queryByTestId('queue-running')).toBeNull()
  })
})

describe('library', () => {
  it('saves a sponsor set and shows it with its sponsors', () => {
    const onShow = vi.fn()
    render(<LibraryPanel onShow={onShow} />)
    fireEvent.change(screen.getByLabelText('Set name'), { target: { value: 'Title sponsors' } })
    fireEvent.change(screen.getByLabelText('Sponsors'), { target: { value: 'Pepsi, Tata' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save set' }))
    fireEvent.click(screen.getByRole('button', { name: 'Show' }))
    expect(onShow).toHaveBeenCalledWith('Sponsors', { heading: '', items: [{ name: 'Pepsi', logoUrl: null }, { name: 'Tata', logoUrl: null }] }, 'Title sponsors')
  })
  it('saves a banner and a shoutout, and they are still there after a reload', () => {
    const onShow = vi.fn()
    const { unmount } = render(<LibraryPanel onShow={onShow} />)
    fireEvent.click(screen.getByRole('tab', { name: 'Banners' }))
    fireEvent.change(screen.getByLabelText('Banner text'), { target: { value: 'Happy Diwali' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save banner' }))
    fireEvent.click(screen.getByRole('tab', { name: 'Shoutouts' }))
    fireEvent.change(screen.getByLabelText('Shown as'), { target: { value: 'Cricket Live' } })
    fireEvent.change(screen.getByLabelText('Message'), { target: { value: 'Please subscribe' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save shoutout' }))
    unmount()
    render(<LibraryPanel onShow={onShow} />)
    fireEvent.click(screen.getByRole('tab', { name: 'Shoutouts' }))
    fireEvent.click(screen.getByRole('button', { name: 'Show' }))
    expect(onShow).toHaveBeenCalledWith('ChatShoutout', { name: 'Cricket Live', message: 'Please subscribe' }, 'Shoutout')
    fireEvent.click(screen.getByRole('tab', { name: 'Banners' }))
    expect(screen.getByText('Happy Diwali')).toBeInTheDocument()
  })
  it('drops damaged entries and splits sponsor names', () => {
    expect(cleanLibrary({ sponsors: [{ id: 'a', name: 'X', items: [] }, 5], banners: [{ id: 'b', text: '' }], shoutouts: [{ id: 'c', name: 'N', message: 'M' }] })).toEqual({ sponsors: [], banners: [], shoutouts: [{ id: 'c', name: 'N', message: 'M' }] })
    expect(cleanLibrary(null)).toEqual({ sponsors: [], banners: [], shoutouts: [] })
    expect(sponsorsFromNames(' A , ,B,')).toEqual([{ name: 'A', logoUrl: null }, { name: 'B', logoUrl: null }])
  })
})
