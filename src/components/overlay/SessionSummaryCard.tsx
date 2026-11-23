import type { MatchState, SessionFigures } from '../../lib/types'

const GOLD = '#fbbf24'
const TEAL = '#22d3ee'

/** Should the session summary be on air: the producer switched it on, it is a Test, and today's sessions are known. */
export function showSessionSummary(state: MatchState): boolean {
  return state.graphics.SessionSummary?.isVisible === true && state.isTest && (state.testClock?.sessions?.length ?? 0) > 0
}

function Box({ s, live }: { s: SessionFigures; live: boolean }) {
  const current = s.isCurrent
  if (!s.started) {
    return (
      <div data-testid={`session-${s.session}`} style={{ flex: 1, height: 132, borderRadius: 10, border: '1px solid rgba(148,163,184,.25)', background: 'rgba(15,23,42,.45)', display: 'grid', placeItems: 'center' }}>
        <span className="font-display" style={{ fontSize: 26, fontWeight: 700, letterSpacing: 3, color: 'rgba(148,163,184,.55)' }}>{`SESSION ${s.session}`}</span>
      </div>
    )
  }
  return (
    <div data-testid={`session-${s.session}`} style={{
      flex: 1, height: 132, borderRadius: 10, padding: '14px 20px', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 4,
      border: `2px solid ${current ? GOLD : 'rgba(148,163,184,.45)'}`,
      background: current ? 'linear-gradient(180deg, rgba(251,191,36,.16), rgba(15,23,42,.6))' : 'rgba(15,23,42,.6)',
      boxShadow: current ? '0 0 16px rgba(251,191,36,.35)' : 'none',
    }}>
      <span className="font-display" style={{ fontSize: 20, fontWeight: 700, letterSpacing: 2, color: current ? GOLD : '#cbd5e1' }}>{`SESSION ${s.session}${current && live ? ' · LIVE' : ''}`}</span>
      <span className="font-display" data-testid={`session-${s.session}-score`} style={{ fontSize: 56, fontWeight: 800, lineHeight: 1, color: current ? GOLD : '#fff' }}>{`${s.runs}/${s.wickets}`}</span>
      <span className="font-display" style={{ fontSize: 20, fontWeight: 600, color: '#e2e8f0' }}>{`${s.overs} OV · RR ${s.runRate.toFixed(2)}`}</span>
    </div>
  )
}

/** Test matches: today's sessions side by side (runs/wickets, overs, run rate), the session in progress in gold, later ones greyed. */
export function SessionSummaryCard({ state }: { state: MatchState }) {
  const clock = state.testClock
  const sessions = clock?.sessions ?? []
  if (!clock || sessions.length === 0) return null
  const live = state.status === 'Live'
  return (
    <div data-testid="session-summary" className="anim-pop" style={{ position: 'absolute', left: 460, top: 380, width: 1000, boxSizing: 'border-box', padding: '20px 24px 24px', borderRadius: 16, background: 'rgba(8,15,32,.86)', border: `2px solid ${TEAL}`, boxShadow: `0 0 22px rgba(34,211,238,.35), 0 20px 50px rgba(0,0,0,.5)`, color: '#fff' }}>
      <div className="font-display" style={{ fontSize: 24, fontWeight: 700, letterSpacing: 5, color: TEAL, marginBottom: 14 }}>{`DAY ${clock.day} · SESSION SUMMARY`}</div>
      <div style={{ display: 'flex', gap: 14 }}>
        {sessions.map((s) => <Box key={s.session} s={s} live={live} />)}
      </div>
    </div>
  )
}
