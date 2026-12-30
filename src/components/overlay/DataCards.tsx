import type { InningsScorecard, Matchup, MatchState } from '../../lib/types'
import { assetUrl, contrastText } from '../../lib/utils'
import { buildSummary, initials } from '../../lib/matchSummary'
import { delay, header, panel, pickInnings, shadow } from './StatsCards'

const BALL_FACE: Record<string, [string, string]> = { Four: ['#2fb85a', '#fff'], Six: ['#a855f7', '#fff'], Wicket: ['#e11d2e', '#fff'], Dot: ['#3a4558', '#cbd5e1'], Runs: ['#ffffff', '#0a0f1a'] }
const face = (kind: string): [string, string] => BALL_FACE[kind] ?? (['Wide', 'NoBall'].includes(kind) ? ['#f59e0b', '#1a1200'] : ['#e2e8f0', '#0a0f1a'])
const label = { fontSize: 20, letterSpacing: 5, color: '#9aa6b8', fontWeight: 700 } as const

function Avatar({ name, photoUrl, color, size = 190 }: { name: string; photoUrl?: string | null; color: string; size?: number }) {
  return (
    <div style={{ width: size, height: size, borderRadius: '50%', margin: '0 auto', background: color, border: '6px solid #ffd400', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', color: contrastText(color), fontSize: size * 0.42, fontWeight: 700 }} className="font-display">
      {photoUrl ? <img src={assetUrl(photoUrl)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : initials(name)}
    </div>
  )
}

interface Person { id: string; name: string; shortName: string; photoUrl: string | null }
/** A player the match knows about (at the crease, or in either XI), by id. */
export function findPerson(state: MatchState, id: string | null | undefined): Person | null {
  if (!id) return null
  const inn = state.innings
  const pool: Person[] = [
    ...[inn?.striker, inn?.nonStriker, inn?.bowler].filter((x): x is NonNullable<typeof x> => !!x).map((x) => ({ id: x.playerId, name: x.name, shortName: x.shortName, photoUrl: x.photoUrl })),
    ...state.actions.battingXI.concat(state.actions.fieldingXI).map((x) => ({ id: x.id, name: x.name, shortName: x.shortName, photoUrl: x.photoUrl })),
  ]
  return pool.find((x) => x.id === id) ?? null
}

/** The pair the head-to-head card is about: the producer's pick, else the batter on strike and the bowler. */
export function pickedMatchup(state: MatchState): { batter: Person; bowler: Person; stats: Matchup | null } | null {
  const inn = state.innings
  if (!inn) return null
  const payload = state.graphics.HeadToHead?.payload
  const pick = (k: string) => (typeof payload?.[k] === 'string' && payload[k] ? (payload[k] as string) : null)
  const batterId = pick('batterId') ?? inn.striker?.playerId ?? null
  const bowlerId = pick('bowlerId') ?? inn.bowler?.playerId ?? null
  const batter = findPerson(state, batterId); const bowler = findPerson(state, bowlerId)
  if (!batter || !bowler) return null
  const stats = (inn.matchups ?? []).find((m) => m.batterId === batter.id && m.bowlerId === bowler.id) ?? null
  return { batter, bowler, stats }
}

/** How the contest stands: the batter's runs against the bowler's dots and wickets (a wicket counts as ten dots). 50 when nothing has happened. */
export function batterShare(m: Pick<Matchup, 'runs' | 'dots' | 'outs'> | null): number {
  if (!m) return 50
  const bat = m.runs, bowl = m.dots + 10 * m.outs
  return bat + bowl === 0 ? 50 : Math.max(5, Math.min(95, Math.round((100 * bat) / (bat + bowl))))
}

export function HeadToHeadCard({ state }: { state: MatchState }) {
  const pair = pickedMatchup(state)
  if (!pair) return null
  const { batter, bowler } = pair
  const m = pair.stats ?? { runs: 0, balls: 0, dots: 0, fours: 0, sixes: 0, outs: 0, chips: [] as Matchup['chips'] }
  const inn = state.innings!
  const batColor = inn.battingTeam.primaryColor || state.theme.primaryColor
  const bowlColor = inn.bowlingTeam.primaryColor || state.theme.secondaryColor
  const share = batterShare(pair.stats)
  const sr = m.balls > 0 ? ((m.runs * 100) / m.balls).toFixed(1) : '–'
  const stats: [string, string | number][] = [['DOT BALLS', m.dots], ['FOURS', m.fours], ['SIXES', m.sixes], ['STRIKE RATE', sr], ['DISMISSED', m.outs]]
  return (
    <div data-testid="head-to-head" style={{ position: 'absolute', left: '50%', top: 262, transform: 'translateX(-50%)', width: 1300, color: '#fff', filter: shadow }}>
      <div style={panel(state)}>
        <div className="font-display ov-slide-down" style={{ ...header(state), display: 'flex', justifyContent: 'space-between' }}><span>HEAD TO HEAD · THIS MATCH</span><span style={{ fontWeight: 500 }}>{inn.overs} OV</span></div>
        <div style={{ display: 'flex', alignItems: 'center', padding: '16px 36px 4px' }}>
          <div className="ov-popin" style={{ width: 330, textAlign: 'center', ...delay(150) }}>
            <Avatar name={batter.name} photoUrl={batter.photoUrl} color={batColor} size={130} />
            <div className="font-display" data-testid="h2h-batter" style={{ fontSize: 40, fontWeight: 700, marginTop: 8, textTransform: 'uppercase', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{batter.shortName || batter.name}</div>
            <div style={{ fontSize: 20, letterSpacing: 5, color: '#9fe3c4', fontWeight: 700 }}>BATTING · {inn.battingTeam.shortName}</div>
          </div>
          <div className="ov-in" style={{ flex: 1, textAlign: 'center', ...delay(300) }}>
            <div className="font-display" style={{ fontSize: 100, fontWeight: 700, color: state.theme.accentColor, lineHeight: 1 }}><span data-testid="h2h-runs">{m.runs}</span><span style={{ fontSize: 46, color: '#fff' }}> (<span data-testid="h2h-balls">{m.balls}</span>)</span></div>
            <div style={label}>RUNS OFF BALLS</div>
            <div style={{ margin: '10px 40px 0', height: 22, borderRadius: 13, overflow: 'hidden', display: 'flex' }}><div data-testid="h2h-bar" className="ov-fill" style={{ width: `${share}%`, background: '#2fb85a', ...delay(700) }} /><div style={{ flex: 1, background: '#a24cc9' }} /></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', margin: '6px 40px 0', fontSize: 18, letterSpacing: 3, fontWeight: 700 }}><span style={{ color: '#9fe3c4' }}>BATTER {share}%</span><span style={{ color: '#d9a6ee' }}>BOWLER {100 - share}%</span></div>
          </div>
          <div className="ov-popin" style={{ width: 330, textAlign: 'center', ...delay(250) }}>
            <Avatar name={bowler.name} photoUrl={bowler.photoUrl} color={bowlColor} size={130} />
            <div className="font-display" data-testid="h2h-bowler" style={{ fontSize: 40, fontWeight: 700, marginTop: 8, textTransform: 'uppercase', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{bowler.shortName || bowler.name}</div>
            <div style={{ fontSize: 20, letterSpacing: 5, color: '#d9a6ee', fontWeight: 700 }}>BOWLING · {inn.bowlingTeam.shortName}</div>
          </div>
        </div>
        <div style={{ display: 'flex', margin: '8px 36px 0', borderTop: '2px solid rgba(255,255,255,.2)' }}>
          {stats.map(([l, v], i) => (
            <div key={l} data-testid="h2h-stat" className="ov-in" style={{ flex: 1, textAlign: 'center', padding: '8px 0', ...delay(900 + i * 110) }}>
              <div className="font-display" style={{ fontSize: 48, fontWeight: 700 }}>{v}</div>
              <div style={{ ...label, fontSize: 18, letterSpacing: 4 }}>{l}</div>
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '2px 36px 18px', minHeight: 56 }}>
          <span style={{ ...label, marginRight: 8 }}>BALL BY BALL</span>
          {m.chips.length === 0 && <span style={{ fontSize: 22, color: '#cbd5e1' }}>Not met yet</span>}
          {m.chips.map((c, i) => { const [bg, fg] = face(c.kind); return <span key={i} data-testid="h2h-chip" style={{ ...delay(1400 + i * 70), width: 50, height: 50, borderRadius: '50%', background: bg, color: fg, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, fontWeight: 700 }} className="font-display ov-popin">{c.label === '0' ? '•' : c.label}</span> })}
        </div>
      </div>
    </div>
  )
}

/** The worm's points for one innings: the score after each over, starting from nothing. */
export function wormPoints(overs: { over: number; runs: number; wickets: number }[]) {
  let c = 0
  return [{ over: 0, c: 0, w: 0 }, ...overs.map((o) => ({ over: o.over, c: (c += o.runs), w: o.wickets }))]
}

export function WinWormCard({ state }: { state: MatchState }) {
  const series = pickInnings(state.overComparison ?? [])
  if (series.length === 0) return null
  const est = state.winEstimate
  const manual = state.winProbability
  const manualTotal = manual.home + manual.draw + manual.away
  const W = 960, H = 340, L = 70, R = 20, T = 20, B = 40
  const lines = series.map((s) => ({ s, pts: wormPoints(s.overs) }))
  const maxOver = Math.max(state.oversPerInnings || 0, 5, ...lines.map((l) => l.pts[l.pts.length - 1].over))
  const maxRuns = Math.max(40, ...lines.map((l) => l.pts[l.pts.length - 1].c))
  const yMax = Math.ceil(maxRuns / 50) * 50
  const x = (o: number) => L + ((W - L - R) * o) / maxOver
  const y = (r: number) => T + (H - T - B) * (1 - r / yMax)
  const colour = (i: number, c: string) => (i === 0 ? '#f2c230' : c && c.toLowerCase() !== '#f2c230' ? c : '#5b94ff')
  const colours = lines.map((l, i) => colour(i, l.s.color))
  const yTicks = Array.from({ length: yMax / 50 + 1 }, (_, i) => i * 50)
  const xTicks = Array.from({ length: Math.floor(maxOver / 5) + 1 }, (_, i) => i * 5)

  // who the percentages belong to: the automatic chase estimate, else the producer's own figures
  let left: { name: string; pct: number; color: string } | null = null, right: { name: string; pct: number; color: string } | null = null, history: number[] = []
  if (est?.available) {
    const batIdx = lines.findIndex((l) => l.s.teamShortName === est.battingShortName)
    left = { name: est.battingShortName, pct: est.battingPercent, color: colours[batIdx >= 0 ? batIdx : lines.length - 1] ?? '#5b94ff' }
    right = { name: est.bowlingShortName, pct: 100 - est.battingPercent, color: colours[batIdx === 0 ? 1 : 0] ?? '#f2c230' }
    history = est.history
  } else if (manualTotal > 0) {
    left = { name: state.homeTeam.shortName, pct: manual.home, color: state.homeTeam.primaryColor || '#5b94ff' }
    right = { name: state.awayTeam.shortName, pct: manual.away, color: state.awayTeam.primaryColor || '#f2c230' }
  }
  const px = (i: number) => (history.length > 1 ? (i / (history.length - 1)) * 400 : 0), py = (p: number) => 170 - p * 1.7
  const innState = state.innings
  return (
    <div data-testid="win-worm" style={{ position: 'absolute', left: '50%', top: 290, transform: 'translateX(-50%)', width: 1540, color: '#fff', filter: shadow }}>
      <div style={panel(state)}>
        <div className="font-display" style={{ ...header(state), display: 'flex', justifyContent: 'space-between' }}><span>RUN-RATE WORM{left ? ' · WIN PROBABILITY' : ''}</span><span style={{ fontWeight: 500 }}>{innState ? `AFTER ${innState.overs} OVERS` : ''}</span></div>
        <div style={{ display: 'flex' }}>
          <div style={{ width: left ? 1020 : 1500, padding: '18px 24px 14px 30px', margin: left ? undefined : '0 auto' }}>
            <div className="font-display" style={{ display: 'flex', gap: 44, fontSize: 36, fontWeight: 600, marginBottom: 4 }}>
              {lines.map(({ s, pts }, i) => (
                <span key={s.inningsNumber} data-testid="worm-legend" style={{ display: 'flex', alignItems: 'center', gap: 12 }}><span style={{ width: 44, height: 8, borderRadius: 4, background: colours[i] }} />{s.teamShortName} {pts[pts.length - 1].c}/{pts.reduce((a, p) => a + p.w, 0)}</span>
              ))}
              <span style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 26, color: '#cbd5e1' }}><span style={{ width: 18, height: 18, borderRadius: '50%', background: '#e11d2e', border: '3px solid #fff', boxSizing: 'border-box' }} />WICKET</span>
            </div>
            <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label="Runs after each over for both innings" style={{ display: 'block' }}>
              {yTicks.map((t) => (<g key={t}><line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="rgba(255,255,255,.16)" /><text x={L - 12} y={y(t) + 8} textAnchor="end" fill="#cbd5e1" fontSize="24">{t}</text></g>))}
              {xTicks.map((o) => (<text key={o} x={x(o)} y={H - 6} textAnchor="middle" fill="#cbd5e1" fontSize="24">{o}</text>))}
              {lines.map(({ s, pts }, i) => (
                <g key={s.inningsNumber}>
                  <polyline data-testid="worm-line" className="ov-draw" pathLength={1} style={delay(300 + i * 500)} fill="none" stroke={colours[i]} strokeWidth="7" strokeLinejoin="round" strokeLinecap="round" points={pts.map((p) => `${x(p.over)},${y(p.c)}`).join(' ')} />
                  {pts.filter((p) => p.w > 0).map((p) => (<circle key={p.over} data-testid="worm-wicket" className="ov-popin" style={{ ...delay(1500 + p.over * 20), transformBox: 'fill-box', transformOrigin: 'center' }} cx={x(p.over)} cy={y(p.c)} r="12" fill="#e11d2e" stroke="#fff" strokeWidth="4" />))}
                </g>
              ))}
            </svg>
          </div>
          {left && right && (
            <div style={{ flex: 1, borderLeft: '2px solid rgba(255,255,255,.18)', padding: '24px 36px 18px' }}>
              <div style={label}>{est?.available ? 'WIN PROBABILITY · ESTIMATE' : 'WIN PROBABILITY'}</div>
              <div className="font-display" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 8, fontWeight: 700 }}>
                <span data-testid="win-left" style={{ fontSize: 110, color: left.color, lineHeight: 1 }}>{left.pct}<span style={{ fontSize: 48 }}>%</span></span>
                <span data-testid="win-right" style={{ fontSize: 110, color: right.color, lineHeight: 1 }}>{right.pct}<span style={{ fontSize: 48 }}>%</span></span>
              </div>
              <div className="font-display" style={{ display: 'flex', justifyContent: 'space-between', fontSize: 30, letterSpacing: 3, marginBottom: 8 }}><span>{left.name}</span><span>{right.name}</span></div>
              <div style={{ height: 30, borderRadius: 15, overflow: 'hidden', display: 'flex' }}><div style={{ width: `${left.pct}%`, background: left.color }} /><div style={{ flex: 1, background: right.color }} /></div>
              {history.length > 1 && (
                <>
                  <div style={{ ...label, marginTop: 26 }}>{left.name}'S CHANCE, OVER BY OVER</div>
                  <svg viewBox="0 0 400 170" width="400" height="170" role="img" aria-label="Win probability by over">
                    <line x1="0" x2="400" y1="85" y2="85" stroke="rgba(255,255,255,.35)" strokeDasharray="8 8" />
                    <polyline data-testid="win-history" className="ov-draw" pathLength={1} style={delay(300)} fill="none" stroke={left.color} strokeWidth="6" strokeLinejoin="round" strokeLinecap="round" points={history.map((p, i) => `${px(i)},${py(p)}`).join(' ')} />
                    <circle cx={px(history.length - 1)} cy={py(history[history.length - 1])} r="9" fill={left.color} stroke="#fff" strokeWidth="3" />
                  </svg>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

/** The innings the scorecard card shows: the producer's pick, else the one being played (or the last one). */
export function pickedScorecard(state: MatchState): InningsScorecard | null {
  const n = state.graphics.ScorecardFow?.payload?.inningsNumber
  const all = state.scorecard
  return (typeof n === 'number' ? all.find((s) => s.inningsNumber === n) : null) ?? all.find((s) => s.inningsNumber === state.innings?.inningsNumber) ?? all[all.length - 1] ?? null
}
const oversValue = (o: string, bpo: number) => { const [w, b = '0'] = o.split('.'); return Number(w) + Number(b) / bpo }

export function ScorecardFowCard({ state }: { state: MatchState }) {
  const sc = pickedScorecard(state)
  if (!sc) return null
  const bpo = state.ballsPerOver || 6
  const rows = sc.batting.slice(0, 11)
  const bowl = sc.bowling.slice(0, 8)
  const rowH = Math.max(38, Math.min(54, Math.floor(440 / Math.max(1, rows.length))))   // eleven batters still fit the frame
  const fs = rowH >= 50 ? 32 : rowH >= 44 ? 28 : 24
  const fow = sc.fallOfWickets.slice(-6)
  const total = sc.fallOfWickets.length ? Math.max(state.oversPerInnings || 0, Math.ceil(oversValue(sc.overs, bpo) / 10) * 10, 10) : 10
  const pos = (o: string) => Math.min(100, (oversValue(o, bpo) / (state.oversPerInnings || total)) * 100)
  const accent = state.theme.accentColor
  const progress = Math.min(100, (oversValue(sc.overs, bpo) / (state.oversPerInnings || total)) * 100)
  return (
    <div data-testid="scorecard-fow" style={{ position: 'absolute', left: '50%', top: 240, transform: 'translateX(-50%)', width: 1580, color: '#fff', filter: shadow }}>
      <div style={panel(state)}>
        <div className="font-display" style={{ ...header(state), display: 'flex', justifyContent: 'space-between' }}><span>SCORECARD · {sc.battingTeam.name.toUpperCase()}</span><span style={{ fontWeight: 500 }}>{sc.runs}/{sc.wickets} ({sc.overs} OV)</span></div>
        <div style={{ display: 'flex' }}>
          <div style={{ width: 900, padding: '14px 22px 6px 30px' }}>
            <div style={{ display: 'flex', ...label, fontSize: 18, letterSpacing: 3, padding: '4px 0 6px', borderBottom: '2px solid rgba(255,255,255,.25)' }}><span style={{ flex: 1 }}>BATTER</span><span style={{ width: 70, textAlign: 'right' }}>R</span><span style={{ width: 70, textAlign: 'right' }}>B</span><span style={{ width: 60, textAlign: 'right' }}>4s</span><span style={{ width: 60, textAlign: 'right' }}>6s</span><span style={{ width: 100, textAlign: 'right' }}>SR</span></div>
            {rows.map((b) => {
              const live = b.status === 'batting' || b.status === 'not out'
              return (
                <div key={b.playerId} data-testid="sc-bat" style={{ display: 'flex', alignItems: 'center', height: rowH, borderBottom: '1px solid rgba(255,255,255,.12)', background: live ? 'rgba(255,212,0,.14)' : 'transparent' }} className="font-display">
                  <span style={{ flex: 1, overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis', fontSize: fs, fontWeight: 600 }}>{b.name}<span style={{ fontFamily: 'Inter, sans-serif', fontSize: 18, fontWeight: 500, color: '#9aa6b8', marginLeft: 14 }}>{live ? 'not out' : b.dismissalText}</span></span>
                  <span style={{ width: 70, textAlign: 'right', color: accent, fontWeight: 700, fontSize: fs }}>{b.runs}</span><span style={{ width: 70, textAlign: 'right', fontSize: fs }}>{b.balls}</span><span style={{ width: 60, textAlign: 'right', fontSize: fs }}>{b.fours}</span><span style={{ width: 60, textAlign: 'right', fontSize: fs }}>{b.sixes}</span><span style={{ width: 100, textAlign: 'right', color: '#cbd5e1', fontSize: fs }}>{b.strikeRate.toFixed(1)}</span>
                </div>
              )
            })}
            <div className="font-display" style={{ display: 'flex', alignItems: 'center', height: 48, fontSize: 28, color: '#cbd5e1' }}><span style={{ flex: 1 }}>EXTRAS <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 18, color: '#9aa6b8', marginLeft: 12 }}>{sc.extrasText}</span></span><span>{sc.extras}</span></div>
          </div>
          <div style={{ flex: 1, borderLeft: '2px solid rgba(255,255,255,.18)', padding: '14px 30px 6px 24px' }}>
            <div style={{ display: 'flex', ...label, fontSize: 18, letterSpacing: 3, padding: '4px 0 6px', borderBottom: '2px solid rgba(255,255,255,.25)' }}><span style={{ flex: 1 }}>BOWLER</span><span style={{ width: 76, textAlign: 'right' }}>O</span><span style={{ width: 60, textAlign: 'right' }}>M</span><span style={{ width: 70, textAlign: 'right' }}>R</span><span style={{ width: 60, textAlign: 'right' }}>W</span><span style={{ width: 84, textAlign: 'right' }}>ECO</span></div>
            {bowl.map((o) => (
              <div key={o.playerId} data-testid="sc-bowl" className="font-display ov-in" style={{ ...delay(500),  display: 'flex', alignItems: 'center', height: rowH, borderBottom: '1px solid rgba(255,255,255,.12)', fontSize: fs, fontWeight: 600 }}>
                <span style={{ flex: 1, overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>{o.name}</span><span style={{ width: 76, textAlign: 'right' }}>{o.overs}</span><span style={{ width: 60, textAlign: 'right' }}>{o.maidens}</span><span style={{ width: 70, textAlign: 'right' }}>{o.runs}</span><span style={{ width: 60, textAlign: 'right', color: accent, fontWeight: 700 }}>{o.wickets}</span><span style={{ width: 84, textAlign: 'right', color: '#cbd5e1' }}>{o.economy.toFixed(2)}</span>
              </div>
            ))}
          </div>
        </div>
        <div style={{ borderTop: '2px solid rgba(255,255,255,.2)', padding: '16px 30px 22px' }}>
          <div style={{ ...label, marginBottom: 10 }}>FALL OF WICKETS</div>
          {fow.length === 0 ? <div style={{ fontSize: 26, color: '#cbd5e1' }}>No wicket has fallen</div> : (
            <>
              <div style={{ position: 'relative', height: 30, margin: '0 14px 14px' }}>
                <div style={{ position: 'absolute', left: 0, right: 0, top: 13, height: 4, borderRadius: 2, background: 'rgba(255,255,255,.25)' }} />
                <div style={{ position: 'absolute', left: 0, top: 13, height: 4, borderRadius: 2, width: `${progress}%`, background: accent }} />
                {fow.map((f) => (<div key={f.wicketNumber} data-testid="fow-dot" style={{ position: 'absolute', left: `${pos(f.overs)}%`, top: 3, width: 24, height: 24, marginLeft: -12, borderRadius: '50%', background: '#e11d2e', border: '4px solid #fff', boxSizing: 'border-box' }} />))}
              </div>
              <div style={{ display: 'flex', gap: 14 }}>
                {fow.map((f) => (
                  <div key={f.wicketNumber} data-testid="fow-card" className="font-display" style={{ flex: 1, minWidth: 0, background: 'rgba(255,255,255,.08)', borderRadius: 10, padding: '6px 14px', display: 'flex', alignItems: 'baseline', gap: 10, whiteSpace: 'nowrap' }}>
                    <span style={{ fontSize: 30, fontWeight: 700, color: accent }}>{f.wicketNumber}-{f.score}</span>
                    <span style={{ fontSize: 22, overflow: 'hidden', textOverflow: 'ellipsis', flex: 1 }}>{f.batterName}</span>
                    <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 16, color: '#9aa6b8' }}>{f.overs} ov</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export function MatchSummaryCard({ state }: { state: MatchState }) {
  const payload = state.graphics.MatchSummary?.payload
  const pickedId = typeof payload?.playerOfMatchId === 'string' && payload.playerOfMatchId ? (payload.playerOfMatchId as string) : null
  const sum = buildSummary(state, pickedId)
  if (state.scorecard.length === 0) return null
  const accent = state.theme.accentColor
  const colorOf = (t: { primaryColor: string | null }) => t.primaryColor || state.theme.primaryColor
  const pom = sum.playerOfMatch
  return (
    <div data-testid="match-summary" style={{ position: 'absolute', left: '50%', top: 60, transform: 'translateX(-50%)', width: 1600, color: '#fff', filter: shadow }}>
      <div style={panel(state)}>
        <div className="font-display" style={{ ...header(state), display: 'flex', justifyContent: 'space-between' }}><span>MATCH RESULT</span><span style={{ fontWeight: 500 }}>{[state.series?.matchLabel, state.venueName].filter(Boolean).join(' · ').toUpperCase()}</span></div>
        <div style={{ textAlign: 'center', padding: '26px 40px 6px' }}>
          <div className="font-display" data-testid="summary-headline" style={{ fontSize: sum.headline.length > 28 ? 84 : 116, fontWeight: 700, lineHeight: 1.05, color: accent, letterSpacing: 3, textTransform: 'uppercase' }}>{sum.headline}</div>
          {sum.seriesText && <div style={{ fontSize: 26, letterSpacing: 6, color: '#cbd5e1', fontWeight: 700, marginTop: 8, textTransform: 'uppercase' }}>{sum.seriesText}</div>}
        </div>
        <div style={{ display: 'flex', gap: 30, padding: '22px 40px 8px' }}>
          {sum.teams.map(({ team, text, overs }) => (
            <div key={team.id} data-testid="summary-team" className="font-display ov-popin" style={{ ...delay(150), flex: 1, minWidth: 0, borderRadius: 14, background: colorOf(team), color: contrastText(colorOf(team)), padding: '18px 30px', display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <span style={{ fontSize: 48, fontWeight: 700 }}>{team.name.toUpperCase()}</span>
              <span><span style={{ fontSize: 80, fontWeight: 700 }}>{text}</span>{overs && <span style={{ fontSize: 34, marginLeft: 12 }}>{overs}</span>}</span>
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 30, padding: '18px 40px 30px' }}>
          {pom && (
            <div data-testid="summary-pom" style={{ width: 520, borderRadius: 14, border: `3px solid ${accent}`, background: 'rgba(255,212,0,.1)', padding: '18px 28px', textAlign: 'center' }}>
              <div style={{ fontSize: 22, letterSpacing: 6, color: accent, fontWeight: 700 }}>PLAYER OF THE MATCH</div>
              <div style={{ margin: '12px 0 8px' }}><Avatar name={pom.name} photoUrl={findPerson(state, pom.playerId)?.photoUrl} color={state.homeTeam.shortName === pom.teamShort ? colorOf(state.homeTeam) : colorOf(state.awayTeam)} size={120} /></div>
              <div className="font-display" style={{ fontSize: 46, fontWeight: 700, textTransform: 'uppercase' }}>{pom.name}</div>
              <div className="font-display" style={{ fontSize: 40, color: accent, fontWeight: 600 }}>{[pom.bat, pom.bowl && `${pom.bowl}`].filter(Boolean).join('  ·  ')}</div>
              <div style={{ fontSize: 20, color: '#cbd5e1', fontWeight: 500 }}>{pom.teamShort}</div>
            </div>
          )}
          <div style={{ flex: 1, display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 18 }}>
            {sum.tiles.map((t, i) => (
              <div key={i} data-testid="summary-tile" className="ov-in" style={{ ...delay(400 + i * 150), borderRadius: 14, background: 'rgba(255,255,255,.08)', padding: '14px 24px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                <div style={label}>{t.kind === 'bat' ? 'TOP SCORER' : 'BEST BOWLER'} · {t.team.shortName}</div>
                <div className="font-display" style={{ fontSize: 48, fontWeight: 700, marginTop: 6, textTransform: 'uppercase', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{t.name}</div>
                <div className="font-display" style={{ fontSize: 40, fontWeight: 600, color: accent }}>{t.figures}</div>
                <div style={{ fontSize: 20, color: '#cbd5e1', fontWeight: 500 }}>{t.detail}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
