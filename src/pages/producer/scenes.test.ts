import { beforeEach, describe, expect, it } from 'vitest'
import type { GraphicKey, MatchState } from '../../lib/types'
import { DEFAULT_PINS, DEFAULT_SCENES, activeScene, loadPins, loadScenes, parseHotkey, planClear, planScene, saveScenes, showStep, type Scene } from './scenes'

const gfx = (on: Partial<Record<GraphicKey, Record<string, unknown> | true>>): MatchState['graphics'] =>
  new Proxy({}, { get: (_t, k: string) => (on[k as GraphicKey] ? { isVisible: true, payload: on[k as GraphicKey] === true ? null : on[k as GraphicKey] } : { isVisible: false, payload: null }) }) as MatchState['graphics']
const scene = (graphics: GraphicKey[], hideOthers = true): Scene => ({ id: 's', name: 'S', graphics, hideOthers, key: 1 })
const key = (code: string, extra = {}) => ({ code, shiftKey: false, ctrlKey: false, altKey: false, metaKey: false, ...extra })

beforeEach(() => localStorage.clear())

describe('planScene', () => {
  it('shows what is missing and hides the rest, leaving what is already right alone', () => {
    const { steps, skipped } = planScene(scene(['Scorebug', 'Partnership']), gfx({ Scorebug: true, Timeline: true }))
    expect(steps).toEqual([{ key: 'Timeline', isVisible: false }, { key: 'Partnership', isVisible: true }])
    expect(skipped).toEqual([])
  })
  it('keeps the other graphics when the scene does not hide them', () => {
    expect(planScene(scene(['Partnership'], false), gfx({ Timeline: true })).steps).toEqual([{ key: 'Partnership', isVisible: true }])
  })
  it('never touches cards outside the scene list, such as a photo or an alert', () => {
    expect(planScene(scene(['Scorebug']), gfx({ Photo: true, Alert: true, Scorebug: true })).steps).toEqual([])
  })
  it('reuses the typed poll, and skips one that was never set up instead of failing', () => {
    expect(planScene(scene(['Poll']), gfx({})).skipped).toEqual(['Poll'])
    const withPoll = planScene(scene(['Poll']), { ...gfx({}), Poll: { isVisible: false, payload: { question: 'Who wins?' } } } as MatchState['graphics'])
    expect(withPoll.steps).toEqual([{ key: 'Poll', isVisible: true, payload: { question: 'Who wins?' } }])
  })
})

describe('other helpers', () => {
  it('clear hides everything but the scorebug', () => {
    expect(planClear(gfx({ Scorebug: true, Poll: { a: 1 }, Partnership: true, Photo: true }))).toEqual([{ key: 'Partnership', isVisible: false }, { key: 'Poll', isVisible: false }])
  })
  it('knows which scene is on air', () => {
    const s = DEFAULT_SCENES.find((x) => x.id === 'pp')!
    expect(activeScene(DEFAULT_SCENES, gfx({ Scorebug: true, BatterCards: true, BowlerCard: true, Partnership: true }))?.id).toBe('pp')
    expect(activeScene(DEFAULT_SCENES, gfx({ Scorebug: true, BatterCards: true, BowlerCard: true, Partnership: true, Timeline: true }))).toBeNull()
    expect(s.graphics).toContain('Scorebug')
  })
  it('a plain graphic needs no payload', () => { expect(showStep('Timeline', gfx({}))).toEqual({ key: 'Timeline', isVisible: true }) })
})

describe('hotkeys', () => {
  it('maps digits to pins and Shift+digits 1 to 6 to scenes', () => {
    expect(parseHotkey(key('Digit3'), false)).toEqual({ type: 'pin', index: 2 })
    expect(parseHotkey(key('Digit2', { shiftKey: true }), false)).toEqual({ type: 'scene', number: 2 })
    expect(parseHotkey(key('Digit8', { shiftKey: true }), false)).toBeNull()
  })
  it('H clears, Space hides the newest', () => {
    expect(parseHotkey(key('KeyH'), false)).toEqual({ type: 'clear' })
    expect(parseHotkey(key('Space'), false)).toEqual({ type: 'newest' })
  })
  it('does nothing while typing, or with Ctrl, Alt or Cmd held', () => {
    expect(parseHotkey(key('Digit1'), true)).toBeNull()
    for (const m of ['ctrlKey', 'altKey', 'metaKey']) expect(parseHotkey(key('Digit1', { [m]: true }), false)).toBeNull()
  })
})

describe('saved scenes and pins', () => {
  it('start with the defaults, round-trip, and survive damaged data', () => {
    expect(loadScenes()).toEqual(DEFAULT_SCENES)
    expect(loadPins()).toEqual(DEFAULT_PINS)
    const mine = [scene(['Scorebug'])]
    saveScenes(mine)
    expect(loadScenes()).toEqual(mine)
    localStorage.setItem('cs.scenes.v1', '{nope'); localStorage.setItem('cs.pins.v1', '["x"]')
    expect(loadScenes()).toEqual(DEFAULT_SCENES)
    expect(loadPins()).toEqual(DEFAULT_PINS)
  })
  it('drops unknown graphics from a saved scene', () => {
    localStorage.setItem('cs.scenes.v1', JSON.stringify([{ id: 'a', name: 'A', graphics: ['Scorebug', 'Nope'], hideOthers: true, key: 9 }]))
    expect(loadScenes()).toEqual([{ id: 'a', name: 'A', graphics: ['Scorebug'], hideOthers: true, key: null }])
  })
})

describe('one big card at a time', () => {
  it('keeps only the first big card of a scene', () => {
    const { steps } = planScene(scene(['Scorebug', 'MatchSummary', 'Poll', 'Timeline']), gfx({}))
    expect(steps.map((s) => s.key)).toEqual(['Scorebug', 'MatchSummary', 'Timeline'])
  })
  it('takes a different big card down even when the scene does not hide the rest', () => {
    const s = { ...scene(['Scorebug', 'WagonWheel']), hideOthers: false }
    const { steps } = planScene(s, gfx({ Scorebug: true, FullScorecard: true, Sponsors: true }))
    expect(steps).toEqual([{ key: 'FullScorecard', isVisible: false }, { key: 'WagonWheel', isVisible: true }])
  })
  it('counts a scene with two big cards as on air once its first one is', () => {
    const sc = scene(['Scorebug', 'MatchSummary', 'Poll'])
    expect(activeScene([sc], gfx({ Scorebug: true, MatchSummary: true }))).toBe(sc)
  })
})
