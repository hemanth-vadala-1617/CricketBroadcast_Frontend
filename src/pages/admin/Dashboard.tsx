import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { CalendarClock, Plus, Radio, Target } from 'lucide-react'
import { Button, ErrorState, Select, SkeletonCards, STATUS_TIPS, TeamBadge } from '../../components/ui'
import { api, errorMessage } from '../../lib/api'
import { overlayUrl } from '../../lib/overlayUrl'
import { cn, formatDateTime } from '../../lib/utils'
import type { MatchState, MatchSummary } from '../../lib/types'
import { useMatches, usePlayers, useTeams, useTournaments } from '../../hooks/queries'
import { useIsAdmin } from './adminHooks'
import DashboardAnalytics from './DashboardAnalytics'
import { BOARD_COLUMNS, boardColumns, progressOf, scoreLine, spotlight } from './dashboardBoard'

const LIVE = new Set(['Live', 'InningsBreak', 'RainDelay', 'Paused'])

/** The live score of a match that is on (staff endpoint, so it does not use the public rate limit the OBS overlay needs). */
function useLiveState(m: MatchSummary) {
  return useQuery({
    queryKey: ['dashboard-state', m.id],
    queryFn: () => api.get<MatchState>(`/api/matches/${m.id}/state`),
    enabled: LIVE.has(m.status),
    refetchInterval: 30_000,
  })
}

const chip: Record<string, { label: string; cls: string; dot: string }> = {
  Live: { label: 'Live', cls: 'bg-emerald-50 text-emerald-700', dot: 'bg-emerald-500 animate-pulse' },
  InningsBreak: { label: 'Innings break', cls: 'bg-amber-50 text-amber-700', dot: 'bg-amber-500' },
  RainDelay: { label: 'Rain delay', cls: 'bg-amber-50 text-amber-700', dot: 'bg-amber-500' },
  Paused: { label: 'Paused', cls: 'bg-amber-50 text-amber-700', dot: 'bg-amber-500' },
  Scheduled: { label: 'Upcoming', cls: 'bg-slate-100 text-slate-600', dot: 'bg-slate-400' },
  TossCompleted: { label: 'Toss done', cls: 'bg-blue-100 text-blue-800', dot: 'bg-sky-500' },
  Completed: { label: 'Completed', cls: 'bg-violet-50 text-violet-700', dot: 'bg-violet-500' },
  Abandoned: { label: 'Abandoned', cls: 'bg-red-50 text-red-700', dot: 'bg-red-500' },
  Cancelled: { label: 'Cancelled', cls: 'bg-red-50 text-red-700', dot: 'bg-red-500' },
}
function StatusChip({ status }: { status: string }) {
  const c = chip[status] ?? chip.Scheduled!
  return <span data-tip={STATUS_TIPS[status as keyof typeof STATUS_TIPS]} className={cn('inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold', c.cls)}><span className={cn('size-1.5 rounded-full', c.dot)} aria-hidden />{c.label}</span>
}

const team = (name: string, shortName: string) => ({ name, shortName, logoUrl: null, primaryColor: null })

