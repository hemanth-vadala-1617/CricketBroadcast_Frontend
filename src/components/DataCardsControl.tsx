import { useState } from 'react'
import type { MatchState } from '../lib/types'
import { summaryPlayers } from '../lib/matchSummary'
import { Badge, Button } from './ui'
import { useAir } from './AudienceControls'

/** Cards drawn from the scoring data: head to head, worm with win probability, scorecard with fall of wickets, match summary. */
export function DataCardsControl({ state, apply }: { state: MatchState; apply: (s: MatchState) => void }) {
  const h2h = useAir(state, apply, 'HeadToHead', 'Head to head')
  const worm = useAir(state, apply, 'WinWorm', 'Worm and win probability')
  const card = useAir(state, apply, 'ScorecardFow', 'Scorecard')
  const sum = useAir(state, apply, 'MatchSummary', 'Match summary')
  const inn = state.innings
  const [batter, setBatter] = useState(''); const [bowler, setBowler] = useState('')
  const [innings, setInnings] = useState(''); const [pom, setPom] = useState('')

  const batters = [...new Map([...(inn?.matchups ?? []).map((m) => [m.batterId, m.batterName] as const), ...state.actions.battingXI.map((p) => [p.id, p.name] as const)]).entries()]
  const bowlers = [...new Map([...(inn?.matchups ?? []).map((m) => [m.bowlerId, m.bowlerName] as const), ...state.actions.fieldingXI.map((p) => [p.id, p.name] as const)]).entries()]
  const players = summaryPlayers(state)

  const row = (name: string, air: ReturnType<typeof useAir>, payload: unknown, extra: React.ReactNode, disabled: boolean) => (
    <div className="flex flex-wrap items-center gap-2" data-testid={`data-${name}`}>
      <span className="min-w-44 text-sm font-semibold text-slate-700">{name}</span>
      {extra}
      <Button size="sm" variant="success" disabled={disabled} loading={air.busy === 'show'} onClick={() => void air.show(payload)} aria-label={`Show ${name}`}>{air.onAir ? 'Update' : 'Show'}</Button>
      <Button size="sm" variant="danger" disabled={!air.onAir} loading={air.busy === 'hide'} onClick={() => void air.hide()} aria-label={`Hide ${name}`}>Hide</Button>
      {air.onAir && <Badge tone="green">ON AIR</Badge>}
    </div>
  )
  const select = (aria: string, value: string, set: (v: string) => void, first: string, opts: [string, string][]) => (
    <select aria-label={aria} value={value} onChange={(e) => set(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-900">
      <option value="">{first}</option>{opts.map(([id, n]) => <option key={id} value={id}>{n}</option>)}
    </select>
  )
  const pick = (k: string, v: string) => (v ? { [k]: v } : {})
  return (
    <div className="flex flex-col gap-3" data-testid="data-cards-control">
      <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500">Data cards</h2>
      {row('Head to head', h2h, { ...pick('batterId', batter), ...pick('bowlerId', bowler) },
        <>{select('Head to head batter', batter, setBatter, 'Batter on strike', batters)}{select('Head to head bowler', bowler, setBowler, 'Current bowler', bowlers)}</>, !inn)}
      {row('Worm and win probability', worm, {}, null, (state.overComparison ?? []).length === 0)}
      {row('Scorecard and fall of wickets', card, innings ? { inningsNumber: Number(innings) } : {},
        select('Scorecard innings', innings, setInnings, 'Innings in play', state.scorecard.map((s) => [String(s.inningsNumber), `Innings ${s.inningsNumber} · ${s.battingTeam.shortName}`])), state.scorecard.length === 0)}
      {row('Match summary', sum, pom ? { playerOfMatchId: pom } : {},
        select('Player of the match', pom, setPom, 'Player of the match: automatic', players.map((p) => [p.playerId, `${p.name} (${p.teamShort})`])), state.scorecard.length === 0)}
      <p className="text-xs text-slate-500">The win estimate appears for the side chasing in a limited-overs match. Otherwise the worm shows the win figures you set yourself, if any.</p>
    </div>
  )
}
