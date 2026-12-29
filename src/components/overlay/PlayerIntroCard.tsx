import type { LineupPlayer, MatchState } from '../../lib/types'
import { assetUrl, contrastText } from '../../lib/utils'
import { initials } from '../../lib/matchSummary'
import { header, panel, shadow } from './StatsCards'

const ROLE: Record<string, string> = { Batter: 'BATTER', Bowler: 'BOWLER', AllRounder: 'ALL-ROUNDER', WicketKeeper: 'WICKET-KEEPER' }

/** The player the producer picked, with the XI he belongs to, or null when he is not in either XI. */
export function introPick(state: MatchState): { player: LineupPlayer; xi: LineupPlayer[]; teamName: string; teamColor: string; index: number } | null {
  const id = state.graphics.PlayerIntro?.payload?.playerId
  if (typeof id !== 'string') return null
  for (const l of [state.lineups.home, state.lineups.away]) {
    const index = l.players.findIndex((p) => p.playerId === id)
    if (index >= 0) return { player: l.players[index]!, xi: l.players, teamName: l.team.name, teamColor: l.team.primaryColor ?? state.theme.primaryColor, index }
  }
  return null
}

const num = (n: number | null | undefined, digits = 0) => (n == null ? null : digits ? n.toFixed(digits) : n.toLocaleString('en-US'))

function Face({ p, color, size }: { p: LineupPlayer; color: string; size: number }) {
  return (
    <div style={{ width: size, height: size, borderRadius: '50%', margin: '0 auto', background: color, border: `${Math.max(4, size / 36)}px solid #ffffff`, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', color: contrastText(color), fontSize: size * 0.4, fontWeight: 700, flex: 'none' }} className="font-display">
      {p.photoUrl ? <img src={assetUrl(p.photoUrl)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : initials(p.displayName)}
    </div>
  )
}

function Traits({ title, color, items, good }: { title: string; color: string; items: string[]; good: boolean }) {
  return (
    <div data-testid={good ? 'intro-strengths' : 'intro-weaknesses'} style={{ flex: 1, minWidth: 0, borderRadius: 16, background: 'rgba(255,255,255,.06)', borderTop: `6px solid ${color}`, padding: '18px 26px 10px' }}>
      <div className="font-display" style={{ fontSize: 32, letterSpacing: 6, color, fontWeight: 700, marginBottom: 8 }}>{good ? '▲' : '▼'} {title}</div>
      {items.length === 0
        ? <div style={{ fontSize: 26, color: '#9aa6b8', padding: '12px 0', borderTop: '1px solid rgba(255,255,255,.12)' }}>Nothing added yet</div>
        : items.slice(0, 3).map((t, i) => (
          <div key={t} data-testid="intro-trait" style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '18px 0', borderTop: '1px solid rgba(255,255,255,.12)', fontSize: 36, fontWeight: 600 }}>
            <span style={{ width: 38, height: 38, borderRadius: '50%', background: color, color: '#04101a', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, fontWeight: 700, flex: 'none' }}>{i + 1}</span>
            <span style={{ minWidth: 0 }}>{t}</span>
          </div>
        ))}
    </div>
  )
}

/** One player of the XI in the spotlight: photo, career figures, strengths and weaknesses, and the XI along the bottom. */
export function PlayerIntroCard({ state }: { state: MatchState }) {
  const pick = introPick(state)
  if (!pick) return null
  const { player: p, xi, teamName, teamColor, index } = pick
  const stats = ([[num(p.careerRuns), 'RUNS'], [num(p.careerAverage, 1), 'AVG'], [num(p.careerStrikeRate, 1), 'S/R'], [num(p.careerHundreds), '100s']] as [string | null, string][]).filter(([v]) => v !== null)
  const role = [ROLE[p.role ?? ''] ?? null, p.role === 'Bowler' ? p.bowlingStyle : p.battingStyle].filter(Boolean).join(' · ')
  const tag = [p.jerseyNumber ? `#${p.jerseyNumber}` : null, p.isCaptain ? 'CAPTAIN' : null, p.isWicketKeeper ? 'KEEPER' : null].filter(Boolean).join(' · ')
  return (
    <div data-testid="player-intro" style={{ position: 'absolute', left: '50%', top: 130, transform: 'translateX(-50%)', width: 1700, color: '#fff', filter: shadow }}>
      <div style={panel(state)}>
        <div className="font-display" style={{ ...header(state), display: 'flex', justifyContent: 'space-between' }}>
          <span data-testid="intro-position">{teamName.toUpperCase()} · PLAYER {index + 1} OF {xi.length}</span><span style={{ fontWeight: 500 }}>{role}</span>
        </div>
        <div style={{ display: 'flex' }}>
          <div style={{ width: 520, padding: '30px 0', textAlign: 'center', borderRight: '2px solid rgba(255,255,255,.14)', background: 'linear-gradient(180deg,rgba(29,78,216,.3),rgba(29,78,216,0))' }}>
            <Face p={p} color={teamColor} size={290} />
            <div className="font-display" data-testid="intro-name" style={{ fontSize: 66, fontWeight: 700, marginTop: 18, lineHeight: 1, textTransform: 'uppercase', padding: '0 16px' }}>{p.displayName}</div>
            {tag && <div style={{ display: 'inline-block', marginTop: 12, padding: '5px 18px', borderRadius: 8, background: 'rgba(255,212,0,.16)', border: '1.5px solid #ffd400', color: '#ffd400', fontSize: 22, letterSpacing: 5, fontWeight: 700 }}>{tag}</div>}
            {stats.length > 0 && (
              <div data-testid="intro-stats" style={{ display: 'flex', justifyContent: 'center', gap: 30, marginTop: 26 }}>
                {stats.map(([v, l]) => (
                  <div key={l} style={{ textAlign: 'center' }}>
                    <div className="font-display" style={{ fontSize: 44, fontWeight: 700, color: '#ffd400', lineHeight: 1 }}>{v}</div>
                    <div style={{ fontSize: 17, letterSpacing: 4, color: '#cbd5e1', fontWeight: 700, marginTop: 6 }}>{l}</div>
                  </div>
                ))}
              </div>
            )}
            {p.careerLabel && stats.length > 0 && <div style={{ fontSize: 17, letterSpacing: 4, color: '#9aa6b8', fontWeight: 700, marginTop: 10 }}>CAREER · {p.careerLabel.toUpperCase()}{p.careerMatches ? ` · ${p.careerMatches} M` : ''}</div>}
          </div>
          <div style={{ flex: 1, padding: '26px 34px 22px', display: 'flex', gap: 22, alignItems: 'stretch' }}>
            <Traits title="STRENGTHS" color="#4ade80" items={p.strengths ?? []} good />
            <Traits title="WEAKNESSES" color="#f87171" items={p.weaknesses ?? []} good={false} />
          </div>
        </div>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', padding: '16px 28px 22px', background: 'rgba(0,0,0,.28)' }}>
          {xi.map((x, i) => (
            <div key={x.playerId} data-testid="intro-xi" data-current={i === index} style={{ width: 140, height: 150, borderRadius: 12, background: i === index ? 'rgba(255,212,0,.2)' : 'rgba(255,255,255,.08)', border: `2px solid ${i === index ? '#ffd400' : 'rgba(255,255,255,.18)'}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8, flex: 'none' }}>
              <Face p={x} color={teamColor} size={64} />
              <div className="font-display" style={{ fontSize: 18, fontWeight: 600, textAlign: 'center', padding: '0 6px', textTransform: 'uppercase', lineHeight: 1.1 }}>{x.displayName}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
