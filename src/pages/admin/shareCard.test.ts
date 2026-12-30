import { describe, expect, it } from 'vitest'
import { limitedOversState } from '../../components/overlay/fixtures'
import { FORMATS, buildCardSvg, topPerformers } from './shareCard'

const o = { format: 'thumbnail' as const, score: true, result: true, performers: true, channel: true, sponsors: true, extra: 'Watch <live>', channelName: 'Cricket Live', sponsorNames: ['Pepsi', 'Tata'] }
const s = { ...limitedOversState(), resultText: 'AUS won by 5 runs' }

describe('share card', () => {
  it('draws only what is ticked, and escapes text', () => {
    const full = buildCardSvg(s, o)
    expect(full).toContain('AUS won by 5 runs'); expect(full).toContain('Watch &lt;live&gt;'); expect(full).toContain('Pepsi'); expect(full).toContain('Cricket Live')
    const bare = buildCardSvg(s, { ...o, result: false, performers: false, sponsors: false, channel: false, extra: '' })
    expect(bare).not.toContain('AUS won by 5 runs'); expect(bare).not.toContain('TOP BATTER'); expect(bare).not.toContain('Pepsi'); expect(bare).not.toContain('Cricket Live')
  })
  it('uses each format size', () => {
    for (const f of Object.keys(FORMATS) as (keyof typeof FORMATS)[]) expect(buildCardSvg(s, { ...o, format: f })).toContain(`width="${FORMATS[f].w}" height="${FORMATS[f].h}"`)
  })
  it('picks the top batter and bowler', () => {
    const bat = (name: string, runs: number, balls: number) => ({ name, runs, balls })
    const bowl = (name: string, wickets: number, runs: number) => ({ name, wickets, runs, overs: '4' })
    const st = { ...s, scorecard: [{ batting: [bat('A', 40, 30), bat('B', 40, 25), bat('C', 10, 5)], bowling: [bowl('X', 2, 30), bowl('Y', 2, 20)] }] } as never
    expect(topPerformers(st)).toEqual({ bat: { name: 'B', line: '40 (25)' }, bowl: { name: 'Y', line: '2/20' } })
    expect(topPerformers({ ...s, scorecard: [] })).toEqual({ bat: null, bowl: null })
  })
})
