import { useState } from 'react'
import { Plus, RotateCcw } from 'lucide-react'
import type { MatchState } from '../../lib/types'
import { Button, Checkbox, Field, Input, Modal, NumberInput, Select } from '../ui'
import { draftFrom, draftProblems, followTotals, toRequest, type BatRow, type BowlRow, type Draft, type ManualScorecardRequest, type Pinned } from '../../pages/scorer/manualScorecard'

const num = 'w-16 px-2 py-1 text-right font-mono'

/**
 * Edit scorecard: type the figures the innings should show (a whole scorecard, one batter's runs, the total...). Ball-by-ball
 * scoring carries on from them, so the scorer can switch between the two whenever he likes.
 */
export function ManualScorecardModal({ state, busy, onClose, onSave, onReset }: {
  state: MatchState; busy: boolean; onClose: () => void
  onSave: (r: ManualScorecardRequest) => void; onReset: () => void
}) {
  const bpo = state.ballsPerOver
  // the figures as they were when the dialog opened: the changes are measured from them
  const [original] = useState(() => draftFrom(state))
  const [draft, setDraft] = useState<Draft | null>(original)
  const [pinned, setPinned] = useState<Pinned>({ runs: false, wickets: false, overs: false })
  const [reason, setReason] = useState('')
  if (!original || !draft) return null

  const a = state.actions
  const update = (next: Draft, pin: Pinned = pinned) => setDraft(followTotals(original, next, pin, bpo))
  const setBat = (i: number, patch: Partial<BatRow>) => update({ ...draft, batters: draft.batters.map((b, j) => (j === i ? { ...b, ...patch } : b)) })
  const setBowl = (i: number, patch: Partial<BowlRow>) => update({ ...draft, bowlers: draft.bowlers.map((b, j) => (j === i ? { ...b, ...patch } : b)) })
  const pinTeam = (key: keyof Pinned, patch: Partial<Draft>) => { const p = { ...pinned, [key]: true }; setPinned(p); setDraft({ ...draft, ...patch }) }

  const listedBat = new Set(draft.batters.map((b) => b.playerId))
  const listedBowl = new Set(draft.bowlers.map((b) => b.playerId))
  const addableBat = a.battingXI.filter((p) => !listedBat.has(p.id))
  const addableBowl = a.fieldingXI.filter((p) => !listedBowl.has(p.id))
  const notOut = draft.batters.filter((b) => !b.out)
  const crease = [...notOut.map((b) => ({ id: b.playerId, name: b.name })), ...addableBat.map((p) => ({ id: p.id, name: p.name }))]
  const problems = draftProblems(draft, bpo)
  const request = toRequest(original, draft, reason)
  const changed = request.batters.length > 0 || request.bowlers.length > 0 || !!request.strikerId || !!request.nonStrikerId || !!request.bowlerId
    || draft.runs !== original.runs || draft.wickets !== original.wickets || draft.overs !== original.overs || draft.extras !== original.extras

  return (
    <Modal open onClose={onClose} title="Edit scorecard" size="xl" footer={
      <>
        {state.innings?.hasManualFigures && (
          <Button variant="ghost" className="mr-auto" disabled={busy} onClick={onReset}><RotateCcw className="size-4" aria-hidden />Back to ball-by-ball figures</Button>
        )}
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button loading={busy} disabled={!changed || problems.length > 0} onClick={() => onSave(request)}>Save to scorecard</Button>
      </>
    }>
      <div className="flex flex-col gap-5" data-testid="manual-scorecard">
        <p className="text-sm text-slate-600">
          Type the figures as they should be. Everything you save goes on air straight away, and ball-by-ball scoring carries on from these
          numbers, so you can switch between the two at any time. The team total follows the batters and bowlers until you type it yourself.
        </p>

        <section aria-label="Team total" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Field label={`Runs${pinned.runs ? ' (typed)' : ''}`}>{(id) => <NumberInput id={id} grouped={false} value={draft.runs} onValueChange={(n) => pinTeam('runs', { runs: n })} />}</Field>
          <Field label={`Wickets${pinned.wickets ? ' (typed)' : ''}`}>{(id) => <NumberInput id={id} grouped={false} max={10} value={draft.wickets} onValueChange={(n) => pinTeam('wickets', { wickets: n })} />}</Field>
          <Field label={`Overs${pinned.overs ? ' (typed)' : ''}`} hint="e.g. 12.3">{(id) => <Input id={id} inputMode="decimal" value={draft.overs} onChange={(e) => pinTeam('overs', { overs: e.target.value })} />}</Field>
          <Field label="Extras">{(id) => <NumberInput id={id} grouped={false} value={draft.extras} onValueChange={(n) => update({ ...draft, extras: n })} />}</Field>
        </section>

        <section aria-label="Batting">
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Batting · {state.innings?.battingTeam.name}</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-slate-500"><tr><th className="py-1">Batter</th><th>R</th><th>B</th><th>4s</th><th>6s</th><th>Out</th><th>How out</th></tr></thead>
              <tbody>
                {draft.batters.map((b, i) => (
                  <tr key={b.playerId} className="border-t border-slate-100">
                    <td className="py-1 pr-2 font-medium text-slate-800">{b.name}</td>
                    <td><NumberInput aria-label={`${b.name} runs`} grouped={false} className={num} value={b.runs} onValueChange={(n) => setBat(i, { runs: n })} /></td>
                    <td><NumberInput aria-label={`${b.name} balls`} grouped={false} className={num} value={b.balls} onValueChange={(n) => setBat(i, { balls: n })} /></td>
                    <td><NumberInput aria-label={`${b.name} fours`} grouped={false} className={num} value={b.fours} onValueChange={(n) => setBat(i, { fours: n })} /></td>
                    <td><NumberInput aria-label={`${b.name} sixes`} grouped={false} className={num} value={b.sixes} onValueChange={(n) => setBat(i, { sixes: n })} /></td>
                    <td className="px-2"><input type="checkbox" aria-label={`${b.name} out`} checked={b.out} disabled={b.outOnBall} title={b.outOnBall ? 'Out on a ball: undo or edit that ball to change it' : undefined}
                      onChange={(e) => setBat(i, { out: e.target.checked })} className="size-4 accent-red-600" /></td>
                    <td><Input aria-label={`${b.name} how out`} className="min-w-40 py-1" disabled={!b.out || b.outOnBall} value={b.dismissalText} placeholder={b.out ? 'c Smith b Starc' : ''} maxLength={120} onChange={(e) => setBat(i, { dismissalText: e.target.value })} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {addableBat.length > 0 && (
            <div className="mt-2 flex items-center gap-2">
              <Select aria-label="Add a batter" value="" className="max-w-xs" onChange={(e) => {
                const p = addableBat.find((x) => x.id === e.target.value)
                if (p) update({ ...draft, batters: [...draft.batters, { playerId: p.id, name: p.name, runs: 0, balls: 0, fours: 0, sixes: 0, out: false, outOnBall: false, dismissalText: '' }] })
              }}>
                <option value="">Add a batter…</option>
                {addableBat.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </Select>
              <Plus className="size-4 text-slate-400" aria-hidden />
            </div>
          )}
        </section>

        <section aria-label="Bowling">
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Bowling · {state.innings?.bowlingTeam.name}</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-slate-500"><tr><th className="py-1">Bowler</th><th>O</th><th>M</th><th>R</th><th>W</th></tr></thead>
              <tbody>
                {draft.bowlers.map((b, i) => (
                  <tr key={b.playerId} className="border-t border-slate-100">
                    <td className="py-1 pr-2 font-medium text-slate-800">{b.name}</td>
                    <td><Input aria-label={`${b.name} overs`} inputMode="decimal" className={num} value={b.overs} onChange={(e) => setBowl(i, { overs: e.target.value })} /></td>
                    <td><NumberInput aria-label={`${b.name} maidens`} grouped={false} className={num} value={b.maidens} onValueChange={(n) => setBowl(i, { maidens: n })} /></td>
                    <td><NumberInput aria-label={`${b.name} runs conceded`} grouped={false} className={num} value={b.runs} onValueChange={(n) => setBowl(i, { runs: n })} /></td>
                    <td><NumberInput aria-label={`${b.name} wickets`} grouped={false} className={num} value={b.wickets} onValueChange={(n) => setBowl(i, { wickets: n })} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {addableBowl.length > 0 && (
            <Select aria-label="Add a bowler" value="" className="mt-2 max-w-xs" onChange={(e) => {
              const p = addableBowl.find((x) => x.id === e.target.value)
              if (p) update({ ...draft, bowlers: [...draft.bowlers, { playerId: p.id, name: p.name, overs: '0.0', maidens: 0, runs: 0, wickets: 0 }] })
            }}>
              <option value="">Add a bowler…</option>
              {addableBowl.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </Select>
          )}
        </section>

        <section aria-label="At the crease" className="grid gap-3 sm:grid-cols-3">
          <Field label="Striker">{(id) => (
            <Select id={id} value={draft.strikerId} onChange={(e) => setDraft({ ...draft, strikerId: e.target.value })}>
              <option value="">— choose —</option>
              {crease.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </Select>
          )}</Field>
          <Field label="Non-striker">{(id) => (
            <Select id={id} value={draft.nonStrikerId} onChange={(e) => setDraft({ ...draft, nonStrikerId: e.target.value })}>
              <option value="">— choose —</option>
              {crease.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </Select>
          )}</Field>
          <Field label="Bowler">{(id) => (
            <Select id={id} value={draft.bowlerId} onChange={(e) => setDraft({ ...draft, bowlerId: e.target.value })}>
              <option value="">— choose —</option>
              {a.fieldingXI.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </Select>
          )}</Field>
        </section>

        <Field label="Reason (optional)" hint="Kept in the audit log.">{(id) => <Input id={id} value={reason} maxLength={200} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Joined the stream late" />}</Field>
        <Checkbox label="Keep the team total in step with the batters and bowlers" checked={!pinned.runs && !pinned.wickets && !pinned.overs}
          onChange={(e) => { const p = { runs: !e.target.checked, wickets: !e.target.checked, overs: !e.target.checked }; setPinned(p); setDraft(followTotals(original, draft, p, bpo)) }} />
        {problems.length > 0 && <ul role="alert" className="list-disc pl-5 text-sm font-medium text-red-700">{problems.map((p) => <li key={p}>{p}</li>)}</ul>}
      </div>
    </Modal>
  )
}
