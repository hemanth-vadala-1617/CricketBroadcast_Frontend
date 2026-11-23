import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CloudDownload, KeyRound } from 'lucide-react'
import { api, errorMessage } from '../../lib/api'
import type { MatchSummary } from '../../lib/types'
import { keys, useRules, useTournaments } from '../../hooks/queries'
import { Button, Field, Input, Modal, SearchBox, Select } from '../../components/ui'

interface FeedMatch { id: string; name: string; status: string; teams: string[] }
export interface FeedImportResult {
  match: MatchSummary; createdTeams: string[]; createdPlayers: string[]; reusedPlayers: number; playingXiKnown: boolean; notes: string[]
}

/**
 * "Import from data feed": pick a match the provider covers, choose the tournament / series, and the app builds the match from the
 * feed (teams, players, venue, squads, toss) instead of the squads being typed. About 11 requests of the free plan's 100 a day.
 */
export default function FeedImportModal({ onClose, onImported }: { onClose: () => void; onImported: (r: FeedImportResult) => void }) {
  const qc = useQueryClient()
  const keyStatus = useQuery({ queryKey: ['feed', 'key'], queryFn: () => api.get<{ hasApiKey: boolean; keyFromConfiguration: boolean }>('/api/feed/key') })
  const tournaments = useTournaments()
  const rules = useRules()
  const [key, setKey] = useState('')
  const [matches, setMatches] = useState<FeedMatch[] | null>(null)
  const [search, setSearch] = useState('')
  const [feedMatchId, setFeedMatchId] = useState('')
  const [tournamentId, setTournamentId] = useState('')
  const [matchRulesId, setMatchRulesId] = useState('')
  const [error, setError] = useState<string | null>(null)

  const saveKey = useMutation({
    mutationFn: () => api.put('/api/feed/key', { apiKey: key.trim() }),
    onSuccess: () => { setKey(''); void qc.invalidateQueries({ queryKey: ['feed', 'key'] }) },
    onError: (e) => setError(errorMessage(e)),
  })
  const load = useMutation({
    mutationFn: () => api.get<{ matches: FeedMatch[] }>('/api/feed/current-matches'),
    onSuccess: (r) => { setMatches(r.matches); setError(r.matches.length ? null : 'The data feed has no current matches.') },
    onError: (e) => setError(errorMessage(e)),
  })
  const run = useMutation({
    mutationFn: () => api.post<FeedImportResult>('/api/feed/import', { feedMatchId, tournamentId, matchRulesId: matchRulesId || null }),
    onSuccess: (r) => { void qc.invalidateQueries({ queryKey: keys.matches }); void qc.invalidateQueries({ queryKey: keys.players }); void qc.invalidateQueries({ queryKey: keys.teams }); onImported(r) },
    onError: (e) => setError(errorMessage(e)),
  })

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (matches ?? []).filter((m) => !q || `${m.name} ${m.teams.join(' ')}`.toLowerCase().includes(q))
  }, [matches, search])
  const chosen = matches?.find((m) => m.id === feedMatchId)
  const hasKey = keyStatus.data?.hasApiKey

  return (
    <Modal open onClose={onClose} title="Import a match from the data feed" size="lg" footer={
      <>
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button loading={run.isPending} disabled={!feedMatchId || !tournamentId} onClick={() => { setError(null); run.mutate() }}>
          <CloudDownload className="size-4" aria-hidden />Import match
        </Button>
      </>
    }>
      <div className="flex flex-col gap-4" data-testid="feed-import">
        <p className="text-sm text-slate-600">
          The teams, players, venue, squads and toss come from CricketData.org. Players you already have are reused, never duplicated;
          the rest are created. It uses about 11 of the free plan's 100 daily requests.
        </p>

        {keyStatus.data && !hasKey && (
          <div className="flex gap-2">
            <Input aria-label="CricketData.org API key" type="password" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} placeholder="Paste your CricketData.org API key" />
            <Button disabled={!key.trim()} loading={saveKey.isPending} onClick={() => saveKey.mutate()}><KeyRound className="size-4" aria-hidden />Save key</Button>
          </div>
        )}

        {hasKey && (
          <>
            {!matches
              ? <Button variant="secondary" loading={load.isPending} onClick={() => load.mutate()} className="self-start">Find current matches (1 request)</Button>
              : (
                <div className="flex flex-col gap-2">
                  <SearchBox value={search} onChange={setSearch} placeholder="Search by team or series…" />
                  <ul className="max-h-64 overflow-y-auto rounded-lg border border-slate-200" aria-label="Matches on the data feed">
                    {shown.map((m) => (
                      <li key={m.id}>
                        <button type="button" onClick={() => setFeedMatchId(m.id)} aria-pressed={m.id === feedMatchId}
                          className={`block w-full border-b border-slate-100 px-3 py-2 text-left text-sm last:border-0 ${m.id === feedMatchId ? 'bg-emerald-50 font-semibold text-emerald-900' : 'hover:bg-slate-50'}`}>
                          <span className="block">{m.name}</span>
                          <span className="block text-xs text-slate-500">{m.status}</span>
                        </button>
                      </li>
                    ))}
                    {shown.length === 0 && <li className="p-3 text-sm text-slate-500">No match matches that search.</li>}
                  </ul>
                </div>
              )}

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Tournament / series" hint="The match is filed under it.">{(id) => (
                <Select id={id} value={tournamentId} onChange={(e) => setTournamentId(e.target.value)}>
                  <option value="">Choose…</option>
                  {(tournaments.data ?? []).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </Select>
              )}</Field>
              <Field label="Match rules" hint="Empty: the tournament's default, or the usual rules for the format.">{(id) => (
                <Select id={id} value={matchRulesId} onChange={(e) => setMatchRulesId(e.target.value)}>
                  <option value="">Automatic</option>
                  {(rules.data ?? []).map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                </Select>
              )}</Field>
            </div>
            {chosen && <p className="text-sm text-slate-700">Importing <strong>{chosen.name}</strong>.</p>}
          </>
        )}
        {error && <p role="alert" className="text-sm font-medium text-red-700">{error}</p>}
      </div>
    </Modal>
  )
}
