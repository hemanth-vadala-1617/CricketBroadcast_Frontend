import type { MatchState } from '../../lib/types'
import { ChannelLogo } from './ChannelLogo'
import { LiveBadge } from './LiveBadge'
import { TIMELINE_H, TIMELINE_TOP } from './TimelineBar'

/** "WIN %  IND 62 · NZ 38" with a split bar under it (the draw in the middle for a Test). Nothing when the producer has not set it. */
export function WinChip({ state }: { state: MatchState }) {
  const { home, draw, away } = state.winProbability
  const total = home + draw + away
  if (total === 0) return null
  const { theme } = state
  const parts = [
    { key: 'home', text: `${state.homeTeam.shortName} ${home}%`, pct: home, color: state.homeTeam.primaryColor ?? theme.primaryColor },
    ...(state.isTest ? [{ key: 'draw', text: `DRAW ${draw}%`, pct: draw, color: '#94a3b8' }] : []),
    { key: 'away', text: `${state.awayTeam.shortName} ${away}%`, pct: away, color: state.awayTeam.primaryColor ?? theme.secondaryColor },
  ]
  return (
    <div data-testid="win-probability" className="font-display" style={{ height: 46, display: 'flex', alignItems: 'center', gap: 14, padding: '0 16px', borderRadius: 8, background: 'rgba(11,18,32,.92)', border: `2px solid ${theme.accentColor}`, boxShadow: '0 4px 14px rgba(0,0,0,.45)', color: '#fff', flexShrink: 0, boxSizing: 'border-box' }}>
      <span style={{ fontSize: 16, fontWeight: 700, letterSpacing: 3, color: theme.accentColor, lineHeight: 1.05, textAlign: 'center' }}>WIN<br />PROB</span>
      <span style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <span style={{ display: 'flex', gap: 16, fontSize: 22, fontWeight: 700, letterSpacing: 1, lineHeight: 1, whiteSpace: 'nowrap' }}>
          {parts.map((p) => <span key={p.key}>{p.text}</span>)}
        </span>
        <span aria-hidden style={{ display: 'flex', height: 5, borderRadius: 3, overflow: 'hidden', background: '#334155' }}>
          {parts.map((p) => <span key={p.key} style={{ width: `${(p.pct / total) * 100}%`, background: p.color }} />)}
        </span>
      </span>
    </div>
  )
}

/**
 * The right end of the over-timeline row: win probability, LIVE, the channel's round logo (left to right).
 * Rendered in the normal stacking order (no z-index), so pop-up panels (scorecard, line-ups, photo, break card) cover it.
 */
export function LiveRow({ state, showWin }: { state: MatchState; showWin: boolean }) {
  return (
    <div data-testid="live-row" style={{ position: 'absolute', right: 40, top: TIMELINE_TOP, height: TIMELINE_H, display: 'flex', alignItems: 'center', gap: 14 }}>
      {showWin && <WinChip state={state} />}
      <LiveBadge state={state} />
      <ChannelLogo state={state} />
    </div>
  )
}
