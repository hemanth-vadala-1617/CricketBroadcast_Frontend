import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowDown, ArrowLeft, ArrowUp, Lock, Plus, Shield, Trash2, Crown } from 'lucide-react'
import { Avatar, Badge, Button, Card, Checkbox, ErrorState, Input, Spinner } from '../../components/ui'
import { api, errorMessage } from '../../lib/api'
import type { MatchState, MatchSummary, Squad, SquadStaff } from '../../lib/types'
import { keys, useMatch, usePlayers } from '../../hooks/queries'
import { toast } from '../../store/useToast'
import { useDebounced } from './adminHooks'
import { MAX_XI, addPlayer, fromSquad, move, removePlayer, setCaptain, setKeeper, toInput, toggleXI, validateSquad, xiCount, type SquadRow } from './squad'

interface PanelProps {
  matchId: string
  team: { id: string; name: string }
  otherTeamName: string
  rows: SquadRow[]
  setRows: (r: SquadRow[]) => void
  staff: SquadStaff[]
  setStaff: (s: SquadStaff[]) => void
  otherIds: Set<string>
  readOnly: boolean
  onSaved: (s: MatchState) => void
}

const STAFF_ROLES = ['Head coach', 'Assistant coach', 'Batting coach', 'Bowling coach', 'Fielding coach', 'Physio', 'Analyst', 'Team manager']

