import { useState } from 'react'
import { ChevronRight, Pencil, Plus, UserMinus, UserPlus, X } from 'lucide-react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Avatar, Button, ConfirmDialog, ErrorState, SearchBox, SkeletonList } from '../../components/ui'
import { api, errorMessage } from '../../lib/api'
import type { Player } from '../../lib/types'
import { keys, usePlayers } from '../../hooks/queries'
import { toast } from '../../store/useToast'
import { roleName } from './viewInfo'
import { withTeam } from './teamMembership'
import { PlayerModal } from './PlayersPage'

/** Moves a player into a team (teamId) or out of every team (null), then refreshes player lists and team counts. */
function useSetTeam() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ player, teamId }: { player: Player; teamId: string | null }) => api.put<Player>(`/api/players/${player.id}`, withTeam(player, teamId)),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: keys.players }); void qc.invalidateQueries({ queryKey: keys.teams }) },
  })
}

/** Picker for players who are not in this team yet: free players first, then players of other teams (moved across). */
function AddPlayers({ teamId, teamName, onDone }: { teamId: string; teamName: string; onDone: () => void }) {
  const [search, setSearch] = useState('')
  const all = usePlayers({ search: search.trim() || undefined })
  const setTeam = useSetTeam()
  const [pending, setPending] = useState<string | null>(null)
  const candidates = (all.data ?? []).filter((p) => p.currentTeamId !== teamId)
    .sort((a, b) => Number(!!a.currentTeamId) - Number(!!b.currentTeamId) || a.displayName.localeCompare(b.displayName))

  async function add(p: Player) {
    setPending(p.id)
    try {
      await setTeam.mutateAsync({ player: p, teamId })
      toast.success(p.currentTeamName ? `${p.displayName} moved from ${p.currentTeamName} to ${teamName}` : `${p.displayName} added to ${teamName}`)
    } catch (e) { toast.error(errorMessage(e)) } finally { setPending(null) }
  }

  return (
    <div className="mb-3 rounded-lg border border-slate-200 bg-slate-50 p-3" data-testid="add-players">
      <div className="mb-2 flex items-center gap-2">
        <SearchBox value={search} onChange={setSearch} placeholder="Search players to add…" className="flex-1" />
        <Button size="sm" variant="ghost" aria-label="Close add players" onClick={onDone}><X className="size-4" aria-hidden /></Button>
      </div>
      {all.isLoading ? <SkeletonList rows={4} />
        : all.error ? <ErrorState message={errorMessage(all.error)} onRetry={() => void all.refetch()} />
          : candidates.length === 0 ? <p className="p-2 text-sm text-slate-500">{search ? 'No player matches that name.' : 'Every player is already in this team. Use Create player to add a new one.'}</p>
            : (
              <ul className="flex max-h-72 flex-col gap-1 overflow-y-auto">
                {candidates.map((p) => (
                  <li key={p.id} className="flex items-center gap-3 rounded-md bg-white px-3 py-2">
                    <Avatar name={p.displayName} src={p.photoUrl} size={32} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-slate-900">{p.displayName}</span>
                      <span className="block truncate text-xs text-slate-500">{[roleName(p.playerRole), p.currentTeamName ? `in ${p.currentTeamName}` : 'No team'].join(' · ')}</span>
                    </span>
                    <Button size="sm" variant={p.currentTeamName ? 'secondary' : 'success'} loading={pending === p.id} disabled={pending !== null && pending !== p.id}
                      aria-label={`Add ${p.displayName} to ${teamName}`} onClick={() => void add(p)}>
                      <UserPlus className="size-4" aria-hidden />{p.currentTeamName ? 'Move here' : 'Add'}
                    </Button>
                  </li>
                ))}
              </ul>
            )}
    </div>
  )
}

/**
 * The players of one team, for the team's view dialog. Tapping a player opens his own view.
 * Admins can add players (or move them across from another team) and take players out of the team.
 */
