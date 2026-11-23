import type { InningsScorecard, MatchState } from '../../lib/types'

/** The current innings' scorecard (null before an innings starts). */
export function currentCard(state: MatchState): InningsScorecard | null {
  const inn = state.innings
  return inn ? state.scorecard.find((c) => c.inningsNumber === inn.inningsNumber) ?? null : null
}

/** A player's photo, looked up in the two teams' playing XIs. */
export function photoOf(state: MatchState, playerId: string): string | null {
  const all = [...(state.lineups?.home?.players ?? []), ...(state.lineups?.away?.players ?? [])]
  return all.find((p) => p.playerId === playerId)?.photoUrl ?? null
}

export interface LastWicket { playerId: string; name: string; runs: number; balls: number; dismissal: string; photoUrl: string | null; fall: string | null }

/** The batter out most recently in this innings, with his figures, how he was out and his photo; null before the first wicket. */
export function lastWicket(state: MatchState): LastWicket | null {
  const card = currentCard(state)
  if (!card) return null
  // (a partial scorecard must never take the overlay down: every list may be missing)
  const fow = (card.fallOfWickets ?? []).at(-1)
  const outs = (card.batting ?? []).filter((b) => b.status === 'out')
  const line = (fow && outs.filter((b) => b.name === fow.batterName).at(-1)) ?? outs.at(-1)
  if (!line) return null
  return {
    playerId: line.playerId, name: line.name, runs: line.runs, balls: line.balls, dismissal: line.dismissalText,
    photoUrl: photoOf(state, line.playerId), fall: fow && fow.batterName === line.name ? `${fow.score}-${fow.wicketNumber} (${fow.overs})` : null,
  }
}

/**
 * One bottom-bar tile. `value` is the plain text; `main` + `highlight` split it for display (name in white, runs in gold), and
 * `chips` replace it with small badges (4s / 6s).
 */
export interface FooterTile { key: string; label: string; value: string; main?: string; highlight?: string; chips?: { label: string; value: string }[] }

/** The stats footer: last out, next in, last five overs, boundaries (win probability sits next to LIVE), extras. */
export function footerTiles(state: MatchState): FooterTile[] {
  const inn = state.innings
  if (!inn) return []
  const card = currentCard(state)
  const out = lastWicket(state)
  const recent = inn.lastFiveOvers
  const fours = (card?.batting ?? []).reduce((n, b) => n + b.fours, 0)
  const sixes = (card?.batting ?? []).reduce((n, b) => n + b.sixes, 0)
  const tiles: FooterTile[] = [
    { key: 'out', label: 'OUT', value: out ? `${out.name} ${out.runs}` : '—', ...(out ? { main: out.name, highlight: String(out.runs) } : {}) },
    { key: 'next', label: 'YET TO BAT', value: card?.yetToBat?.[0] ?? '—' },
    { key: 'recent', label: recent && recent.overs > 0 && recent.overs < 5 ? `LAST ${recent.overs} ${recent.overs === 1 ? 'OVER' : 'OVERS'}` : 'LAST 5 OVERS', value: recent && recent.overs > 0 ? `${recent.runs}/${recent.wickets}` : '—' },
  ]
  tiles.push({ key: 'boundaries', label: 'BOUNDARIES', value: `4s ${fours} · 6s ${sixes}`, chips: [{ label: '4s', value: String(fours) }, { label: '6s', value: String(sixes) }] }, { key: 'extras', label: 'EXTRAS', value: String(inn.extras) })
  return tiles
}