function TeamPanel({ matchId, team, otherTeamName, rows, setRows, staff, setStaff, otherIds, readOnly, onSaved }: PanelProps) {
  const [search, setSearch] = useState('')
  const [onlyTeam, setOnlyTeam] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const players = usePlayers({ teamId: onlyTeam ? team.id : '', search: useDebounced(search) })
  const check = validateSquad(rows)
  const inRows = new Set(rows.map((r) => r.playerId))
  const candidates = (players.data ?? []).filter((p) => !inRows.has(p.id))
  const xi = xiCount(rows)
  const bench = rows.length - xi
  const staffError = staff.some((m) => !m.name.trim() || !m.role.trim()) ? 'Fill in the name and role of every support staff member, or remove the empty row.' : null

  async function save() {
    if (check.errors.length > 0) return setError(check.errors[0]!)
    if (staffError) return setError(staffError)
    setError(null); setSaving(true)
    try {
      onSaved(await api.put<MatchState>(`/api/matches/${matchId}/squad`, { teamId: team.id, players: toInput(rows), staff: staff.map((m) => ({ name: m.name.trim(), role: m.role.trim() })) }))
      toast.success(`${team.name} squad saved.`)
    } catch (e) { setError(errorMessage(e)) } finally { setSaving(false) }
  }

  const renderRow = (r: SquadRow, i: number) => {
    const xiIndex = rows.filter((x, j) => x.isPlayingXI && j <= i).length
    return (
              <li key={r.playerId} className="flex flex-wrap items-center gap-3 px-3 py-2">
                {r.isPlayingXI && <span className="w-6 text-center text-xs font-bold text-slate-400">{xiIndex}</span>}
                <Avatar name={r.name} src={r.photoUrl} size={36} />
                <span className="min-w-0 flex-1 truncate text-sm font-semibold text-slate-800">{r.name}</span>
                {!readOnly && (
                  <div className="flex items-center gap-1">
                    <Checkbox label="XI" checked={r.isPlayingXI} disabled={!r.isPlayingXI && xi >= MAX_XI} onChange={() => setRows(toggleXI(rows, r.playerId))} />
                    <Button size="sm" variant={r.isCaptain ? 'primary' : 'ghost'} disabled={!r.isPlayingXI} aria-pressed={r.isCaptain} aria-label={`Captain: ${r.name}`} title="Captain" onClick={() => setRows(setCaptain(rows, r.playerId))}><Crown className="size-4" /></Button>
                    <Button size="sm" variant={r.isWicketKeeper ? 'primary' : 'ghost'} disabled={!r.isPlayingXI} aria-pressed={r.isWicketKeeper} aria-label={`Wicket-keeper: ${r.name}`} title="Wicket-keeper" onClick={() => setRows(setKeeper(rows, r.playerId))}><Shield className="size-4" /></Button>
                    <Button size="sm" variant="ghost" disabled={!r.isPlayingXI || xiIndex === 1} aria-label={`Move ${r.name} up the batting order`} onClick={() => setRows(move(rows, r.playerId, -1))}><ArrowUp className="size-4" /></Button>
                    <Button size="sm" variant="ghost" disabled={!r.isPlayingXI || xiIndex === xi} aria-label={`Move ${r.name} down the batting order`} onClick={() => setRows(move(rows, r.playerId, 1))}><ArrowDown className="size-4" /></Button>
                    <Button size="sm" variant="ghost" aria-label={`Remove ${r.name}`} onClick={() => setRows(removePlayer(rows, r.playerId))}><Trash2 className="size-4 text-red-600" /></Button>
                  </div>
                )}
                {readOnly && <span className="text-xs text-slate-500">{[r.isCaptain && 'Captain', r.isWicketKeeper && 'Keeper'].filter(Boolean).join(' · ')}</span>}
              </li>
    )
  }

  return (
    <Card className="p-5">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-bold text-slate-900">{team.name}</h2>
        <div className="flex items-center gap-2">
          <Badge tone={xi === MAX_XI ? 'green' : 'amber'}>XI {xi}/{MAX_XI}</Badge>
          <Badge tone="gray">Bench {bench}</Badge>
          <Badge tone="gray">Staff {staff.length}</Badge>
        </div>
      </div>

      <h3 className="mb-2 mt-1 text-center text-sm font-bold uppercase tracking-wide text-slate-700">Playing XI <span className="text-slate-400">({xi})</span></h3>
      {xi === 0 ? <p className="mb-5 rounded-lg bg-slate-50 p-4 text-center text-sm text-slate-500">No players in the XI yet. Add them from the list below.</p> : (
        <ol className="mb-5 divide-y divide-slate-100 rounded-lg border border-slate-200">{rows.map((r, i) => r.isPlayingXI ? renderRow(r, i) : null)}</ol>
      )}

      <h3 className="mb-2 text-center text-sm font-bold uppercase tracking-wide text-slate-700">Bench <span className="text-slate-400">({bench})</span></h3>
      {bench === 0 ? <p className="mb-5 rounded-lg bg-slate-50 p-4 text-center text-sm text-slate-500">No bench players. Anyone added after the 11th, or unticked from the XI, lands here.</p> : (
        <ol className="mb-5 divide-y divide-slate-100 rounded-lg border border-slate-200">{rows.map((r, i) => r.isPlayingXI ? null : renderRow(r, i))}</ol>
      )}

      <div className="mb-5">
        <h3 className="mb-2 text-center text-sm font-bold uppercase tracking-wide text-slate-700">Support staff <span className="text-slate-400">({staff.length})</span></h3>
        {staff.length === 0 && <p className="mb-2 text-xs text-slate-500">{readOnly ? 'No support staff named.' : 'Coach, physio, analyst… add anyone you want on the team sheet.'}</p>}
        <ul className="mb-2 flex flex-col gap-2">
          {staff.map((m, i) => readOnly ? (
            <li key={i} className="text-sm"><span className="font-semibold text-slate-800">{m.name}</span><span className="ml-2 text-xs text-slate-500">{m.role}</span></li>
          ) : (
            <li key={i} className="flex flex-wrap items-center gap-2">
              <Input aria-label={`Support staff ${i + 1} name`} placeholder="Name" maxLength={100} className="min-w-40 flex-1" value={m.name} onChange={(e) => setStaff(staff.map((x, j) => j === i ? { ...x, name: e.target.value } : x))} />
              <Input aria-label={`Support staff ${i + 1} role`} placeholder="Role" list="staff-roles" maxLength={60} className="w-44" value={m.role} onChange={(e) => setStaff(staff.map((x, j) => j === i ? { ...x, role: e.target.value } : x))} />
              <Button size="sm" variant="ghost" aria-label={`Remove support staff ${i + 1}`} onClick={() => setStaff(staff.filter((_, j) => j !== i))}><Trash2 className="size-4 text-red-600" /></Button>
            </li>
          ))}
        </ul>
        {!readOnly && staff.length < 15 && <Button size="sm" variant="secondary" onClick={() => setStaff([...staff, { name: '', role: '' }])}><Plus className="size-4" aria-hidden />Add support staff</Button>}
        <datalist id="staff-roles">{STAFF_ROLES.map((r) => <option key={r} value={r} />)}</datalist>
      </div>

      {!readOnly && (
        <>
          <div className="mb-2 flex flex-wrap items-center gap-3">
            <Input aria-label="Search players to add" type="search" placeholder="Search players to add…" className="min-w-48 flex-1" value={search} onChange={(e) => setSearch(e.target.value)} />
            <Checkbox label={`Only ${team.name} players`} checked={onlyTeam} onChange={(e) => setOnlyTeam(e.target.checked)} />
          </div>
          <div className="mb-4 max-h-48 overflow-y-auto rounded-lg border border-slate-200">
            {players.isLoading ? <Spinner /> : players.error ? <ErrorState message={errorMessage(players.error)} onRetry={() => void players.refetch()} />
              : candidates.length === 0 ? <p className="p-3 text-sm text-slate-500">{onlyTeam ? 'No more players for this team. Untick the box to search everyone.' : 'No matching players.'}</p>
                : candidates.map((p) => {
                  const taken = otherIds.has(p.id)
                  return (
                    <div key={p.id} className="flex items-center gap-2 border-b border-slate-100 px-3 py-1.5 last:border-0">
                      <Avatar name={p.displayName} src={p.photoUrl} size={24} />
                      <span className="flex-1 truncate text-sm">{p.displayName}<span className="ml-2 text-xs text-slate-400">{p.currentTeamName ?? ''}</span></span>
                      {taken ? <span className="text-xs text-amber-700">In {otherTeamName} squad</span>
                        : <Button size="sm" variant="secondary" aria-label={`Add ${p.displayName}`} onClick={() => setRows(addPlayer(rows, { playerId: p.id, name: p.displayName, photoUrl: p.photoUrl }))}><Plus className="size-4" aria-hidden />Add</Button>}
                    </div>
                  )
                })}
          </div>
          {check.errors.length > 0 && rows.length > 0 && <p role="alert" className="mb-2 text-sm text-red-600">{check.errors[0]}</p>}
          {check.warnings.length > 0 && check.errors.length === 0 && <p className="mb-2 text-xs text-amber-700">{check.warnings.join(' ')}</p>}
          {error && <p role="alert" className="mb-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          <Button loading={saving} disabled={check.errors.length > 0} onClick={() => void save()}>Save {team.name} squad</Button>
        </>
      )}
    </Card>
  )
}

/** The toss and the start now happen in the scorer console (the overlay plays the coin toss), so setup ends with a link there. */
function NextUp({ match, state }: { match: MatchSummary; state: MatchState }) {
  const a = state.actions
  const started = !['Scheduled', 'TossCompleted'].includes(state.status)
  return (
    <Card className="p-5" data-testid="setup-next">
      <h2 className="mb-1 text-lg font-bold text-slate-900">Toss & start</h2>
      {state.tossText && <p className="mb-2 text-sm font-semibold text-emerald-700">{state.tossText}</p>}
      <p className="mb-3 text-sm text-slate-500">
        {started ? 'The match is under way.'
          : a.canRecordToss || a.canStartMatch ? 'Squads are ready. Record the toss and start the match from the scorer console; the overlay plays the coin toss.'
            : 'Save a playing XI (at least 2 players) for both teams, then record the toss in the scorer console.'}
      </p>
      {(started || a.canRecordToss || a.canStartMatch) && (
        <Link to={`/scorer/${match.id}`} className="inline-flex items-center rounded-xl bg-brand px-6 py-3 text-base font-bold text-white hover:bg-brand-dark">Open scorer console</Link>
      )}
    </Card>
  )
}

function SetupBody({ match, squads, initialState }: { match: MatchSummary; squads: Squad[]; initialState: MatchState }) {
  const qc = useQueryClient()
  const stateKey = [...keys.matches, 'state', match.id]
  const squadKey = [...keys.matches, 'squads', match.id]
  const state = useQuery({ queryKey: stateKey, queryFn: () => api.get<MatchState>(`/api/matches/${match.id}/state`), initialData: initialState }).data
  const initial = (teamId: string) => fromSquad(squads.find((s) => s.teamId === teamId)?.players ?? [])
  const [home, setHome] = useState<SquadRow[]>(() => initial(match.homeTeamId))
  const [away, setAway] = useState<SquadRow[]>(() => initial(match.awayTeamId))
  const initialStaff = (teamId: string) => squads.find((x) => x.teamId === teamId)?.staff ?? []
  const [homeStaff, setHomeStaff] = useState<SquadStaff[]>(() => initialStaff(match.homeTeamId))
  const [awayStaff, setAwayStaff] = useState<SquadStaff[]>(() => initialStaff(match.awayTeamId))
  const locked = !['Scheduled', 'TossCompleted'].includes(state.status)

  function onState(s: MatchState) {
    qc.setQueryData(stateKey, s)
    void qc.invalidateQueries({ queryKey: squadKey })
    void qc.invalidateQueries({ queryKey: keys.matches })
  }

  return (
    <>
      {locked && (
        <div role="status" className="mb-4 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          <Lock className="size-4" aria-hidden />The match has started, so the squads are locked.
        </div>
      )}
      <div className="grid gap-4 xl:grid-cols-2">
        <TeamPanel matchId={match.id} team={{ id: match.homeTeamId, name: match.homeTeamName }} otherTeamName={match.awayTeamName} rows={home} setRows={setHome} staff={homeStaff} setStaff={setHomeStaff} otherIds={new Set(away.map((r) => r.playerId))} readOnly={locked} onSaved={onState} />
        <TeamPanel matchId={match.id} team={{ id: match.awayTeamId, name: match.awayTeamName }} otherTeamName={match.homeTeamName} rows={away} setRows={setAway} staff={awayStaff} setStaff={setAwayStaff} otherIds={new Set(home.map((r) => r.playerId))} readOnly={locked} onSaved={onState} />
      </div>
      <div className="mt-4"><NextUp match={match} state={state} /></div>
    </>
  )
}

export default function MatchSetupPage() {
  const { matchId } = useParams()
  const match = useMatch(matchId)
  const squads = useQuery({ queryKey: [...keys.matches, 'squads', matchId], queryFn: () => api.get<Squad[]>(`/api/matches/${matchId}/squads`), enabled: !!matchId })
  const state = useQuery({ queryKey: [...keys.matches, 'state', matchId], queryFn: () => api.get<MatchState>(`/api/matches/${matchId}/state`), enabled: !!matchId })

  const error = match.error ?? squads.error ?? state.error
  return (
    <>
      <Link to={`/admin/matches/${matchId}`} className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-slate-500 hover:text-slate-800"><ArrowLeft className="size-4" aria-hidden />Back to match</Link>
      <h1 className="mb-1 text-2xl font-bold text-slate-900">{match.data ? `${match.data.homeTeamName} vs ${match.data.awayTeamName}` : 'Match setup'}</h1>
      <p className="mb-6 text-sm text-slate-500">Pick the playing XI (up to {MAX_XI}), the bench and the support staff for each side. The toss is recorded in the scorer console.</p>
      {error ? <ErrorState message={errorMessage(error)} onRetry={() => { void match.refetch(); void squads.refetch(); void state.refetch() }} />
        : !match.data || !squads.data || !state.data ? <Spinner page />
          : <SetupBody match={match.data} squads={squads.data} initialState={state.data} />}
    </>
  )
}
