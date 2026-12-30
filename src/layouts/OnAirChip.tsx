import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQueries } from '@tanstack/react-query'
import { useMatches } from '../hooks/queries'
import { api } from '../lib/api'
import type { MatchState } from '../lib/types'
import { BallIcon } from './cricketIcons'
import { loadSeen, noteChanges, pickOnAir, saveSeen, type LiveMatch } from './onAir'

const ON = new Set(['Live', 'InningsBreak', 'RainDelay', 'Paused'])

/** The top bar's live score: one match only (the one scored most recently). It shares the dashboard's queries, so it costs no extra requests there. */
export function OnAirChip() {
  const matches = useMatches()
  const live = useMemo(() => (matches.data ?? []).filter((m) => ON.has(m.status)), [matches.data])
  const states = useQueries({
    queries: live.map((m) => ({ queryKey: ['dashboard-state', m.id], queryFn: () => api.get<MatchState>(`/api/matches/${m.id}/state`), refetchInterval: 30_000 })),
  })
  const [seen, setSeen] = useState(loadSeen)
  const versions = states.map((s, i) => `${live[i]?.id}:${s.data?.version ?? ''}`).join('|')
  useEffect(() => {
    const known = live.flatMap((m, i) => { const version = states[i]?.data?.version; return typeof version === 'number' ? [{ id: m.id, version }] : [] })
    setSeen((prev) => { const next = noteChanges(prev, known, Date.now()); if (next !== prev) saveSeen(next); return next })
    // `versions` stands for `live` and `states`, whose identities change on every render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [versions])

  const onAir = pickOnAir(live.flatMap((match, i): LiveMatch[] => { const state = states[i]?.data; return state ? [{ match, state }] : [] }), seen)
  const inn = onAir?.state.innings
  if (!onAir || !inn) return null
  const { match } = onAir
  return (
    <Link to={`/admin/matches/${match.id}`} data-testid="on-air" data-tip={`${match.title}: open match control`}
      className="hidden shrink-0 items-center gap-2.5 whitespace-nowrap rounded-full bg-[#0c1838] px-4 py-2 text-white transition hover:bg-[#13234f] dark:bg-[#1b2b5c] lg:flex">
      <BallIcon className="size-[18px] shrink-0" />
      <span className="hidden text-sm font-semibold xl:inline">{match.homeShortName} vs {match.awayShortName}</span>
      <span className="font-display text-lg font-semibold leading-none text-[#f5c542]">{inn.battingTeam.shortName} {inn.runs}/{inn.wickets}</span>
      <span className="hidden text-[13px] text-[#b9c5e2] xl:inline">{inn.overs} ov</span>
    </Link>
  )
}
