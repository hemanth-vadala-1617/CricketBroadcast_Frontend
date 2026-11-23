import type { Batter, TeamLite, Theme } from '../../lib/types'
import { BatIcon, PlayerAvatar } from './OverlayBits'

/** Twin Shields: three cards (two batters, the bowler) side by side across the bottom, above the stats footer. */
export const CARD_W = 597
export const CARD_H = 196
export const CARD_GAP = 24

/** The colour a card wears: the team's own colour when the theme uses team colours, else the theme's. */
export function cardColor(team: TeamLite, theme: Theme, fallback: string): string {
  return theme.useTeamColors ? (team.primaryColor ?? fallback) : fallback
}

export function CardShell({ label, color, theme, marker, out, photo, big, small, pills, name }: {
  label: string; color: string; theme: Theme; marker?: boolean; out?: string
  photo: { name: string; url: string | null }; name: string; big: string; small: string; pills: string[]
}) {
  return (
    <div style={{ position: 'relative', width: CARD_W, height: CARD_H, color: '#fff', display: 'flex', alignItems: 'center', gap: 22, padding: '0 22px', boxSizing: 'border-box', borderRadius: '22px 22px 22px 0', background: `linear-gradient(120deg, color-mix(in srgb, ${color} 55%, #000), ${color})`, boxShadow: '0 18px 40px rgba(0,0,0,.5)' }}>
      <PlayerAvatar photoUrl={photo.url} size={150} ring={`linear-gradient(135deg, ${theme.accentColor}, rgba(255,255,255,.6))`} label={photo.name} />
      <div style={{ minWidth: 0, flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="font-display" style={{ fontSize: 20, fontWeight: 700, letterSpacing: 5, color: theme.accentColor }}>{label}</span>
          {out && <span data-testid="out-badge" className="font-display" style={{ marginLeft: 'auto', padding: '0 14px', borderRadius: 6, background: '#dc2626', fontSize: 24, fontWeight: 700, letterSpacing: 3 }}>{out}</span>}
          {marker && !out && <span data-testid="strike-marker" style={{ marginLeft: 'auto' }}><BatIcon size={30} color="#4ade80" /></span>}
        </span>
        <span className="font-display" style={{ fontSize: 40, fontWeight: 700, lineHeight: 1, textTransform: 'uppercase', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{name}</span>
        <span className="font-display" data-testid="card-figures" style={{ fontSize: 64, fontWeight: 800, lineHeight: 1, whiteSpace: 'nowrap' }}>
          {big}<span style={{ fontSize: 32, color: theme.accentColor }}>{` ${small}`}</span>
        </span>
        <span style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {pills.map((p) => <span key={p} className="font-display" style={{ padding: '1px 12px', borderRadius: 999, background: 'rgba(255,255,255,.16)', fontSize: 22, fontWeight: 700, whiteSpace: 'nowrap' }}>{p}</span>)}
        </span>
      </div>
    </div>
  )
}

export function BatterCard({ batter, team, theme, out, detail }: { batter: Batter; team: TeamLite; theme: Theme; out?: string; detail?: string }) {
  return (
    <CardShell
      label="BATTING" color={cardColor(team, theme, theme.primaryColor)} theme={theme} marker={batter.onStrike} out={out}
      photo={{ name: batter.name, url: batter.photoUrl }} name={batter.name} big={String(batter.runs)} small={`(${batter.balls})`}
      pills={detail ? [detail] : [`4s ${batter.fours}`, `6s ${batter.sixes}`, `SR ${batter.strikeRate.toFixed(2)}`]}
    />
  )
}