/** A card of the top row: who plays, how far it has got, the live score or the start time. */
function MatchCard({ m, index }: { m: MatchSummary; index: number }) {
  const state = useLiveState(m)
  const progress = progressOf(m, state.data)
  const score = scoreLine(state.data)
  const accent = LIVE.has(m.status) ? 'bg-emerald-500' : m.status === 'Completed' ? 'bg-violet-500' : 'bg-slate-300'
  return (
    <Link to={`/admin/matches/${m.id}`} data-testid="match-card"
      style={{ '--i': index } as React.CSSProperties}
      className="fx-rise ui-card group flex min-w-0 flex-col gap-3 rounded-[20px] border border-slate-200 bg-white p-4 transition duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-center justify-between gap-2">
        <span className="flex -space-x-1.5 [&>*]:ring-2 [&>*]:ring-white dark:[&>*]:ring-[#0f1626]">
          <TeamBadge team={team(m.homeTeamName, m.homeShortName)} size={32} />
          <TeamBadge team={team(m.awayTeamName, m.awayShortName)} size={32} />
        </span>
        <StatusChip status={m.status} />
      </div>
      <div className="min-w-0">
        <div className="truncate text-sm font-semibold text-slate-900">{m.homeShortName} vs {m.awayShortName}{m.seriesLabel ? ` · ${m.seriesLabel}` : ''}</div>
        <div className="truncate text-xs text-slate-500">{m.tournamentName}</div>
      </div>
      <div className="mt-auto">
        <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
          <span className="truncate font-medium text-slate-700">{score ?? m.resultText ?? (m.scheduledStart ? formatDateTime(m.scheduledStart) : m.venueName)}</span>
          <span className="font-semibold text-slate-500">{progress}%</span>
        </div>
        <div className="h-1 overflow-hidden rounded-full bg-slate-100"><div className={cn('fx-grow h-full rounded-full', accent)} style={{ width: `${progress}%` }} /></div>
      </div>
    </Link>
  )
}

const pill = 'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition'

/** A card on the board: the match, when / where, and the next thing to do with it. */
function BoardCard({ m }: { m: MatchSummary }) {
  const live = LIVE.has(m.status)
  return (
    <div data-testid="board-card" className="fx-pop rounded-2xl border border-slate-200 bg-white p-3 shadow-[0_1px_2px_rgba(16,24,40,.05)]">
      <Link to={`/admin/matches/${m.id}`} className="block text-sm font-semibold text-slate-900 hover:underline">{m.homeTeamName} vs {m.awayTeamName}</Link>
      <div className="mt-0.5 truncate text-xs text-slate-500">{m.seriesLabel ? `${m.seriesLabel} · ` : ''}{m.tournamentName}</div>
      {m.resultText && <div className="mt-1 text-xs font-semibold text-violet-700">{m.resultText}</div>}
      <div className="mt-2.5 flex items-center justify-between gap-2">
        <span className="flex min-w-0 items-center gap-1.5 text-[11px] text-slate-500">
          <TeamBadge team={team(m.homeTeamName, m.homeShortName)} size={18} />
          <span className="truncate">{m.scheduledStart ? formatDateTime(m.scheduledStart) : m.venueName}</span>
        </span>
      </div>
      {(live || m.status === 'Scheduled' || m.status === 'TossCompleted') && (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {live ? (
            <>
              <Link to={`/scorer/${m.id}`} className={cn(pill, 'bg-slate-900 text-white hover:bg-slate-700 dark:bg-slate-100 dark:text-slate-900')}><Target className="size-3.5" aria-hidden />Score</Link>
              <Link to={`/producer/${m.id}`} className={cn(pill, 'border border-slate-200 text-slate-700 hover:bg-slate-50')}><Radio className="size-3.5" aria-hidden />Producer</Link>
              <a href={overlayUrl(m.id)} target="_blank" rel="noreferrer" className={cn(pill, 'border border-slate-200 text-slate-700 hover:bg-slate-50')}>Overlay</a>
            </>
          ) : (
            <Link to={`/admin/matches/${m.id}`} className={cn(pill, 'bg-slate-900 text-white hover:bg-slate-700 dark:bg-slate-100 dark:text-slate-900')}>{m.status === 'TossCompleted' ? 'Start' : 'Set up'}</Link>
          )}
        </div>
      )}
    </div>
  )
}

const isToday = (m: MatchSummary) => !!m.scheduledStart && new Date(m.scheduledStart).toDateString() === new Date().toDateString()

