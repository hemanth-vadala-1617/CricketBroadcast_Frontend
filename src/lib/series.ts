import type { MatchFormat } from './types'

const ordinal = (n: number) => ((n % 100) >= 11 && (n % 100) <= 13 ? `${n}th` : ({ 1: `${n}st`, 2: `${n}nd`, 3: `${n}rd` } as Record<number, string>)[n % 10] ?? `${n}th`)
const NAME: Record<string, string> = { TEST: 'Test', ODI: 'ODI', T20: 'T20' }

export interface PlannedMatch { number: number; format: MatchFormat; label: string }

/** The matches of a series in playing order: the Tests, then the ODIs, then the T20s. "2nd ODI" counts the ODIs only. */
export function seriesPlan(tests: number, odis: number, t20s: number): PlannedMatch[] {
  const out: PlannedMatch[] = []
  const add = (format: MatchFormat, count: number) => {
    for (let i = 1; i <= Math.max(0, count); i++) out.push({ number: out.length + 1, format, label: `${ordinal(i)} ${NAME[format]}` })
  }
  add('TEST', tests); add('ODI', odis); add('T20', t20s)
  return out
}

/** "2 Tests · 3 ODIs · 1 T20", or "5 matches" for a one-format series. */
export function seriesSummary(t: { seriesMatches: number | null; seriesTests?: number | null; seriesOdis?: number | null; seriesT20s?: number | null }): string {
  const part = (n: number | null | undefined, one: string, many: string) => (n && n > 0 ? `${n} ${n === 1 ? one : many}` : null)
  const mixed = [part(t.seriesTests, 'Test', 'Tests'), part(t.seriesOdis, 'ODI', 'ODIs'), part(t.seriesT20s, 'T20', 'T20s')].filter(Boolean)
  return mixed.length ? mixed.join(' · ') : `${t.seriesMatches ?? '?'} matches`
}

/** Where an older one-format series puts its matches when it is opened in the three-counter form. */
export function legacyCounts(format: MatchFormat, matches: number | null): { tests: number; odis: number; t20s: number } {
  const n = matches ?? 3
  return format === 'TEST' ? { tests: n, odis: 0, t20s: 0 } : format === 'T20' ? { tests: 0, odis: 0, t20s: n } : { tests: 0, odis: n, t20s: 0 }
}