export default function TeamPlayersList({ teamId, teamName = 'this team', canManage = false, onOpen }: {
  teamId: string; teamName?: string; canManage?: boolean; onOpen: (p: Player) => void
}) {
  const players = usePlayers({ teamId })
  const list = players.data ?? []
  const [adding, setAdding] = useState(false)
  const [removing, setRemoving] = useState<Player | null>(null)
  const [editing, setEditing] = useState<Player | 'new' | null>(null)
  const setTeam = useSetTeam()

  async function remove() {
    if (!removing) return
    try {
      await setTeam.mutateAsync({ player: removing, teamId: null })
      toast.success(`${removing.displayName} removed from ${teamName}`)
      setRemoving(null)
    } catch (e) { toast.error(errorMessage(e)) }
  }

  return (
    <section aria-label="Players of this team" data-testid="team-players">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Players{players.data ? ` (${list.length})` : ''}</h4>
        {canManage && (
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="secondary" onClick={() => setEditing('new')}><Plus className="size-4" aria-hidden />Create player</Button>
            {!adding && <Button size="sm" variant="secondary" onClick={() => setAdding(true)}><UserPlus className="size-4" aria-hidden />Add players</Button>}
          </div>
        )}
      </div>
      {canManage && adding && <AddPlayers teamId={teamId} teamName={teamName} onDone={() => setAdding(false)} />}
      {players.isLoading ? <SkeletonList rows={4} />
        : players.error ? <ErrorState message={errorMessage(players.error)} onRetry={() => void players.refetch()} />
          : list.length === 0 ? <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-500">{canManage ? 'No players in this team yet. Use Create player or Add players.' : 'No players in this team yet. Add them on the Players page.'}</p>
            : (
              <ul className="grid gap-2 sm:grid-cols-2">
                {list.map((p) => (
                  <li key={p.id} className="flex items-stretch gap-1">
                    <button type="button" onClick={() => onOpen(p)} className="flex min-w-0 flex-1 items-center gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2 text-left hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-brand">
                      <Avatar name={p.displayName} src={p.photoUrl} size={36} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-slate-900" title={p.displayName}>{p.displayName}</span>
                        <span className="block truncate text-xs text-slate-500">{[roleName(p.playerRole), p.battingStyle].filter(Boolean).join(' · ')}</span>
                      </span>
                      {p.jerseyNumber > 0 && <span className="shrink-0 rounded bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-600">#{p.jerseyNumber}</span>}
                      <ChevronRight className="size-4 shrink-0 text-slate-400" aria-hidden />
                    </button>
                    {canManage && (
                      <button type="button" onClick={() => setEditing(p)} aria-label={`Edit ${p.displayName}`} title="Edit player"
                        className="grid w-10 shrink-0 place-items-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:border-slate-400 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-brand">
                        <Pencil className="size-4" aria-hidden />
                      </button>
                    )}
                    {canManage && (
                      <button type="button" onClick={() => setRemoving(p)} aria-label={`Remove ${p.displayName} from ${teamName}`} title="Remove from team"
                        className="grid w-10 shrink-0 place-items-center rounded-lg border border-slate-200 bg-white text-slate-400 hover:border-red-300 hover:bg-red-50 hover:text-red-600 focus-visible:outline-2 focus-visible:outline-brand">
                        <UserMinus className="size-4" aria-hidden />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
      {editing && <PlayerModal key={editing === 'new' ? 'new' : editing.id} player={editing === 'new' ? null : editing} defaultTeamId={teamId} onClose={() => setEditing(null)} />}
      <ConfirmDialog open={!!removing} title={`Remove ${removing?.displayName ?? 'player'} from ${teamName}?`} confirmLabel="Remove from team" danger loading={setTeam.isPending}
        message="The player is not deleted: he stays on the Players page and can be added back, or to another team, at any time. Squads of matches already set up are not changed."
        onClose={() => setRemoving(null)} onConfirm={() => void remove()} />
    </section>
  )
}
