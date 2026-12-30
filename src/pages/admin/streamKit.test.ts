import { describe, expect, it } from 'vitest'
import { streamChecklist } from './streamKit'

describe('stream checklist', () => {
  it('marks each step from the match and the browser', () => {
    const none = streamChecklist({ squadSize: 0, tossDone: false, logoSet: false, soundTested: false, connected: false })
    expect(none.every((c) => !c.ok)).toBe(true)
    const all = streamChecklist({ squadSize: 22, tossDone: true, logoSet: true, soundTested: true, connected: true })
    expect(all.every((c) => c.ok)).toBe(true)
    expect(all.map((c) => c.id)).toEqual(['squads', 'toss', 'logo', 'sound', 'live'])
  })
  it('needs at least four players before the squads count as picked, and offers fixes for logo and sound', () => {
    const c = streamChecklist({ squadSize: 3, tossDone: true, logoSet: false, soundTested: false, connected: true })
    expect(c.find((x) => x.id === 'squads')!.ok).toBe(false)
    expect(c.filter((x) => x.action).map((x) => x.action)).toEqual(['logo', 'sound'])
  })
})
