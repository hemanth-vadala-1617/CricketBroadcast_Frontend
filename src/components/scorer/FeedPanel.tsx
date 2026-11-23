import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CloudDownload, KeyRound, ListFilter, RefreshCw } from 'lucide-react'
import { api, errorMessage } from '../../lib/api'
import type { MatchState } from '../../lib/types'
import { toast } from '../../store/useToast'
import { Badge, Button, Card, Field, Input, Select } from '../ui'
import { Panel } from './Panel'

/** The live data feed of one match, as the API reports it (the API key itself never comes back). */
export interface FeedSettings {
  provider: string; feedMatchId: string | null; autoSync: boolean; autoSyncMinutes: number
  lastSyncAt: string | null; status: string | null; hasApiKey: boolean; keyFromConfiguration: boolean
}
interface FeedMatch { id: string; name: string; status: string; teams: string[] }
interface FeedSyncResult { state: MatchState; feed: FeedSettings; unmatched: string[]; addedPlayers?: string[] }

const feedKey = (matchId: string) => ['feed', matchId] as const

function ago(iso: string | null): string {
  if (!iso) return 'never'
  const s = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000))
  return s < 60 ? `${s}s ago` : s < 3600 ? `${Math.floor(s / 60)} min ago` : new Date(iso).toLocaleTimeString()
}

/**
 * Live data feed (CricketData.org, free plan: 100 requests a day).
 * - Sync now: one request; the feed's figures are written into the innings in progress.
 * - Auto-sync switch: the server syncs by itself every few minutes while the match is live.
 * Ball-by-ball scoring and Edit scorecard keep working at any time; the next sync sets the figures to the feed's again.
 */
