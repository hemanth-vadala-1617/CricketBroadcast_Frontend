import { useState } from 'react'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { GraphicKey, MatchState } from '../../lib/types'
import { QuickBar } from './QuickBar'
import { ScenePanel } from './ScenePanel'
import { DEFAULT_PINS, DEFAULT_SCENES, loadScenes, type Scene } from './scenes'

const gfx = (on: GraphicKey[]): MatchState['graphics'] =>
  new Proxy({}, { get: (_t, k: string) => ({ isVisible: on.includes(k as GraphicKey), payload: null }) }) as MatchState['graphics']

beforeEach(() => localStorage.clear())
const tileOf = (name: string) => screen.getAllByText(name).map((e) => e.closest('li')).find((l): l is HTMLLIElement => !!l)!

function Panel({ on, onPlay = () => {} }: { on: GraphicKey[]; onPlay?: (s: Scene) => void }) {
  const [scenes, setScenes] = useState<Scene[]>(DEFAULT_SCENES)
  return <ScenePanel graphics={gfx(on)} scenes={scenes} setScenes={setScenes} busy={false} onPlay={onPlay} />
}

describe('scene panel', () => {
  it('lists the scenes with their shortcut, and plays the one you tap', () => {
    const onPlay = vi.fn()
    render(<Panel on={[]} onPlay={onPlay} />)
    const tile = tileOf('Powerplay')
    expect(within(tile).getByText('Shift+2')).toBeInTheDocument()
    fireEvent.click(within(tile).getByRole('button', { name: 'Go on air' }))
    expect(onPlay).toHaveBeenCalledWith(expect.objectContaining({ id: 'pp' }))
  })
  it('marks the scene that is on air and disables its button', () => {
    render(<Panel on={['Scorebug', 'BatterCards', 'BowlerCard', 'Partnership']} />)
    const tile = tileOf('Powerplay')
    expect(within(tile).getByText('ON AIR')).toBeInTheDocument()
    expect(within(tile).getByRole('button', { name: 'Showing now' })).toBeDisabled()
  })
  it('saves the current look as a new scene that survives a reload', () => {
    render(<Panel on={['Scorebug', 'Poll']} />)
    fireEvent.click(screen.getByRole('button', { name: 'Save current look as a scene' }))
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Quiz' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save scene' }))
    expect(tileOf('Quiz')).toBeInTheDocument()
    expect(loadScenes().find((s) => s.name === 'Quiz')?.graphics).toEqual(['Scorebug', 'Poll'])
  })
  it('moves a shortcut to the scene that takes it', () => {
    render(<Panel on={[]} />)
    fireEvent.click(screen.getByRole('button', { name: 'Edit scene Break' }))
    fireEvent.change(screen.getByLabelText('Shortcut'), { target: { value: '2' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save scene' }))
    const saved = loadScenes()
    expect(saved.find((s) => s.id === 'break')?.key).toBe(2)
    expect(saved.find((s) => s.id === 'pp')?.key).toBeNull()
  })
  it('cannot save a scene with no graphics', () => {
    render(<Panel on={[]} />)
    fireEvent.click(screen.getByRole('button', { name: 'New scene' }))
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Empty' } })
    expect(screen.getByRole('button', { name: 'Save scene' })).toBeDisabled()
  })
})

describe('quick show bar', () => {
  it('shows each pinned graphic with its key, marks the live ones and toggles on tap', () => {
    const onToggle = vi.fn()
    render(<QuickBar graphics={gfx(['Scorebug'])} pins={DEFAULT_PINS} setPins={() => {}} onToggle={onToggle} />)
    expect(screen.getByRole('button', { name: /Scorebug/ })).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(screen.getByRole('button', { name: /Partnership/ }))
    expect(onToggle).toHaveBeenCalledWith('Partnership')
  })
  it('lets you change a pinned key and remembers it', () => {
    const setPins = vi.fn()
    render(<QuickBar graphics={gfx([])} pins={DEFAULT_PINS} setPins={setPins} onToggle={() => {}} />)
    fireEvent.click(screen.getByRole('button', { name: 'Change pinned graphics' }))
    fireEvent.change(screen.getByLabelText('Key 5'), { target: { value: 'PitchMap' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(setPins).toHaveBeenCalledWith(expect.arrayContaining(['PitchMap']))
    expect(JSON.parse(localStorage.getItem('cs.pins.v1')!)[4]).toBe('PitchMap')
  })
})
