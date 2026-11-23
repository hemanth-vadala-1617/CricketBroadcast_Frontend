import type { MatchState, TeamLite } from '../../lib/types'
import { TeamShield } from './OverlayBits'

/** Which side won the toss, read from the toss text ("India won the toss and chose to bat"); null if it names neither. */
export function tossWinner(state: MatchState): TeamLite | null {
  const t = state.tossText?.toLowerCase() ?? ''
  if (!t) return null
  // the longer name first, so "India A" is not taken for "India"
  const teams = [state.homeTeam, state.awayTeam].sort((a, b) => b.name.length - a.name.length)
  return teams.find((x) => t.startsWith(x.name.toLowerCase())) ?? null
}

const FLIP_MS = 2600

/**
 * After the toss is recorded and until the match starts: a coin spins up, lands on the winner's badge, and the result
 * ("INDIA WON THE TOSS AND CHOSE TO BAT") slides in under it.
 */
export function TossCard({ state }: { state: MatchState }) {
  if (!state.tossText) return null
  const winner = tossWinner(state)
  const loser = winner && (winner.id === state.homeTeam.id ? state.awayTeam : state.homeTeam)
  const { theme } = state
  const face = (team: TeamLite | null, back: boolean) => (
    <span style={{
      position: 'absolute', inset: 0, borderRadius: '50%', backfaceVisibility: 'hidden', transform: back ? 'rotateY(180deg)' : undefined,
      background: 'radial-gradient(circle at 35% 30%, #fff7c2, #f5c542 45%, #b8860b 100%)', boxShadow: 'inset 0 0 0 10px #d4a017, inset 0 0 0 14px #fff1a8',
      display: 'grid', placeItems: 'center',
    }}>
      {team ? <TeamShield team={team} size={150} /> : <span className="font-display" style={{ fontSize: 80, fontWeight: 800, color: '#7a5b00' }}>?</span>}
    </span>
  )
  return (
    <div data-testid="toss-card" style={{ position: 'absolute', left: 0, right: 0, top: 230, display: 'flex', flexDirection: 'column', alignItems: 'center', color: '#fff' }}>
      <style>{`
        @keyframes toss-flip { 0% { transform: translateY(260px) rotateY(0deg) scale(.6) } 45% { transform: translateY(-120px) rotateY(1800deg) scale(1) }
          85% { transform: translateY(0) rotateY(3420deg) scale(1) } 92% { transform: translateY(-14px) rotateY(3600deg) } 100% { transform: translateY(0) rotateY(3600deg) } }
        @keyframes toss-shadow { 0%, 85% { opacity: .15; transform: scaleX(.5) } 45% { opacity: .05; transform: scaleX(.3) } 100% { opacity: .45; transform: scaleX(1) } }
        @keyframes toss-label { from { opacity: 0; transform: translateY(30px) } to { opacity: 1; transform: translateY(0) } }
      `}</style>
      <div style={{ perspective: 1200 }}>
        <div data-testid="toss-coin" style={{ position: 'relative', width: 240, height: 240, transformStyle: 'preserve-3d', animation: `toss-flip ${FLIP_MS}ms cubic-bezier(.3,.6,.4,1) both` }}>
          {face(winner, false)}
          {face(loser, true)}
        </div>
        <div aria-hidden style={{ width: 200, height: 24, margin: '18px auto 0', borderRadius: '50%', background: 'rgba(0,0,0,.8)', filter: 'blur(8px)', animation: `toss-shadow ${FLIP_MS}ms ease-out both` }} />
      </div>
      <div className="font-display" style={{ marginTop: 26, opacity: 0, animation: `toss-label 600ms ease-out ${FLIP_MS}ms both`, textAlign: 'center' }}>
        <div style={{ display: 'inline-block', padding: '6px 22px', borderRadius: 8, background: theme.accentColor, color: '#111', fontSize: 28, fontWeight: 800, letterSpacing: 6 }}>THE TOSS</div>
        <div data-testid="toss-result" style={{ marginTop: 14, padding: '16px 48px', borderRadius: 16, background: 'rgba(8,12,20,.9)', border: `3px solid ${theme.accentColor}`, fontSize: 52, fontWeight: 700, letterSpacing: 2, textTransform: 'uppercase', boxShadow: '0 20px 60px rgba(0,0,0,.5)' }}>
          {state.tossText}
        </div>
        <div style={{ marginTop: 12, fontSize: 30, fontWeight: 500, color: '#e2e8f0' }}>{`${state.homeTeam.name} vs ${state.awayTeam.name}`}</div>
      </div>
    </div>
  )
}