export function FeedPanel({ matchId, apply }: { matchId: string; apply: (s: MatchState) => void }) {
  const qc = useQueryClient()
  // re-read every 20 s so an auto-sync made by the server shows here too
  const feed = useQuery({ queryKey: feedKey(matchId), queryFn: () => api.get<FeedSettings>(`/api/feed/match/${matchId}`), refetchInterval: 20_000 })
  const [key, setKey] = useState('')
  const [manualId, setManualId] = useState('')
  const [choices, setChoices] = useState<FeedMatch[] | null>(null)

  const save = useMutation({
    mutationFn: (body: { feedMatchId: string | null; autoSync: boolean; apiKey?: string | null }) => api.put<FeedSettings>(`/api/feed/match/${matchId}`, body),
    onSuccess: (s) => qc.setQueryData(feedKey(matchId), s),
    onError: (e) => toast.error(errorMessage(e)),
  })
  // full = false: the score only (1 request on the free plan); full = true: every batter and bowler (10 requests)
  const sync = useMutation({
    mutationFn: (full: boolean) => api.post<FeedSyncResult>(`/api/feed/match/${matchId}/sync${full ? '?full=true' : ''}`),
    onSuccess: (r, full) => {
      apply(r.state)
      qc.setQueryData(feedKey(matchId), r.feed)
      if (r.addedPlayers?.length) toast.success(`Added to the squad from the data feed: ${r.addedPlayers.join(', ')}`)
      if (r.unmatched.length) toast.error(`Synced, but no player in the squads matches: ${r.unmatched.join(', ')}`)
      else toast.success(full ? 'Full scorecard synced from the data feed' : 'Score synced from the data feed')
    },
    onError: (e) => { toast.error(errorMessage(e)); void qc.invalidateQueries({ queryKey: feedKey(matchId) }) },
  })
  const list = useMutation({
    mutationFn: () => api.get<{ matches: FeedMatch[]; hitsToday: number | null; hitsLimit: number | null }>('/api/feed/current-matches'),
    onSuccess: (r) => {
      setChoices(r.matches)
      if (r.matches.length === 0) toast.error('The data feed has no current matches.')
    },
    onError: (e) => toast.error(errorMessage(e)),
  })

  const f = feed.data
  if (!f) return <Card className="p-4 text-sm text-slate-500">{feed.error ? errorMessage(feed.error) : 'Loading data feed…'}</Card>
  const setAuto = (on: boolean) => save.mutate({ feedMatchId: f.feedMatchId, autoSync: on })
  const failed = !!f.status && !f.status.startsWith('Synced')

  return (
    <Panel id="feed" testId="feed-panel" title={`Data feed · ${f.provider}`} icon={<CloudDownload className="size-4" aria-hidden />}
      badge={<Badge tone={f.autoSync ? 'green' : 'gray'}>{f.autoSync ? `AUTO · ${f.autoSyncMinutes} min` : 'manual'}</Badge>}>

      {!f.hasApiKey ? (
        <div className="flex flex-col gap-2">
          <p className="text-sm text-slate-600">
            Paste your free API key from <a href="https://cricketdata.org/member.aspx" target="_blank" rel="noreferrer" className="font-semibold text-brand underline">cricketdata.org</a> (sign up, then copy the key from your account page).
          </p>
          <div className="flex gap-2">
            <Input aria-label="CricketData.org API key" type="password" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} placeholder="API key" />
            <Button disabled={!key.trim()} loading={save.isPending} onClick={() => save.mutate({ feedMatchId: f.feedMatchId, autoSync: false, apiKey: key.trim() }, { onSuccess: () => setKey('') })}>
              <KeyRound className="size-4" aria-hidden />Save
            </Button>
          </div>
        </div>
      ) : !f.feedMatchId ? (
        <div className="flex flex-col gap-2">
          <p className="text-sm text-slate-600">Pick the match to follow. Listing the provider's current matches uses 1 request.</p>
          <Button variant="secondary" loading={list.isPending} onClick={() => list.mutate()}><ListFilter className="size-4" aria-hidden />Find current matches</Button>
          {choices && choices.length > 0 && (
            <Select aria-label="Data feed match" value="" onChange={(e) => e.target.value && save.mutate({ feedMatchId: e.target.value, autoSync: false })}>
              <option value="">Choose the match…</option>
              {choices.map((m) => <option key={m.id} value={m.id}>{m.name}{m.status ? ` (${m.status})` : ''}</option>)}
            </Select>
          )}
          <Field label="…or paste its match id">{(id) => (
            <div className="flex gap-2">
              <Input id={id} value={manualId} onChange={(e) => setManualId(e.target.value)} placeholder="e.g. 6d1c9d0e-…" />
              <Button variant="secondary" disabled={!manualId.trim()} loading={save.isPending} onClick={() => save.mutate({ feedMatchId: manualId.trim(), autoSync: false })}>Use</Button>
            </div>
          )}</Field>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-2">
            <Button size="lg" variant="primary" loading={sync.isPending && sync.variables === false} disabled={sync.isPending} onClick={() => sync.mutate(false)} className="justify-center"
              title="Team runs, wickets and overs. Costs 1 of your daily requests.">
              <RefreshCw className="size-4" aria-hidden />Sync score
            </Button>
            <Button size="lg" variant="secondary" loading={sync.isPending && sync.variables === true} disabled={sync.isPending} onClick={() => sync.mutate(true)} className="justify-center"
              title="Every batter and bowler too. Costs 10 of your daily requests.">
              <ListFilter className="size-4" aria-hidden />Full scorecard
            </Button>
          </div>
          <p className="-mt-1 text-xs text-slate-500">Score = 1 request · Full scorecard = 10 requests (free plan: 100 a day). Use the full scorecard after a wicket or at the innings break.</p>

          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2">
            <span className="text-sm">
              <span className="block font-semibold text-slate-800">Auto-sync</span>
              <span className="block text-xs text-slate-500">Score every {f.autoSyncMinutes} min while the match is live (about {Math.ceil(210 / f.autoSyncMinutes)} requests for a T20)</span>
            </span>
            <button type="button" role="switch" aria-checked={f.autoSync} aria-label="Auto-sync" disabled={save.isPending} onClick={() => setAuto(!f.autoSync)}
              className={`relative h-6 w-11 shrink-0 rounded-full transition ${f.autoSync ? 'bg-emerald-600' : 'bg-slate-300'} disabled:opacity-50`}>
              <span className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition ${f.autoSync ? 'left-[1.375rem]' : 'left-0.5'}`} />
            </button>
          </label>

          <p className={`text-xs ${failed ? 'font-semibold text-red-700' : 'text-slate-500'}`} role="status">
            Last sync {ago(f.lastSyncAt)}{f.status ? ` · ${f.status}` : ''}
          </p>
          <p className="text-xs text-slate-500">
            You can still score ball by ball or use Edit scorecard at any time. The next sync puts the feed's figures back, so switch
            auto-sync off when you want to take over by hand.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="ghost" onClick={() => { setChoices(null); save.mutate({ feedMatchId: null, autoSync: false }) }}>Change match</Button>
            {!f.keyFromConfiguration && <Button size="sm" variant="ghost" onClick={() => save.mutate({ feedMatchId: f.feedMatchId, autoSync: false, apiKey: '' })}>Remove API key</Button>}
          </div>
        </div>
      )}
    </Panel>
  )
}