export default function Dashboard() {
  const navigate = useNavigate()
  const isAdmin = useIsAdmin()
  const teams = useTeams()
  const players = usePlayers()
  const tournaments = useTournaments()
  const all = useMatches()
  const [tournamentId, setTournamentId] = useState('')
  const [today, setToday] = useState(false)

  const matches = useMemo(() => (all.data ?? []).filter((m) => (!tournamentId || m.tournamentId === tournamentId) && (!today || isToday(m) || LIVE.has(m.status))), [all.data, tournamentId, today])
  const cards = useMemo(() => spotlight(all.data ?? []), [all.data])
  const columns = useMemo(() => boardColumns(matches), [matches])
  const liveCount = (all.data ?? []).filter((m) => LIVE.has(m.status)).length
  const upcomingCount = (all.data ?? []).filter((m) => m.status === 'Scheduled' || m.status === 'TossCompleted').length

  return (
    <>
      <div className="ui-page-header mb-7">
        <p className="text-sm text-slate-500">Match control · {liveCount} live · {upcomingCount} upcoming</p>
        <h1 className="ui-page-title mt-1 text-2xl font-bold text-slate-900">Your matches</h1>
        <div className="mt-3 flex flex-wrap gap-2 text-xs">
          {[['Tournaments', tournaments.data?.length, '/admin/tournaments'], ['Teams', teams.data?.length, '/admin/teams'], ['Players', players.data?.length, '/admin/players']].map(([label, n, to]) => (
            <Link key={label as string} to={to as string} className="rounded-full border border-slate-200 px-3 py-1 font-semibold text-slate-600 hover:bg-slate-50">
              <span className="text-slate-900">{(n as number | undefined) ?? '…'}</span> {String(label).toLowerCase()}
            </Link>
          ))}
        </div>
      </div>

      {all.isLoading ? <SkeletonCards /> : all.error ? <ErrorState message={errorMessage(all.error)} onRetry={() => void all.refetch()} /> : (
        <>
          {cards.length > 0 && (
            <section aria-label="Your matches" className="mb-8 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
              {cards.map((m, i) => <MatchCard key={m.id} m={m} index={i} />)}
            </section>
          )}

          <DashboardAnalytics matches={(all.data ?? []).filter((m) => !tournamentId || m.tournamentId === tournamentId)} />

          <section aria-label="Match board" className="rounded-[24px] border border-slate-200 bg-slate-50 p-4 sm:p-5">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold tracking-tight text-slate-900">Match board</h2>
                <p className="text-xs text-slate-500">{matches.length} matches · {(all.data ?? []).filter(isToday).length} today</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Select aria-label="Filter by tournament" value={tournamentId} onChange={(e) => setTournamentId(e.target.value)} className="!w-48 !rounded-full !py-1.5 text-xs">
                  <option value="">All tournaments</option>
                  {(tournaments.data ?? []).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </Select>
                <button type="button" aria-pressed={today} onClick={() => setToday((t) => !t)}
                  className={cn(pill, 'border', today ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50')}>
                  <CalendarClock className="size-3.5" aria-hidden />Today
                </button>
                {isAdmin && <Button size="sm" onClick={() => navigate('/admin/matches?new=1')}><Plus className="size-3.5" aria-hidden />New match</Button>}
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
              {BOARD_COLUMNS.map((c) => (
                <div key={c.key} data-testid={`board-${c.key}`} style={{ '--i': BOARD_COLUMNS.indexOf(c) + 4 } as React.CSSProperties} className="fx-rise flex min-h-40 min-w-0 flex-col gap-2 rounded-2xl bg-slate-100 p-2.5">
                  <div className="flex items-center justify-between px-1 text-xs font-semibold text-slate-600">
                    <span className="flex items-center gap-1.5"><span className={cn('size-2 rounded-full', c.dot)} aria-hidden />{c.label}</span>
                    <span className="grid size-5 place-items-center rounded-full bg-white text-[10px] text-slate-500">{columns[c.key].length}</span>
                  </div>
                  {columns[c.key].map((m) => <BoardCard key={m.id} m={m} />)}
                  {columns[c.key].length === 0 && <p className="px-1 py-3 text-center text-[11px] text-slate-400">Nothing here</p>}
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </>
  )
}
