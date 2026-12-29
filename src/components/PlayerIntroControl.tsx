import { useState } from 'react'
import type { MatchState } from '../lib/types'
import { Badge, Button } from './ui'
import { useAir } from './AudienceControls'

const sel = 'rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-900'

/** Introduces one player of a playing XI on air (photo, career figures, strengths and weaknesses); Previous and Next walk down the batting order. */
export function PlayerIntroControl({ state, apply }: { state: MatchState; apply: (s: MatchState) => void }) {
  const air = useAir(state, apply, 'PlayerIntro', 'Player spotlight')
  const teams = [state.lineups.home, state.lineups.away].filter((l) => l.players.length > 0)
  const [teamId, setTeamId] = useState('')
  const [playerId, setPlayerId] = useState('')
  const lineup = teams.find((l) => l.team.id === teamId) ?? teams[0]
  if (!lineup) {
    return (
      <div data-testid="intro-control">
        <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500">Player spotlight</h2>
        <p className="mt-2 text-sm text-slate-500">Set the playing XIs first, then you can introduce each player here.</p>
      </div>
    )
  }
  const airId = air.onAir ? state.graphics.PlayerIntro?.payload?.playerId : undefined
  const current = lineup.players.find((p) => p.playerId === (playerId || (typeof airId === 'string' ? airId : ''))) ?? lineup.players[0]!
  const at = lineup.players.indexOf(current)
  const go = (p: (typeof lineup.players)[number]) => { setPlayerId(p.playerId); if (air.onAir) void air.show({ playerId: p.playerId }) }
  const traits = (current.strengths?.length ?? 0) + (current.weaknesses?.length ?? 0)

  return (
    <div className="flex flex-col gap-3" data-testid="intro-control">
      <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-slate-500">Player spotlight<Badge tone={air.onAir ? 'green' : 'gray'}>{air.onAir ? 'ON AIR' : 'off'}</Badge></h2>
      <div className="flex flex-wrap items-center gap-2">
        <select aria-label="Intro team" value={lineup.team.id} onChange={(e) => { setTeamId(e.target.value); setPlayerId('') }} className={sel}>
          {teams.map((l) => <option key={l.team.id} value={l.team.id}>{l.team.shortName}</option>)}
        </select>
        <select aria-label="Intro player" value={current.playerId} onChange={(e) => go(lineup.players.find((p) => p.playerId === e.target.value)!)} className={sel}>
          {lineup.players.map((p, i) => <option key={p.playerId} value={p.playerId}>{i + 1}. {p.displayName}</option>)}
        </select>
        <Button size="sm" variant="secondary" disabled={at <= 0} onClick={() => go(lineup.players[at - 1]!)}>Previous</Button>
        <Button size="sm" variant="secondary" disabled={at >= lineup.players.length - 1} onClick={() => go(lineup.players[at + 1]!)}>Next</Button>
      </div>
      {traits === 0 && <p className="text-xs text-amber-700">{current.displayName} has no strengths or weaknesses yet. Add them on the Players page.</p>}
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="success" loading={air.busy === 'show'} onClick={() => void air.show({ playerId: current.playerId })} aria-label="Show Player spotlight">Show spotlight</Button>
        <Button size="sm" variant="danger" disabled={!air.onAir} loading={air.busy === 'hide'} onClick={() => void air.hide()} aria-label="Hide Player spotlight">Hide</Button>
      </div>
    </div>
  )
}
