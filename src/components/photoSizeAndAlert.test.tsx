import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { MatchState } from '../lib/types'
import { BroadcastOverlay } from './overlay/BroadcastOverlay'
import { referenceState } from './overlay/fixtures'
import { AlertBanner } from './overlay/TextGraphics'
import { AlertControl } from './TextGraphicsControl'
import { PhotoPopupControl } from './PhotoPopupControl'

const put = vi.fn()
vi.mock('../lib/api', () => ({ api: { put: (...a: unknown[]) => put(...a), upload: vi.fn() }, errorMessage: (e: unknown) => String(e), uploadImage: vi.fn() }))

const withGraphic = (key: 'Photo' | 'Alert', payload: Record<string, unknown>): MatchState => {
  const s = referenceState(); return { ...s, graphics: { ...s.graphics, [key]: { isVisible: true, payload } } }
}

describe('photo size on the overlay', () => {
  it('full screen fills the whole picture, 3/4 is framed at three quarters, nothing sent stays the small frame', () => {
    const { rerender } = render(<BroadcastOverlay state={withGraphic('Photo', { url: '/uploads/a.jpg', size: 'full', caption: 'Fans' })} />)
    const full = screen.getByTestId('photo-popup'); expect(full).toHaveAttribute('data-size', 'full')
    expect(full.querySelector('figure')).toHaveStyle({ width: '1920px', height: '1080px' })
    expect(screen.getByTestId('photo-main')).toHaveStyle({ objectFit: 'contain' })   // never cropped
    expect(screen.getByTestId('photo-caption')).toHaveTextContent('Fans')

    rerender(<BroadcastOverlay state={withGraphic('Photo', { url: '/uploads/a.jpg', size: 'large' })} />)
    expect(screen.getByTestId('photo-popup')).toHaveAttribute('data-size', 'large')
    expect(screen.getByTestId('photo-popup').querySelector('figure')).toHaveStyle({ width: '1440px', height: '810px' })

    rerender(<BroadcastOverlay state={withGraphic('Photo', { url: '/uploads/a.jpg' })} />)
    expect(screen.getByTestId('photo-popup')).not.toHaveAttribute('data-size')
  })
})

describe('photo backdrop', () => {
  it('dims and blurs everything behind a 3/4 or small photo, and is not needed behind a full-screen one', () => {
    const { rerender } = render(<BroadcastOverlay state={withGraphic('Photo', { url: '/uploads/a.jpg', size: 'large' })} />)
    expect(screen.getByTestId('photo-backdrop')).toHaveStyle({ position: 'absolute' })
    expect(screen.getByTestId('photo-backdrop').getAttribute('style')).toMatch(/blur\(/)
    rerender(<BroadcastOverlay state={withGraphic('Photo', { url: '/uploads/a.jpg', size: 'small' })} />)
    expect(screen.getByTestId('photo-backdrop')).toBeInTheDocument()
    rerender(<BroadcastOverlay state={withGraphic('Photo', { url: '/uploads/a.jpg', size: 'full' })} />)
    expect(screen.queryByTestId('photo-backdrop')).toBeNull()
    rerender(<BroadcastOverlay state={referenceState()} />)
    expect(screen.queryByTestId('photo-backdrop')).toBeNull()
  })
})

describe('photo size control', () => {
  beforeEach(() => { put.mockReset(); put.mockImplementation(async () => referenceState()); localStorage.clear() })
  it('offers full / 3/4 / small, defaults to 3/4 and sends the choice', async () => {
    const s = referenceState()
    s.graphics.Photo = { isVisible: false, payload: { url: '/uploads/a.jpg' } }
    render(<PhotoPopupControl state={s} apply={vi.fn()} />)
    const user = userEvent.setup()
    expect(screen.getByRole('radio', { name: '3/4 screen' })).toBeChecked()
    await user.click(screen.getByRole('radio', { name: 'Full screen' }))
    await user.click(screen.getByRole('button', { name: /show photo/i }))
    await waitFor(() => expect(put).toHaveBeenCalled())
    expect(put.mock.calls[0][1].payload).toMatchObject({ url: '/uploads/a.jpg', size: 'full' })
  })
})

describe('alerts', () => {
  beforeEach(() => { put.mockReset(); put.mockImplementation(async () => referenceState()) })
  it('draws the alert red for a wicket and gold otherwise, and nothing without text', () => {
    const { rerender, container } = render(<AlertBanner state={withGraphic('Alert', { text: 'WICKET ALERT', tone: 'wicket' })} />)
    expect(screen.getByTestId('alert-banner')).toHaveAttribute('data-tone', 'wicket')
    expect(screen.getByTestId('alert-banner')).toHaveTextContent('WICKET ALERT')
    rerender(<AlertBanner state={withGraphic('Alert', { text: 'BIG OVER COMING' })} />)
    expect(screen.getByTestId('alert-banner')).toHaveAttribute('data-tone', 'info')
    rerender(<AlertBanner state={referenceState()} />)
    expect(container).toBeEmptyDOMElement()
  })
  it('one tap sends the wicket alert or the big-over alert, and custom text goes out in capitals', async () => {
    render(<AlertControl state={referenceState()} apply={vi.fn()} />)
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Wicket alert' }))
    await waitFor(() => expect(put).toHaveBeenCalledTimes(1))
    expect(put.mock.calls[0][1]).toEqual({ isVisible: true, payload: { text: 'WICKET ALERT', tone: 'wicket' } })
    await user.click(screen.getByRole('button', { name: 'Big over coming' }))
    await waitFor(() => expect(put).toHaveBeenCalledTimes(2))
    expect(put.mock.calls[1][1].payload).toEqual({ text: 'BIG OVER COMING', tone: 'info' })
    await user.type(screen.getByLabelText('Custom alert text'), 'Hat-trick ball')
    await user.click(screen.getByRole('button', { name: 'Flash' }))
    await waitFor(() => expect(put).toHaveBeenCalledTimes(3))
    expect(put.mock.calls[2][1].payload.text).toBe('HAT-TRICK BALL')
  })
  it('comes off by itself after a few seconds', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    render(<AlertControl state={referenceState()} apply={vi.fn()} />)
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    await user.click(screen.getByRole('button', { name: 'Wicket alert' }))
    await waitFor(() => expect(put).toHaveBeenCalledTimes(1))
    await vi.advanceTimersByTimeAsync(6100)
    await waitFor(() => expect(put).toHaveBeenCalledTimes(2))
    expect(put.mock.calls[1][1]).toEqual({ isVisible: false })
    vi.useRealTimers()
  })
})
