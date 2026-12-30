import type { CSSProperties } from 'react'
import type { InningsOvers, MatchState, Shot } from '../../lib/types'

/** Start time of a card part's entrance (ms after the card appears): the parts of a card arrive one after another, not all at once. */
export const delay = (ms: number) => ({ '--d': `${ms}ms` }) as CSSProperties
export const shadow = 'drop-shadow(0 18px 36px rgba(0,0,0,.6))'
export const panel = (state: MatchState) => ({ border: `3px solid ${state.theme.accentColor}`, borderRadius: 16, overflow: 'hidden', background: `linear-gradient(160deg, color-mix(in srgb, ${state.theme.primaryColor} 55%, #04102e), #04102e 75%)` })
export const header = (state: MatchState) => ({ padding: '6px 24px', background: state.theme.accentColor, color: '#000', fontSize: 28, fontWeight: 700, letterSpacing: 5 } as const)
const fmt = (n: number | null | undefined) => (n == null || !Number.isFinite(n) ? '–' : n.toFixed(2))

/** The current partnership with each batter's share, and how the run rate compares (current, required, projected). */
export function PartnershipCard({ state }: { state: MatchState }) {
  const inn = state.innings
  if (!inn) return null
  const batters = inn.partnership.batters ?? []
  const total = batters.reduce((s, b) => s + b.runs, 0)
  const partnerRate = inn.partnership.balls > 0 ? (inn.partnership.runs * 6) / inn.partnership.balls : 0
  const stats: [string, string, boolean][] = [
    ['CURRENT RATE', fmt(inn.currentRunRate), true],
    ['PARTNERSHIP RATE', fmt(partnerRate), true],
    ['REQUIRED RATE', fmt(inn.requiredRunRate), inn.requiredRunRate != null],
    ['PROJECTED', inn.projectedScore > 0 ? String(Math.round(inn.projectedScore)) : '–', inn.requiredRunRate == null],
  ]
  return (
    <div data-testid="partnership-card" style={{ position: 'absolute', left: '50%', top: 298, transform: 'translateX(-50%)', width: 940, color: '#fff', filter: shadow }}>
      <div style={panel(state)}>
        <div className="font-display ov-slide-down" style={header(state)}>PARTNERSHIP · {inn.battingTeam.shortName}</div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 18, padding: '14px 28px 0' }}>
          <span className="font-display ov-popin" data-testid="partnership-runs" style={{ ...delay(150), display: 'inline-block', fontSize: 120, fontWeight: 800, lineHeight: 1, color: state.theme.accentColor }}>{inn.partnership.runs}</span>
          <span className="font-display" style={{ fontSize: 48, fontWeight: 600, letterSpacing: 2 }}>({inn.partnership.balls} BALLS)</span>
        </div>
        <div style={{ padding: '8px 28px 6px', display: 'flex', flexDirection: 'column', gap: 12 }}>
          {batters.map((b, i) => (
            <div key={b.playerId} data-testid="partner-share" className="ov-slide" style={{ display: 'flex', alignItems: 'center', gap: 20, ...delay(300 + i * 150) }}>
              <div className="font-display" style={{ width: 300, fontSize: 36, fontWeight: 600, letterSpacing: 1, textTransform: 'uppercase', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{b.shortName || b.name}</div>
              <div style={{ flex: 1, height: 34, borderRadius: 8, background: 'rgba(255,255,255,.15)', overflow: 'hidden' }}>
                <div className="ov-fill" style={{ width: `${total > 0 ? (b.runs / total) * 100 : 0}%`, height: '100%', background: state.theme.accentColor, opacity: .9, ...delay(500 + i * 150) }} />
              </div>
              <div className="font-display" style={{ width: 190, textAlign: 'right', fontSize: 38, fontWeight: 700 }}>{b.runs} <span style={{ fontWeight: 500, fontSize: 28, color: 'rgba(255,255,255,.75)' }}>({b.balls})</span></div>
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', margin: '10px 0 0', borderTop: '2px solid rgba(255,255,255,.2)' }}>
          {stats.filter((x) => x[2]).map(([label, value], i) => (
            <div key={label} data-testid="rate-stat" className="ov-in" style={{ flex: 1, textAlign: 'center', padding: '12px 6px 16px', ...delay(800 + i * 120) }}>
              <div className="font-display" style={{ fontSize: 22, letterSpacing: 3, color: 'rgba(255,255,255,.7)' }}>{label}</div>
              <div className="font-display" style={{ fontSize: 56, fontWeight: 700 }}>{value}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/** Cumulative runs after each over for two innings, wickets marked on the line: a worm. */
export function pickInnings(all: InningsOvers[]): InningsOvers[] {
  return all.filter((i) => i.overs.length > 0).slice(-2)
}
export function OverComparisonCard({ state }: { state: MatchState }) {
  const series = pickInnings(state.overComparison ?? [])
  if (series.length === 0) return null
  const W = 1040, H = 380, L = 70, R = 24, T = 20, B = 44
  const lines = series.map((s) => { let c = 0; return { s, pts: [{ over: 0, c: 0, w: 0 }, ...s.overs.map((o) => ({ over: o.over, c: (c += o.runs), w: o.wickets }))] } })
  const maxOver = Math.max(5, ...lines.map((l) => l.pts[l.pts.length - 1].over))
  const maxRuns = Math.max(20, ...lines.map((l) => l.pts[l.pts.length - 1].c))
  const yMax = Math.ceil(maxRuns / 20) * 20
  const x = (o: number) => L + ((W - L - R) * o) / maxOver
  const y = (r: number) => T + (H - T - B) * (1 - r / yMax)
  const colors = [state.theme.accentColor, '#ffffff']
  const colour = (i: number, c: string) => (i === 0 ? colors[0] : c && c.toLowerCase() !== colors[0].toLowerCase() ? c : colors[1])
  const ticks = Array.from({ length: yMax / 20 + 1 }, (_, i) => i * 20).filter((_, i, a) => a.length <= 9 || i % 2 === 0)
  return (
    <div data-testid="over-comparison" style={{ position: 'absolute', left: '50%', top: 298, transform: 'translateX(-50%)', width: 1140, color: '#fff', filter: shadow }}>
      <div style={panel(state)}>
        <div className="font-display" style={header(state)}>OVER BY OVER · RUNS</div>
        <div style={{ display: 'flex', gap: 40, padding: '10px 28px 0' }}>
          {lines.map(({ s, pts }, i) => (
            <div key={s.inningsNumber} data-testid="oc-legend" className="font-display" style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 34, fontWeight: 600 }}>
              <span style={{ width: 34, height: 8, borderRadius: 4, background: colour(i, s.color) }} />{s.teamShortName} {pts[pts.length - 1].c}/{pts.reduce((w, p) => w + p.w, 0)}
            </div>
          ))}
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label="Runs after each over" style={{ display: 'block', margin: '0 auto' }}>
          {ticks.map((t) => (<g key={t}><line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="rgba(255,255,255,.18)" /><text x={L - 12} y={y(t) + 8} textAnchor="end" fill="rgba(255,255,255,.75)" fontSize="24">{t}</text></g>))}
          {Array.from({ length: Math.floor(maxOver / 5) + 1 }, (_, i) => i * 5).map((o) => (<text key={o} x={x(o)} y={H - 12} textAnchor="middle" fill="rgba(255,255,255,.75)" fontSize="24">{o}</text>))}
          {lines.map(({ s, pts }, i) => (
            <g key={s.inningsNumber}>
              <polyline data-testid="oc-line" fill="none" stroke={colour(i, s.color)} strokeWidth="6" strokeLinejoin="round" points={pts.map((p) => `${x(p.over)},${y(p.c)}`).join(' ')} />
              {pts.filter((p) => p.w > 0).map((p) => (<circle key={p.over} cx={x(p.over)} cy={y(p.c)} r="11" fill="#e11d2e" stroke="#fff" strokeWidth="3" />))}
            </g>
          ))}
        </svg>
        <div className="font-display" style={{ padding: '0 28px 14px', fontSize: 22, letterSpacing: 3, color: 'rgba(255,255,255,.7)' }}>● WICKET FALLS IN THAT OVER</div>
      </div>
    </div>
  )
}

const KIND_COLOR: Record<Shot['kind'], string> = { Six: '#c084fc', Four: '#4ade80', Runs: '#ffffff', Dot: '#94a3b8', Wicket: '#ef4444' }
const LEGEND: [Shot['kind'], string][] = [['Six', 'SIX'], ['Four', 'FOUR'], ['Runs', 'RUNS'], ['Dot', 'DOT'], ['Wicket', 'OUT']]
const Legend = () => (
  <div className="font-display" style={{ display: 'flex', gap: 22, flexWrap: 'wrap', fontSize: 24, letterSpacing: 2 }}>
    {LEGEND.map(([k, label]) => (<span key={k} style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><span style={{ width: 16, height: 16, borderRadius: '50%', background: KIND_COLOR[k] }} />{label}</span>))}
  </div>
)

/** Shots filtered by the producer's pick: a batter (wagon wheel) or a bowler (pitch map); everyone when none is picked. */
export function pickedShots(state: MatchState, who: 'batter' | 'bowler'): { shots: Shot[]; name: string | null } {
  const all = state.innings?.shots ?? []
  const id = state.graphics[who === 'batter' ? 'WagonWheel' : 'PitchMap']?.payload?.playerId
  const sel = typeof id === 'string' && id ? all.filter((s) => (who === 'batter' ? s.batterId : s.bowlerId) === id) : all
  const first = sel[0]
  return { shots: sel, name: typeof id === 'string' && id && first ? (who === 'batter' ? first.batterName : first.bowlerName) : null }
}

/** Where the shots went: lines out from the batter in the middle of the ground. Up the picture is towards the bowler. */
export function WagonWheelCard({ state }: { state: MatchState }) {
  const { shots, name } = pickedShots(state, 'batter')
  const placed = shots.filter((s) => s.shotX != null && s.shotY != null)
  const R = 150, S = 330, c = S / 2
  const runs = placed.reduce((a, s) => a + s.runs, 0)
  return (
    <div data-testid="wagon-wheel" style={{ position: 'absolute', left: '50%', top: 290, transform: 'translateX(-50%)', width: 760, color: '#fff', filter: shadow }}>
      <div style={panel(state)}>
        <div className="font-display" style={header(state)}>WAGON WHEEL{name ? ` · ${name.toUpperCase()}` : ''}</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 24, padding: '8px 24px 10px' }}>
          <svg viewBox={`0 0 ${S} ${S}`} width={S} height={S} role="img" aria-label="Wagon wheel" style={{ display: 'block', flexShrink: 0 }}>
            <circle cx={c} cy={c} r={R} fill="#14532d" stroke="#fff" strokeWidth="4" />
            <circle cx={c} cy={c} r={R * 0.6} fill="none" stroke="rgba(255,255,255,.35)" strokeWidth="2" strokeDasharray="8 8" />
            <rect x={c - 9} y={c - 32} width="18" height="64" fill="#d6b27a" />
            {placed.map((s, i) => {
              const x = c + ((s.shotX as number) * R) / 100, y = c - ((s.shotY as number) * R) / 100
              return <line key={s.ballId} data-testid="wagon-line" data-kind={s.kind} className="ov-fire" pathLength={1} style={delay(400 + Math.min(i, 24) * 160)} x1={c} y1={c} x2={x} y2={y} stroke={KIND_COLOR[s.kind]} strokeWidth={s.kind === 'Dot' ? 3 : 6} strokeLinecap="round" opacity=".95" />
            })}
          </svg>
          <div style={{ flex: 1 }}>
            <div className="font-display" data-testid="wagon-summary" style={{ fontSize: 40, fontWeight: 700, letterSpacing: 2, lineHeight: 1.1 }}>{placed.length} SHOTS · {runs} RUNS</div>
            <div style={{ marginTop: 18 }}><Legend /></div>
          </div>
        </div>
      </div>
    </div>
  )
}

const BANDS: [string, number, number][] = [['SHORT', 45, 100], ['GOOD', 25, 45], ['FULL', 10, 25], ['YORKER', 0, 10]]
/** Where the deliveries pitched, on a top-down pitch: the bowler's end at the top, the batter at the bottom. */
export function PitchMapCard({ state }: { state: MatchState }) {
  const { shots, name } = pickedShots(state, 'bowler')
  const placed = shots.filter((s) => s.pitchX != null && s.pitchY != null)
  const W = 320, H = 400, PX = 96, PW = W - 2 * PX
  const y = (len: number) => H - (len / 100) * H
  const wk = placed.filter((s) => s.kind === 'Wicket').length
  return (
    <div data-testid="pitch-map" style={{ position: 'absolute', left: '50%', top: 290, transform: 'translateX(-50%)', width: 640, color: '#fff', filter: shadow }}>
      <div style={panel(state)}>
        <div className="font-display" style={header(state)}>PITCH MAP{name ? ` · ${name.toUpperCase()}` : ''}</div>
        <div style={{ display: 'flex', gap: 24, padding: '10px 24px 4px', alignItems: 'center' }}>
          <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} preserveAspectRatio="none" role="img" aria-label="Pitch map">
            <rect x={PX} y="0" width={PW} height={H} fill="#d6b27a" />
            {BANDS.map(([label, from, to]) => (
              <g key={label}><line x1={PX} x2={PX + PW} y1={y(to)} y2={y(to)} stroke="rgba(0,0,0,.35)" strokeWidth="2" strokeDasharray="6 6" /><text x={PX - 8} y={(y(from) + y(to)) / 2 + 6} textAnchor="end" fill="rgba(255,255,255,.8)" fontSize="18">{label}</text></g>
            ))}
            <line x1={PX} x2={PX + PW} y1={y(0) - 4} y2={y(0) - 4} stroke="#fff" strokeWidth="4" />
            {placed.map((s, i) => (
              <circle key={s.ballId} data-testid="pitch-dot" data-kind={s.kind} className="ov-dropin" style={delay(300 + Math.min(i, 24) * 140)} cx={PX + PW / 2 + ((s.pitchX as number) * PW) / 200} cy={y(s.pitchY as number)} r="12" fill={KIND_COLOR[s.kind]} stroke="#000" strokeWidth="2" opacity=".95" />
            ))}
          </svg>
          <div style={{ flex: 1 }}>
            <div className="font-display" data-testid="pitch-summary" style={{ fontSize: 40, fontWeight: 700, letterSpacing: 2, lineHeight: 1.1 }}>{placed.length} BALLS{wk > 0 ? ` · ${wk} WKT` : ''}</div>
            <div style={{ marginTop: 18 }}><Legend /></div>
          </div>
        </div>
      </div>
    </div>
  )
}
