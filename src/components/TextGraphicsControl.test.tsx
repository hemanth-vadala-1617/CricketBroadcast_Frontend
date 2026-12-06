import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { referenceState } from './overlay/fixtures'
import { PitchReportControl, SubscriberControl, PITCH_PRESETS } from './TextGraphicsControl'

const put = vi.fn()
vi.mock('../lib/api', () => ({ api: { put: (...a: unknown[]) => put(...a) }, errorMessage: (e: unknown) => String(e) }))

describe('producer text controls', () => {
  beforeEach(() => { put.mockReset(); put.mockImplementation(async () => referenceState()); localStorage.clear() })

  it('a pitch preset fills the box, can be edited, and goes on air with the typed text', async () => {
    const apply = vi.fn()
    render(<PitchReportControl state={referenceState()} apply={apply} />)
    const user = userEvent.setup()
    expect(screen.getByRole('button', { name: /^show$/i })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: PITCH_PRESETS[0] }))
    const box = screen.getByLabelText('Pitch conditions')
    expect(box).toHaveValue(PITCH_PRESETS[0])
    await user.type(box, ' today')
    await user.click(screen.getByRole('button', { name: /^show$/i }))
    await waitFor(() => expect(put).toHaveBeenCalled())
    expect(put.mock.calls[0][0]).toBe(`/api/graphics/match/${referenceState().matchId}/PitchReport`)
    expect(put.mock.calls[0][1]).toEqual({ isVisible: true, payload: { text: `${PITCH_PRESETS[0]} today` } })
    expect(apply).toHaveBeenCalled()
  })

  it('a pitch can be typed from scratch', async () => {
    render(<PitchReportControl state={referenceState()} apply={vi.fn()} />)
    const user = userEvent.setup()
    await user.type(screen.getByLabelText('Pitch conditions'), 'Cracks showing')
    await user.click(screen.getByRole('button', { name: /^show$/i }))
    await waitFor(() => expect(put.mock.calls[0][1].payload.text).toBe('Cracks showing'))
  })

  it('a subscriber name is sent, remembered as a quick pick, and shown for a few seconds only', async () => {
    render(<SubscriberControl state={referenceState()} apply={vi.fn()} />)
    const user = userEvent.setup()
    await user.type(screen.getByLabelText('Subscriber name'), 'Ravi Kumar')
    await user.click(screen.getByRole('button', { name: /show for 8 s/i }))
    await waitFor(() => expect(put).toHaveBeenCalledTimes(1))
    expect(put.mock.calls[0][1]).toEqual({ isVisible: true, payload: { text: 'Ravi Kumar' } })
    expect(await screen.findByRole('button', { name: 'Ravi Kumar' })).toBeInTheDocument()
    expect(JSON.parse(localStorage.getItem('cs.subscribers')!)).toEqual(['Ravi Kumar'])
  })
})
