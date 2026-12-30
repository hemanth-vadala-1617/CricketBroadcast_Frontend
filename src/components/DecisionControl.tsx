import { useMemo, useState } from 'react'
import { api, errorMessage } from '../lib/api'
import type { DecisionReview, MatchState } from '../lib/types'
import { usePlayers } from '../hooks/queries'
import { toast } from '../store/useToast'
import { Badge, Button } from './ui'
import { useAir } from './AudienceControls'

const KINDS = ['LBW', 'Caught behind', 'Run out', 'Stumping', 'Other']
const OUTCOMES: [string, string][] = [['Overturned', 'Overturned: review kept'], ['Upheld', 'Upheld: review lost'], ["Umpire's call", "Umpire's call: review kept"]]
const SUB_KINDS: [string, string][] = [['Impact', 'Impact player'], ['Concussion', 'Concussion substitute'], ['Fielder', 'Substitute fielder']]

const sel = 'rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-900'

/** Decision reviews (DRS) and substitutions (Impact player, concussion, substitute fielder), run by the scorer or producer. */
export function DecisionControl({ state, apply }: { state: MatchState; apply: (s: MatchState) => void }) {
  const reviewAir = useAir(state, apply, 'Review', 'Review')
  const impactAir = useAir(state, apply, 'ImpactPlayer', 'Impact player')
  const players = usePlayers({})
  const [busy, setBusy] = useState(false)
  const base = `/api/matches/${state.matchId}`
  const run = async (fn: () => Promise<MatchState>, ok: string) => {
    setBusy(true)
    try { apply(await fn()); toast.success(ok) } catch (e) { toast.error(errorMessage(e)) } finally { setBusy(false) }
  }

  // ---- review ----
  const cur = state.reviews?.current ?? null
  const open: DecisionReview | null = cur && !cur.isDecided ? cur : null
  const [team, setTeam] = useState(''); const [kind, setKind] = useState('LBW'); const [batter, setBatter] = useState('')
  const [call, setCall] = useState('Out'); const [outcome, setOutcome] = useState('Upheld')
  const teams = [state.homeTeam, state.awayTeam]
  const reviewTeam = team || state.innings?.bowlingTeam.id || state.homeTeam.id
  const batters = [...state.lineups.home.players, ...state.lineups.away.players]
  const live = ['Live', 'InningsBreak', 'Paused', 'RainDelay'].includes(state.status)

  // ---- substitution ----
  const [subTeam, setSubTeam] = useState(''); const [subKind, setSubKind] = useState('Impact'); const [outId, setOutId] = useState(''); const [inId, setInId] = useState('')
  const sTeam = subTeam || state.innings?.battingTeam.id || state.homeTeam.id
  const lineup = sTeam === state.lineups.home.team.id ? state.lineups.home : state.lineups.away
  const bench = lineup.bench ?? []
  // Any of the XI can go off, in the middle of an over too: a batter at the crease is replaced there (his runs stay on the card) and a bowler's balls are bowled by the newcomer.
  const role = (id: string) => (id === state.innings?.striker?.playerId || id === state.innings?.nonStriker?.playerId ? ' · batting' : id === state.innings?.bowler?.playerId ? ' · bowling' : '')
  const xi = lineup.players
  const inSquad = new Set([...state.lineups.home.players, ...state.lineups.away.players, ...state.lineups.home.bench ?? [], ...state.lineups.away.bench ?? []].map((p) => p.playerId))
  const others = useMemo(() => (players.data ?? []).filter((p) => p.isActive && !inSquad.has(p.id)), [players.data, inSquad])
  const impactLeft = state.substitutions?.impact.find((t) => t.teamId === sTeam)?.left
  const lastSub = state.substitutions?.items[0]

  return (
    <div className="flex flex-col gap-4" data-testid="decision-control">
      <div className="flex flex-col gap-3" data-testid="review-control">
        <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-slate-500">Decision review (DRS)<Badge tone={reviewAir.onAir ? 'green' : 'gray'}>{reviewAir.onAir ? 'ON AIR' : 'off'}</Badge></h2>
        <div className="flex flex-wrap gap-2 text-sm text-slate-600">
          {(state.reviews?.teams ?? []).map((t) => <Badge key={t.teamId} tone={t.left === 0 ? 'red' : 'blue'}>{t.shortName}: {t.left} of {t.total} left</Badge>)}
        </div>
        {open ? (
          <div className="flex flex-col gap-2" data-testid="review-open">
            <p className="text-sm font-semibold text-slate-800">{open.teamShortName} review · {open.kind}{open.batterName ? ` · ${open.batterName}` : ''} · {open.overText} ov</p>
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Check being looked at">
              <span className="text-xs font-semibold uppercase text-slate-500">Checking</span>
              {open.steps.map((s, i) => (
                <Button key={s} size="sm" variant={i === open.stage ? 'primary' : 'secondary'} disabled={busy} aria-label={`Check ${s}`}
                  onClick={() => void run(() => api.put<MatchState>(`${base}/reviews/${open.id}/stage`, { stage: i }), `Now checking ${s}`)}>{s}</Button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select aria-label="Final call" value={call} onChange={(e) => setCall(e.target.value)} className={sel}><option>Out</option><option>Not out</option></select>
              <select aria-label="Review outcome" value={outcome} onChange={(e) => setOutcome(e.target.value)} className={sel}>{OUTCOMES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
              <Button size="sm" variant="success" disabled={busy} onClick={() => void run(() => api.post<MatchState>(`${base}/reviews/${open.id}/decide`, { finalCall: call, outcome }), 'Review decided')}>Decide</Button>
              <Button size="sm" variant="secondary" disabled={busy} onClick={() => void run(() => api.del<MatchState>(`${base}/reviews/${open.id}`), 'Review taken back')}>Take back</Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2" data-testid="review-start">
            <select aria-label="Review taken by" value={reviewTeam} onChange={(e) => setTeam(e.target.value)} className={sel}>{teams.map((t) => <option key={t.id} value={t.id}>{t.shortName}</option>)}</select>
            <select aria-label="Kind of review" value={kind} onChange={(e) => setKind(e.target.value)} className={sel}>{KINDS.map((k) => <option key={k}>{k}</option>)}</select>
            <select aria-label="Batter" value={batter} onChange={(e) => setBatter(e.target.value)} className={sel}><option value="">Batter (optional)</option>{batters.map((p) => <option key={p.playerId} value={p.playerId}>{p.displayName}</option>)}</select>
            <Button size="sm" variant="primary" disabled={busy || !live} onClick={() => void run(() => api.post<MatchState>(`${base}/reviews`, { teamId: reviewTeam, kind, batterId: batter || null }), 'Review started')}>Start review</Button>
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="success" disabled={!cur} loading={reviewAir.busy === 'show'} onClick={() => void reviewAir.show({})} aria-label="Show Review">Show review</Button>
          <Button size="sm" variant="danger" disabled={!reviewAir.onAir} loading={reviewAir.busy === 'hide'} onClick={() => void reviewAir.hide()} aria-label="Hide Review">Hide</Button>
        </div>
      </div>

      <div className="flex flex-col gap-3" data-testid="substitution-control">
        <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-slate-500">Substitute a player<Badge tone={impactAir.onAir ? 'green' : 'gray'}>{impactAir.onAir ? 'ON AIR' : 'off'}</Badge></h2>
        <div className="flex flex-wrap items-center gap-2">
          <select aria-label="Substitution team" value={sTeam} onChange={(e) => { setSubTeam(e.target.value); setOutId(''); setInId('') }} className={sel}>{teams.map((t) => <option key={t.id} value={t.id}>{t.shortName}</option>)}</select>
          <select aria-label="Kind of substitution" value={subKind} onChange={(e) => setSubKind(e.target.value)} className={sel}>{SUB_KINDS.map(([v, l]) => <option key={v} value={v} disabled={v === 'Impact' && state.isTest}>{l}</option>)}</select>
          {subKind !== 'Fielder' && (
            <select aria-label="Player going out" value={outId} onChange={(e) => setOutId(e.target.value)} className={sel}><option value="">Going out…</option>{xi.map((p) => <option key={p.playerId} value={p.playerId}>{p.displayName}{role(p.playerId)}</option>)}</select>
          )}
          <select aria-label="Player coming in" value={inId} onChange={(e) => setInId(e.target.value)} className={sel}>
            <option value="">Coming in…</option>
            {bench.length > 0 && <optgroup label="Substitutes">{bench.map((p) => <option key={p.playerId} value={p.playerId}>{p.displayName}</option>)}</optgroup>}
            {others.length > 0 && <optgroup label="Other players (new to the squad)">{others.map((p) => <option key={p.id} value={p.id}>{p.displayName}</option>)}</optgroup>}
          </select>
          <Button size="sm" variant="primary" disabled={busy || !live || !inId || (subKind !== 'Fielder' && !outId)}
            onClick={() => void run(() => api.post<MatchState>(`${base}/substitutions`, { teamId: sTeam, kind: subKind, outPlayerId: subKind === 'Fielder' ? null : outId, inPlayerId: inId, showOnAir: true }), 'Substitution made').then(() => { setOutId(''); setInId('') })}>Make substitution</Button>
        </div>
        <p className="text-xs text-slate-500">{subKind === 'Impact' ? `Impact player: one per team, until the end of over 14. ${impactLeft === undefined ? '' : `${impactLeft} left for this team.`}` : subKind === 'Concussion' ? 'A like-for-like replacement after a head injury, at any time.' : 'A substitute fielder takes no part in the batting or bowling.'} It can be done in the middle of an over: a batter at the crease is replaced where he stands (his runs stay on the scorecard), and a bowler who goes off is replaced by the newcomer for the rest of the over.</p>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="success" disabled={!lastSub} loading={impactAir.busy === 'show'} onClick={() => void impactAir.show({})} aria-label="Show Impact player">Show last substitution</Button>
          <Button size="sm" variant="danger" disabled={!impactAir.onAir} loading={impactAir.busy === 'hide'} onClick={() => void impactAir.hide()} aria-label="Hide Impact player">Hide</Button>
        </div>
      </div>
    </div>
  )
}
