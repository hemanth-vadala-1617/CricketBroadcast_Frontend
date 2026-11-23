import type { Bowler, TeamLite, Theme } from '../../lib/types'
import { CardShell, cardColor } from './BatterCard'

export function BowlerCard({ bowler, team, theme }: { bowler: Bowler; team: TeamLite; theme: Theme }) {
  return (
    <CardShell
      label="BOWLING" color={cardColor(team, theme, theme.secondaryColor)} theme={theme} photo={{ name: bowler.name, url: bowler.photoUrl }}
      name={bowler.name} big={`${bowler.wickets}-${bowler.runs}`} small={`(${bowler.overs})`}
      pills={[`ECON ${bowler.economy.toFixed(2)}`, ...(bowler.maidens > 0 ? [`MDNS ${bowler.maidens}`] : [])]}
    />
  )
}
