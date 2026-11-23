import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { Panel } from './Panel'

const show = () => render(<Panel id="breaks" title="Breaks" badge={<span>ON AIR</span>}><button type="button">Drinks break</button></Panel>)

beforeEach(() => localStorage.clear())   // nothing opened yet (the shared test setup opens every panel for the other tests)

describe('folding side panels', () => {
  it('starts folded (title and badge only), opens with the chevron and folds again', async () => {
    show()
    const head = screen.getByRole('button', { name: /Breaks/ })
    expect(head).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('button', { name: 'Drinks break' })).toBeNull()
    expect(screen.getByText('ON AIR')).toBeInTheDocument()

    await userEvent.click(head)
    expect(head).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('button', { name: 'Drinks break' })).toBeInTheDocument()

    await userEvent.click(head)
    expect(screen.queryByRole('button', { name: 'Drinks break' })).toBeNull()
  })

  it('remembers an opened panel after a reload, and only that one', async () => {
    const first = show()
    await userEvent.click(screen.getByRole('button', { name: /Breaks/ }))
    first.unmount()
    show()
    expect(screen.getByRole('button', { name: /Breaks/ })).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('button', { name: 'Drinks break' })).toBeInTheDocument()
    render(<Panel id="photo" title="Photo pop-up"><p>photo body</p></Panel>)
    expect(screen.queryByText('photo body')).toBeNull()
  })
})
