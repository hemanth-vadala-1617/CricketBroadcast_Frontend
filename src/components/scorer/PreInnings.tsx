import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button, Card, Field, Select, TeamBadge } from '../ui'
import type { MatchState } from '../../lib/types'
import type { InningsStartInput } from '../../pages/scorer/useScorer'

/** The toss, recorded from the console: who won it and what they chose. The overlay then plays the coin toss until the match starts. */
function TossForm({ state, busy, onRecordToss }: { state: MatchState; busy: boolean; onRecordToss: (winnerId: string, decision: 'Bat' | 'Bowl') => void }) {
  const [winner, setWinner] = useState('')
  const [decision, setDecision] = useState<'Bat' | 'Bowl'>('Bat')
  const teams = [state.homeTeam, state.awayTeam]
  const pick = (on: boolean) => `flex items-center gap-3 rounded-xl border-2 px-4 py-3 text-left text-sm font-semibold transition ${on ? 'border-brand bg-brand/10 text-slate-900' : 'border-slate-200 text-slate-600 hover:border-slate-300'}`
  const winnerName = teams.find((t) => t.id === winner)?.name
  return (
    <div className="mt-4" data-testid="toss-form">
      <p className="mb-2 text-sm font-semibold text-slate-700">Toss won by</p>
      <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Toss won by">
        {teams.map((t) => (
          <button key={t.id} type="button" role="radio" aria-checked={winner === t.id} className={pick(winner === t.id)} onClick={() => setWinner(t.id)}>
            <TeamBadge team={t} size={36} />{t.name}
          </button>
        ))}
      </div>
      <p className="mb-2 mt-4 text-sm font-semibold text-slate-700">Chose to</p>
      <div className="grid grid-cols-2 gap-3 sm:w-80" role="radiogroup" aria-label="Chose to">
        {(['Bat', 'Bowl'] as const).map((d) => (
          <button key={d} type="button" role="radio" aria-checked={decision === d} className={pick(decision === d)} onClick={() => setDecision(d)}>{d}</button>
        ))}
      </div>
      {winnerName && <p className="mt-3 text-sm text-slate-600">{`${winnerName} won the toss and chose to ${decision.toLowerCase()}.`}</p>}
      <Button className="mt-4" size="lg" loading={busy} disabled={!winner} onClick={() => onRecordToss(winner, decision)}>Record toss</Button>
    </div>
  )
}

export default function PreInnings({ state, busy, matchId, onRecordToss, onStartMatch, onStart, onComplete }: {
  state: MatchState; busy: boolean; matchId: string
  onRecordToss: (winnerId: string, decision: 'Bat' | 'Bowl') => void
  onStartMatch: () => void; onStart: (i: InningsStartInput) => void; onComplete: () => void
}) {
  const a = state.actions
  const defaultBat = a.nextBattingTeamId ?? state.homeTeam.id
  const [batTeam, setBatTeam] = useState<string>('')
  const [striker, setStriker] = useState('')
  const [nonStriker, setNonStriker] = useState('')
  const [bowler, setBowler] = useState('')

  if (state.status === 'Scheduled' || state.status === 'TossCompleted') {
    return (
      <Card className="p-6">
        <h2 className="text-lg font-bold text-slate-900">Match not started</h2>
        {state.status === 'Scheduled' ? (
          a.canRecordToss ? (
            <>
              <p className="mt-1 text-sm text-slate-600">Record the toss. The overlay plays the coin toss and shows the result until you start the match.</p>
              <TossForm state={state} busy={busy} onRecordToss={onRecordToss} />
            </>
          ) : (
            <>
              <p className="mt-1 text-sm text-slate-600">Set the playing XIs for both teams first, then record the toss here.</p>
              <Link to={`/admin/matches/${matchId}/setup`} className="mt-3 inline-block rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark">Set playing XIs</Link>
            </>
          )
        ) : (
          <>
            <p className="mt-1 text-sm text-slate-600">{state.tossText}. The coin toss is on the overlay. Ready to go live?</p>
            <Button className="mt-3" size="lg" loading={busy} disabled={!a.canStartMatch} onClick={onStartMatch}>Start match</Button>
          </>
        )}
      </Card>
    )
  }

  if (!a.canStartInnings && !a.canStartSuperOver) {
    if (a.inningsOver && state.status !== 'Completed') {
      return (
        <Card className="p-6">
          <h2 className="text-lg font-bold text-slate-900">All innings are done</h2>
          <p className="mt-1 text-sm text-slate-600">Record the result to close the match.</p>
          <Button className="mt-3" onClick={onComplete}>Complete match</Button>
        </Card>
      )
    }
    return null
  }

  const chosen = batTeam || defaultBat
  const swapped = chosen !== defaultBat      // the lists in state.actions are for the default batting side
  const battingXI = swapped ? a.fieldingXI : a.battingXI
  const fieldingXI = swapped ? a.battingXI : a.fieldingXI
  const teams = [state.homeTeam, state.awayTeam]
  const batting = teams.find((t) => t.id === chosen) ?? teams[0]!
  const ready = striker && nonStriker && striker !== nonStriker && bowler
  const innNo = state.scorecard.length + 1
  // a tied limited-overs match: the first Super Over innings; the chase that follows is started the same way
  const superOver = !!a.canStartSuperOver || !!state.innings?.isSuperOver

  return (
    <Card className="p-6">
      <h2 className="text-lg font-bold text-slate-900">{superOver ? (a.canStartSuperOver ? 'Match tied: start a Super Over' : 'Super Over: the chase') : `Start innings ${innNo}`}</h2>
      <p className="mt-1 text-sm text-slate-600">{superOver
        ? (a.canStartSuperOver ? 'One over each and two wickets. The side that batted second bats first.' : `${state.innings?.battingTeam.shortName} scored ${state.innings?.runs}/${state.innings?.wickets}. Pick the openers for the chase.`)
        : state.tossText}</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field label={a.followOnAvailable ? 'Batting side (the leading side may enforce the follow-on)' : 'Batting side'}>
          {(id) => (
            <div className="flex items-center gap-3">
              <TeamBadge team={batting} size={36} />
              <Select id={id} value={chosen} disabled={!a.followOnAvailable}
                onChange={(e) => { setBatTeam(e.target.value); setStriker(''); setNonStriker(''); setBowler('') }}>
                {teams.map((t) => <option key={t.id} value={t.id}>{t.name}{t.id === defaultBat ? '' : ' (follow-on)'}</option>)}
              </Select>
            </div>
          )}
        </Field>
        <span />
        <Field label="Striker">{(id) => <Select id={id} value={striker} onChange={(e) => setStriker(e.target.value)}><option value="">Select…</option>{battingXI.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select>}</Field>
        <Field label="Non-striker" error={striker && striker === nonStriker ? 'Must be a different player.' : undefined}>
          {(id) => <Select id={id} value={nonStriker} onChange={(e) => setNonStriker(e.target.value)}><option value="">Select…</option>{battingXI.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select>}
        </Field>
        <Field label="Opening bowler">{(id) => <Select id={id} value={bowler} onChange={(e) => setBowler(e.target.value)}><option value="">Select…</option>{fieldingXI.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select>}</Field>
      </div>
      <Button className="mt-5" size="lg" disabled={!ready} loading={busy}
        onClick={() => onStart({ battingTeamId: chosen, strikerId: striker, nonStrikerId: nonStriker, bowlerId: bowler, ...(a.canStartSuperOver ? { superOver: true } : {}) })}>{superOver ? 'Start Super Over innings' : 'Start innings'}</Button>
    </Card>
  )
}
