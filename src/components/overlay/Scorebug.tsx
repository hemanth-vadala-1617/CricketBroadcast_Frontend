import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { MatchState } from '../../lib/types'
import { TeamFlagTab } from './OverlayBits'
import { LastBallBox } from './LastBallBox'

/** Counts up each time `value` changes (not on the first draw), and says by how much a number went up: lets a figure roll in and a bar sweep. */
export function useChange(value: string | number): { n: number; rise: number } {
  const prev = useRef(value)
  const [s, setS] = useState({ n: 0, rise: 0 })
  useEffect(() => {
    const before = prev.current
    prev.current = value
    if (before === value) return
    setS((c) => ({ n: c.n + 1, rise: typeof value === 'number' && typeof before === 'number' ? value - before : 0 }))
  }, [value])
  return s
}

/** Twin Shields layout: the top bar is this tall, the info strip sits under it, the over timeline under that. */
export const BAR_H = 156
export const STRIP_H = 54
export const STRIP_TOP = BAR_H

function darken(hex: string, amount = 55) {
  return `color-mix(in srgb, ${hex} ${amount}%, #000)`
}

const chip = (bg: string, fg = '#fff') => ({ background: bg, color: fg, borderRadius: 6, padding: '0 14px', fontWeight: 700, letterSpacing: 1, whiteSpace: 'nowrap' } as const)
const outline = (color: string) => ({ border: `2px solid ${color}`, color, borderRadius: 6, padding: '0 14px', fontWeight: 700, letterSpacing: 1, whiteSpace: 'nowrap' } as const)

/** "NEED 76 RUNS FROM 28 BALLS" while a limited-overs chase is on (null otherwise, then the server's lead text is used). Says so when the target is reached. */
export function chaseLine(state: MatchState): string | null {
  const inn = state.innings
  if (!inn || inn.target === null || state.isTest) return null
  const need = inn.runsRequired
  if (need === null) return null
  if (need <= 0) return `${inn.battingTeam.shortName} HAVE REACHED THE TARGET`
  const balls = inn.ballsRemaining
  if (balls === null || balls <= 0) return `${inn.battingTeam.shortName} NEED ${need} ${need === 1 ? 'RUN' : 'RUNS'}`
  return `${inn.battingTeam.shortName} NEED ${need} ${need === 1 ? 'RUN' : 'RUNS'} FROM ${balls} ${balls === 1 ? 'BALL' : 'BALLS'}`
}

/** A team's latest earlier innings in this match, labelled by which of its innings it was ("1ST INNS", "298/10 · 110.2"); null if it has not batted yet. */
export function earlierInnings(state: MatchState, teamShortName: string): { label: string; score: string; runs: string } | null {
  const theirs = state.previousInnings.filter((p) => p.teamShortName === teamShortName)
  const last = theirs.at(-1)
  if (!last) return null
  const n = theirs.length
  const ord = n === 1 ? '1ST' : n === 2 ? '2ND' : n === 3 ? '3RD' : `${n}TH`
  const runs = `${last.runs}/${last.wickets}${last.isDeclared ? 'd' : ''}`
  return { label: `${ord} INNS`, score: `${runs} · ${last.overs}`, runs }
}

/** The bowling side's latest finished innings ("298/10 · 110.2"), or null when it has not batted yet. */
export function bowlingSideScore(state: MatchState): string | null {
  const inn = state.innings
  if (!inn) return null
  return earlierInnings(state, inn.bowlingTeam.shortName)?.score ?? null
}

/** The batting / bowling panel colours: the theme's, or each team's own when the theme asks for team colours. */
export function panelColors(state: MatchState): { bat: string; bowl: string } {
  const { theme, innings: inn } = state
  if (!inn || !theme.useTeamColors) return { bat: theme.primaryColor, bowl: theme.secondaryColor }
  return { bat: inn.battingTeam.primaryColor ?? theme.primaryColor, bowl: inn.bowlingTeam.primaryColor ?? theme.secondaryColor }
}

/**
 * Twin Shields scorebug: two angled team panels across the top (batting side left with its score, bowling side right), the last
 * ball in the middle, and an info strip under them (partnership, run rate, lead or chase, the Test clock or the limited-overs chips).
 */
