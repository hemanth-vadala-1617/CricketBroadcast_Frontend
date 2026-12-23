import type { InningsScorecard, MatchState, TeamLite } from './types'

export interface SummaryPlayer { playerId: string; name: string; teamShort: string; bat: string | null; bowl: string | null; score: number }
export interface SummaryTile { kind: 'bat' | 'bowl'; team: TeamLite; name: string; figures: string; detail: string }
export interface MatchSummary {
  headline: string
  seriesText: string | null
  teams: { team: TeamLite; text: string; overs: string }[]
  playerOfMatch: SummaryPlayer | null
  tiles: SummaryTile[]
}

const real = (s: InningsScorecard) => !s.isSuperOver

/** What each side scored: "188/6" for one innings, "198 & 220/4" for two. */
function teamScores(state: MatchState) {
  const sides = [state.homeTeam, state.awayTeam]
  return sides.map((team) => {
    const inn = state.scorecard.filter((s) => real(s) && s.battingTeam.id === team.id)
    const text = inn.map((s, i) => (s.wickets >= 10 && i < inn.length - 1 ? `${s.runs}` : `${s.runs}/${s.wickets}`)).join(' & ')
    return { team, text: text || '–', overs: inn.length ? inn[inn.length - 1].overs : '' }
  })
}

/** Everyone who batted or bowled, with a rough "impact" score (a run is 1, a wicket is 25) for choosing the player of the match. */
export function summaryPlayers(state: MatchState): SummaryPlayer[] {
  const acc = new Map<string, { name: string; teamShort: string; runs: number; balls: number; out: boolean; batted: boolean; wkts: number; conceded: number; bowled: boolean }>()
  const get = (id: string, name: string, teamShort: string) => {
    let p = acc.get(id)
    if (!p) { p = { name, teamShort, runs: 0, balls: 0, out: true, batted: false, wkts: 0, conceded: 0, bowled: false }; acc.set(id, p) }
    return p
  }
  for (const s of state.scorecard.filter(real)) {
    const batShort = s.battingTeam.shortName
    const bowlShort = s.battingTeam.id === state.homeTeam.id ? state.awayTeam.shortName : state.homeTeam.shortName
    for (const b of s.batting) {
      const p = get(b.playerId, b.name, batShort)
      p.runs += b.runs; p.balls += b.balls; p.batted = true; p.out = b.status !== 'not out' && b.status !== 'batting'
    }
    for (const w of s.bowling) { const p = get(w.playerId, w.name, bowlShort); p.wkts += w.wickets; p.conceded += w.runs; p.bowled = true }
  }
  return [...acc.entries()].map(([playerId, p]) => ({
    playerId, name: p.name, teamShort: p.teamShort, score: p.runs + 25 * p.wkts,
    bat: p.batted ? `${p.runs}${p.out ? '' : '*'} (${p.balls})` : null,
    bowl: p.bowled ? `${p.wkts}/${p.conceded}` : null,
  }))
}

/** The side that won, read from the result text ("India won by 5 wickets"), or null for a tie, draw or no result. */
function winnerOf(state: MatchState): TeamLite | null {
  const t = state.resultText?.toLowerCase() ?? ''
  if (!t.includes('won')) return null
  return [state.homeTeam, state.awayTeam].find((x) => t.includes(x.name.toLowerCase()) || t.startsWith(x.shortName.toLowerCase() + ' ')) ?? null
}

/** The player of the match the producer picked, else the best performer of the winning side (of everyone when nobody won). */
export function playerOfMatch(state: MatchState, pickedId?: string | null): SummaryPlayer | null {
  const all = summaryPlayers(state)
  const picked = pickedId ? all.find((p) => p.playerId === pickedId) : null
  if (picked) return picked
  const win = winnerOf(state)
  const pool = win ? all.filter((p) => p.teamShort === win.shortName) : all
  return [...(pool.length ? pool : all)].sort((a, b) => b.score - a.score)[0] ?? null
}

export function buildSummary(state: MatchState, pickedId?: string | null): MatchSummary {
  const real0 = state.scorecard.filter(real)
  const tiles: SummaryTile[] = []
  for (const team of [state.homeTeam, state.awayTeam]) {
    const best = real0.filter((s) => s.battingTeam.id === team.id).flatMap((s) => s.batting).sort((a, b) => b.runs - a.runs || a.balls - b.balls)[0]
    if (best && (best.runs > 0 || best.balls > 0)) tiles.push({ kind: 'bat', team, name: best.name, figures: `${best.runs}${best.status === 'not out' ? '*' : ''} (${best.balls})`, detail: `${best.fours} fours · ${best.sixes} sixes` })
  }
  for (const team of [state.homeTeam, state.awayTeam]) {
    // a side's bowlers bowl in the innings the OTHER side batted
    const best = real0.filter((s) => s.battingTeam.id !== team.id).flatMap((s) => s.bowling).sort((a, b) => b.wickets - a.wickets || a.runs - b.runs)[0]
    if (best) tiles.push({ kind: 'bowl', team, name: best.name, figures: `${best.wickets} / ${best.runs}`, detail: `${best.overs} overs · economy ${best.economy.toFixed(2)}` })
  }
  return {
    headline: state.resultText ?? 'MATCH RESULT',
    seriesText: state.series?.scoreText ?? null,
    teams: teamScores(state),
    playerOfMatch: playerOfMatch(state, pickedId),
    tiles,
  }
}

export const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()
