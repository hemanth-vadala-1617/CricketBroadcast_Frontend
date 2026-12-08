import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ChannelBrandingControl } from './ChannelBrandingControl'

const put = vi.fn(async (_url: string, body: unknown) => body)
const get = vi.fn(async () => ({ logoUrl: '/uploads/old.png', channelName: 'Old name' }))
vi.mock('../lib/api', () => ({ api: { get: () => get(), put: (u: string, b: unknown) => put(u, b) }, errorMessage: (e: unknown) => String(e) }))

describe('channel branding control', () => {
  it('loads the current logo and watermark, and saves the new text', async () => {
    render(<ChannelBrandingControl />)
    const user = userEvent.setup()
    const box = screen.getByLabelText('Watermark text')
    await waitFor(() => expect(box).toHaveValue('Old name'))
    await user.clear(box)
    await user.type(box, 'Stumps TV')
    await user.click(screen.getByRole('button', { name: 'Save branding' }))
    await waitFor(() => expect(put).toHaveBeenCalledWith('/api/branding', { logoUrl: '/uploads/old.png', channelName: 'Stumps TV' }))
  })
})
