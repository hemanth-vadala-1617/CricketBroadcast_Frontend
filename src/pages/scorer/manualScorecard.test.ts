import { describe, expect, it } from 'vitest'
import { ballsToOvers, draftProblems, followTotals, oversToBalls, toRequest, type Draft } from './manualScorecard'

const base = (): Draft => ({
  runs: 50, wickets: 1, overs: '6.2', extras: 3,
  batters: [
    { playerId: 'a', name: 'A', runs: 20, balls: 15, fours: 2, sixes: 0, out: true, outOnBall: true, dismissalText: 'b X' },
    { playerId: 'b', name: 'B', runs: 17, balls: 12, fours: 1, sixes: 1, out: false, outOnBall: false, dismissalText: '' },
    { playerId: 'c', name: 'C', runs: 10, balls: 11, fours: 0, sixes: 0, out: false, outOnBall: false, dismissalText: '' },
  ],
  bowlers: [{ playerId: 'x', name: 'X', overs: '3.2', maidens: 0, runs: 25, wickets: 1 }],
  strikerId: 'b', nonStrikerId: 'c', bowlerId: 'x',
})

describe('overs', () => {
  it('converts both ways and refuses impossible balls', () => {
    expect(oversToBalls('12.3', 6)).toBe(75)
    expect(oversToBalls('12', 6)).toBe(72)
    expect(oversToBalls('12.6', 6)).toBeNull()
    expect(oversToBalls('abc', 6)).toBeNull()
    expect(ballsToOvers(75, 6)).toBe('12.3')
  })
})

describe('keeping the total in step', () => {
  it('moves the total, wickets and overs with the lines until the scorer types them', () => {
    const o = base()
    const d = { ...o, batters: o.batters.map((b) => (b.playerId === 'b' ? { ...b, runs: 21 } : b.playerId === 'c' ? { ...b, out: true } : b)),
      bowlers: [{ ...o.bowlers[0]!, overs: '4.0' }] }
    const f = followTotals(o, d, { runs: false, wickets: false, overs: false }, 6)
    expect(f.runs).toBe(54)
    expect(f.wickets).toBe(2)
    expect(f.overs).toBe('7.0')

    const pinned = followTotals(o, { ...d, runs: 99 }, { runs: true, wickets: false, overs: false }, 6)
    expect(pinned.runs).toBe(99)
  })
})

describe('the request', () => {
  it('sends only what changed, and never an out flag for a batter out on a ball', () => {
    const o = base()
    const d = { ...o, batters: o.batters.map((b) => (b.playerId === 'c' ? { ...b, out: true, dismissalText: ' c Y b X ' } : b)), strikerId: 'b' }
    const r = toRequest(o, d, ' late start ')
    expect(r.batters).toEqual([{ playerId: 'c', runs: 10, balls: 11, fours: 0, sixes: 0, out: true, dismissalText: 'c Y b X' }])
    expect(r.bowlers).toEqual([])
    expect(r.strikerId).toBeNull()
    expect(r.reason).toBe('late start')

    const r2 = toRequest(o, { ...o, batters: o.batters.map((b) => (b.playerId === 'a' ? { ...b, runs: 22 } : b)) }, '')
    expect(r2.batters[0]).not.toHaveProperty('out')
  })
  it('flags figures the server would refuse', () => {
    const o = base()
    expect(draftProblems(o, 6)).toEqual([])
    expect(draftProblems({ ...o, overs: '6.7' }, 6)).toHaveLength(1)
    expect(draftProblems({ ...o, batters: [{ ...o.batters[1]!, runs: 5, sixes: 1 }] }, 6)).toHaveLength(1)
    expect(draftProblems({ ...o, nonStrikerId: 'b' }, 6)).toHaveLength(1)
  })
})