export function Scorebug({ state, boxDelayMs = 0 }: { state: MatchState; winProb?: ReactNode; boxDelayMs?: number }) {
  const inn = state.innings
  const scoreText = inn ? `${inn.runs}/${inn.wickets}` : ''
  const scoreChange = useChange(scoreText)
  const runsChange = useChange(inn?.runs ?? 0)
  const rateChange = useChange(inn ? inn.currentRunRate.toFixed(2) : '')
  if (!inn) return null
  const { theme } = state
  const bat = inn.battingTeam
  const bowl = inn.bowlingTeam
  // The theme decides. Only when it asks for team colours does each panel wear its own team colour (the theme colour is then the fallback).
  const { bat: batColor, bowl: bowlColor } = panelColors(state)
  const theirEarlier = earlierInnings(state, bowl.shortName)
  const ourEarlier = earlierInnings(state, bat.shortName)
  const lead = chaseLine(state) ?? inn.leadText ?? ''

  return (
    <div data-testid="scorebug" style={{ position: 'absolute', left: 0, top: 0, width: 1920, color: '#fff' }}>
      {/* ---- top bar: batting shield | last ball | bowling shield ---- */}
      <div style={{ position: 'relative', height: BAR_H, filter: 'drop-shadow(0 10px 18px rgba(0,0,0,.5))' }}>
        <div data-testid="bat-panel" style={{ position: 'absolute', left: 0, top: 0, width: 790, height: BAR_H, clipPath: 'polygon(0 0, 100% 0, 93% 100%, 0 100%)', background: `linear-gradient(120deg, ${darken(batColor, 60)}, ${batColor} 62%, color-mix(in srgb, ${batColor} 60%, #ffffff) 135%)`, display: 'flex', alignItems: 'center', gap: 22, padding: '0 90px 0 0', boxSizing: 'border-box' }}>
          {runsChange.n > 0 && runsChange.rise >= 4 && <div key={runsChange.n} aria-hidden data-testid="score-sweep" className="ov-sweep" style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: 160, pointerEvents: 'none', background: 'linear-gradient(100deg, transparent, rgba(255,215,0,.55), transparent)' }} />}
          <TeamFlagTab team={bat} side="left" width={200} height={BAR_H} />
          <div style={{ position: 'relative', minWidth: 0, flex: 1, display: 'flex', flexDirection: 'column', lineHeight: 1 }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 0 }}>
              <span className="font-display" style={{ fontSize: 38, fontWeight: 700, letterSpacing: 3, textTransform: 'uppercase', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0 }}>{bat.name}</span>
              {ourEarlier && (
                <span className="font-display" data-testid="our-earlier" style={{ flexShrink: 0, fontSize: 22, fontWeight: 700, letterSpacing: 1, whiteSpace: 'nowrap', padding: '2px 10px', borderRadius: 6, background: 'rgba(0,0,0,.35)', color: '#e5e7eb' }}>{`${ourEarlier.label} ${ourEarlier.runs}`}</span>
              )}
            </span>
            <span style={{ display: 'flex', alignItems: 'baseline', gap: 20 }}>
              <span key={scoreChange.n} className={scoreChange.n > 0 ? 'font-display ov-roll' : 'font-display'} data-testid="score" style={{ display: 'inline-block', fontSize: 96, fontWeight: 800, color: theme.accentColor, whiteSpace: 'nowrap', textShadow: '0 4px 0 rgba(0,0,0,.3)' }}>{`${inn.runs}/${inn.wickets}`}</span>
              <span className="font-display" data-testid="overs" style={{ fontSize: 48, fontWeight: 700, whiteSpace: 'nowrap' }}>{inn.overs}</span>
            </span>
            {inn.requiredRunRate !== null && (
              <span className="font-display" data-testid="rrr" style={{ fontSize: 28, fontWeight: 600, marginTop: 2 }}>{`RRR ${inn.requiredRunRate.toFixed(2)}`}</span>
            )}
          </div>
        </div>

        <div style={{ position: 'absolute', left: 800, top: 0, width: 320, height: BAR_H, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
          <span className="font-display" style={{ fontSize: 18, fontWeight: 700, letterSpacing: 6, color: '#cbd5e1' }}>LAST BALL</span>
          <LastBallBox state={state} delayMs={boxDelayMs} />
        </div>

        <div data-testid="bowl-panel" style={{ position: 'absolute', right: 0, top: 0, width: 790, height: BAR_H, clipPath: 'polygon(7% 0, 100% 0, 100% 100%, 0 100%)', background: `linear-gradient(240deg, ${darken(bowlColor, 60)}, ${bowlColor} 62%, #cbd5e1 140%)`, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 22, padding: '0 0 0 90px', boxSizing: 'border-box' }}>
          <div style={{ position: 'relative', minWidth: 0, flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', lineHeight: 1 }}>
            <span className="font-display" style={{ maxWidth: '100%', fontSize: 38, fontWeight: 700, letterSpacing: 3, textTransform: 'uppercase', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{bowl.name}</span>
            <span className="font-display" style={{ fontSize: 30, fontWeight: 700, letterSpacing: 10, color: '#e2e8f0', marginTop: 4 }}>BOWLING</span>
            {theirEarlier && (
              <span style={{ display: 'flex', alignItems: 'baseline', gap: 12, marginTop: 4 }}>
                <span className="font-display" data-testid="their-earlier-label" style={{ fontSize: 24, fontWeight: 700, letterSpacing: 2, color: '#cbd5e1', whiteSpace: 'nowrap' }}>{theirEarlier.label}</span>
                <span className="font-display" data-testid="their-score" style={{ fontSize: 56, fontWeight: 800, color: '#e5e7eb', whiteSpace: 'nowrap' }}>{theirEarlier.score}</span>
              </span>
            )}
          </div>
          <TeamFlagTab team={bowl} side="right" width={200} height={BAR_H} />
        </div>
      </div>

      {/* ---- info strip: partnership, run rate, lead / chase | clock or limited-overs chips ---- */}
      <div className="font-display" data-testid="info-strip" style={{ height: STRIP_H, display: 'flex', alignItems: 'center', gap: 18, padding: '0 40px', background: '#0b1220', borderTop: `3px solid ${theme.accentColor}`, boxSizing: 'border-box', fontSize: 30, fontWeight: 700 }}>
        <span style={chip('#1d4ed8')}>{`P'SHIP ${inn.partnership.runs} (${inn.partnership.balls})`}</span>
        <span key={rateChange.n} className={rateChange.n > 0 ? 'ov-pulse' : undefined} style={chip('#047857')}>{`CRR ${inn.currentRunRate.toFixed(2)}`}</span>
        {inn.target !== null && <span data-testid="target" style={chip(theme.accentColor, '#111')}>{`TARGET ${inn.target}${inn.isDls ? ' (DLS)' : ''}`}</span>}
        <span data-testid="chase-line" style={{ color: theme.accentColor, letterSpacing: 1, textTransform: 'uppercase', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0 }}>{lead}</span>
        <span style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 14 }}>
          {state.isTest && state.testClock ? (
            <>
              <span style={outline(theme.accentColor)}>{`DAY ${state.testClock.day} · SESSION ${state.testClock.session}`}</span>
              <span style={outline('#cbd5e1')}>{`OVERS LEFT TODAY ${state.testClock.oversLeftToday}`}</span>
            </>
          ) : (
            <>
              {inn.isSuperOver && <span data-testid="super-over-chip" style={chip('#dc2626')}>SUPER OVER</span>}
              {inn.isDls && !inn.isSuperOver && <span data-testid="dls-chip" style={chip('#0369a1')}>DLS</span>}
              {inn.powerplay && <span style={chip('#0ea5e9')}>POWERPLAY</span>}
              {inn.powerSurge?.active && <span data-testid="power-surge-chip" style={chip('#7c3aed')}>{`POWER SURGE${inn.powerSurge.oversLeft > 0 ? ` · ${inn.powerSurge.oversLeft} ${inn.powerSurge.oversLeft === 1 ? 'OVER' : 'OVERS'} LEFT` : ''}`}</span>}
              <span style={outline('#cbd5e1')}>{state.oversPerInnings > 0 ? `OVERS ${inn.overs}/${state.oversPerInnings}` : `OVERS ${inn.overs}`}</span>
            </>
          )}
          {/* series match: "2nd ODI · IND lead 1-0" */}
          {state.series && <span data-testid="series-chip" style={outline(theme.accentColor)}>{[state.series.matchLabel, state.series.scoreText].filter(Boolean).join(' · ')}</span>}
          {inn.isFollowOn && <span data-testid="follow-on-chip" style={chip('#7c2d12')}>FOLLOW-ON</span>}
          {inn.freeHit && <span className="anim-flash" style={chip('#f97316')}>FREE HIT</span>}
          {inn.newBallDue && <span style={chip('#facc15', '#1c1917')}>NEW BALL DUE</span>}
        </span>
      </div>
    </div>
  )
}
