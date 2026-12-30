import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { api, errorMessage } from '../../lib/api'
import { keys } from '../../hooks/queries'
import { toInput, fromSquad } from './squad'
import { toLocalInput } from '../../lib/utils'
import type { MatchSummary, Squad } from '../../lib/types'
import { Button, Checkbox, Field, InlineError, Input, Modal } from '../../components/ui'
import { MAX_COPIES, duplicateError, planDuplicates } from './duplicate'

export function DuplicateMatchModal({ match, onClose, onDone }: { match: MatchSummary; onClose: () => void; onDone: (made: MatchSummary[]) => void }) {
  const qc = useQueryClient()
  const [start, setStart] = useState(toLocalInput(match.scheduledStart))
  const [count, setCount] = useState('1')
  const [days, setDays] = useState('2')
  const [copyXI, setCopyXI] = useState(match.squadSize > 0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const opts = { firstStart: start, count: Number(count), daysBetween: Number(days) }
  const problem = duplicateError(opts)

  async function create() {
    setBusy(true); setError(null)
    const made: MatchSummary[] = []
    try {
      const squads = copyXI ? await api.get<Squad[]>(`/api/matches/${match.id}/squads`) : []
      for (const body of planDuplicates(match, opts)) {
        const m = await api.post<MatchSummary>('/api/matches', body)
        made.push(m)
        for (const s of squads) await api.put(`/api/matches/${m.id}/squad`, { teamId: s.teamId, players: toInput(fromSquad(s.players)), staff: s.staff.map((x) => ({ name: x.name, role: x.role })) })
      }
      void qc.invalidateQueries({ queryKey: keys.matches })
      onDone(made)
    } catch (e) {
      void qc.invalidateQueries({ queryKey: keys.matches })
      setError(`${made.length ? `${made.length} created, then it stopped: ` : ''}${errorMessage(e)}`)
    } finally { setBusy(false) }
  }

  return (
    <Modal open onClose={onClose} title="Duplicate match" footer={<>
      <Button variant="secondary" onClick={onClose}>Cancel</Button>
      <Button disabled={!!problem} loading={busy} onClick={() => void create()}>Create {Number(count) > 1 ? `${count} matches` : 'match'}</Button>
    </>}>
      <div className="flex flex-col gap-4">
        <p className="text-sm text-slate-600"><b>{match.homeTeamName} vs {match.awayTeamName}</b> at {match.venueName}, {match.tournamentName}. The teams, venue, rules and theme are copied. Scores are not.</p>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="First match date">{(id) => <Input id={id} type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} />}</Field>
          <Field label="How many">{(id) => <Input id={id} type="number" min={1} max={MAX_COPIES} value={count} onChange={(e) => setCount(e.target.value)} />}</Field>
          <Field label="Days between">{(id) => <Input id={id} type="number" min={0} max={60} value={days} onChange={(e) => setDays(e.target.value)} />}</Field>
        </div>
        <Checkbox label="Copy the playing XI and squads" checked={copyXI} disabled={match.squadSize === 0} onChange={(e) => setCopyXI(e.target.checked)} />
        {problem && <InlineError>{problem}</InlineError>}
        {error && <InlineError>{error}</InlineError>}
      </div>
    </Modal>
  )
}
