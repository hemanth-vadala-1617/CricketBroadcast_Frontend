import type { Player, PlayerInput } from '../../lib/types'

/** The player as the API takes it back, with only his team changed (everything else is kept as it is). */
export function withTeam(p: Player, teamId: string | null): PlayerInput {
  const { id: _id, currentTeamName: _name, ...rest } = p
  return { ...rest, currentTeamId: teamId }
}
