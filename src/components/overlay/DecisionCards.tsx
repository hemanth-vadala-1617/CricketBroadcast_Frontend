import type { MatchState, SubstitutePlayer } from '../../lib/types'
import { assetUrl } from '../../lib/utils'
import { initials } from '../../lib/matchSummary'
import { header, panel, shadow } from './StatsCards'

const small = { fontSize: 22, letterSpacing: 6, fontWeight: 700 } as const

/** The wording of a decided review: what happened to the decision and to the review. */
export function reviewVerdict(outcome: string | null): { title: string; note: string } {
  if (outcome === 'Overturned') return { title: 'DECISION OVERTURNED', note: 'REVIEW KEPT' }
  if (outcome === "Umpire's call") return { title: "UMPIRE'S CALL", note: 'REVIEW KEPT' }
  return { title: 'DECISION STANDS', note: 'REVIEW LOST' }
}

function Dots({ left, total, accent }: { left: number; total: number; accent: string }) {
  return (
    <span style={{ display: 'inline-flex', gap: 10 }} data-testid="review-dots" data-left={left}>
      {Array.from({ length: total }, (_, i) => <span key={i} style={{ width: 26, height: 26, borderRadius: '50%', border: `3px solid ${accent}`, background: i < left ? accent : 'transparent', display: 'inline-block' }} />)}
    </span>
  )
}

/** A decision review (DRS) on air: who asked, what is being checked now, and, once decided, the outcome and the reviews that side has left. */
export function ReviewCard({ state }: { state: MatchState }) {
  const r = state.reviews?.current
  if (!r) return null
  const accent = state.theme.accentColor
  const team = state.reviews?.teams.find((t) => t.teamId === r.teamId)
  const verdict = reviewVerdict(r.outcome)
  const out = r.finalCall === 'Out'
  const ring = !r.isDecided ? accent : out ? '#ef4444' : '#22c55e'
  const what = [r.batterName, r.bowlerName ? `b ${r.bowlerName}` : null].filter(Boolean).join(' · ')
  return (
    <div data-testid="review-card" data-decided={r.isDecided} style={{ position: 'absolute', left: '50%', top: 262, transform: 'translateX(-50%)', width: 1400, color: '#fff', filter: shadow }}>
      <div style={panel(state)}>
        <div className="font-display" style={{ ...header(state), display: 'flex', justifyContent: 'space-between' }}>
          <span>{r.isDecided ? 'DECISION REVIEW · RESULT' : 'DECISION REVIEW'}</span><span style={{ fontWeight: 500 }}>{r.overText} OVERS · {r.kind.toUpperCase()}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 44, padding: '30px 56px 14px' }}>
          <div data-testid="review-circle" style={{ width: 250, height: 250, flexShrink: 0, borderRadius: '50%', border: `10px solid ${ring}`, background: 'radial-gradient(circle,#10304a,#050e1f)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
            {r.isDecided
              ? <><div className="font-display" style={{ fontSize: 76, fontWeight: 700, lineHeight: 1 }}>{(r.finalCall ?? '').toUpperCase()}</div><div style={{ fontSize: 18, letterSpacing: 3, fontWeight: 700, color: '#cbd5e1', marginTop: 6 }}>{verdict.title}</div></>
              : <><div style={{ ...small, color: accent, fontSize: 20 }}>THIRD UMPIRE</div><div className="font-display" style={{ fontSize: 50, fontWeight: 700, marginTop: 4 }}>CHECKING</div></>}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ ...small, color: '#cbd5e1' }}>{r.isDecided ? verdict.title : 'REVIEW TAKEN BY'}</div>
            <div className="font-display" data-testid="review-team" style={{ fontSize: 84, fontWeight: 700, lineHeight: 1.05, color: accent, textTransform: 'uppercase' }}>
              {r.isDecided ? `${r.teamShortName} ${verdict.note}` : r.teamName}
            </div>
            {what && <div className="font-display" style={{ fontSize: 40, fontWeight: 600, marginTop: 4, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{what}</div>}
            {team && (
              <div style={{ marginTop: 16, display: 'flex', alignItems: 'center', gap: 16 }}>
                <span style={{ ...small, fontSize: 20, color: '#cbd5e1' }}>{r.teamShortName} REVIEWS LEFT</span>
                <Dots left={team.left} total={team.total} accent={accent} />
              </div>
            )}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 16, padding: '12px 56px 36px' }}>
          {r.steps.map((s, i) => {
            const done = r.isDecided || i < r.stage; const active = !r.isDecided && i === r.stage
            return (
              <div key={s} data-testid="review-step" data-state={done ? 'done' : active ? 'active' : 'next'}
                style={{ flex: 1, borderRadius: 12, padding: '14px 20px', border: `2px solid ${done ? '#22c55e' : active ? accent : 'rgba(255,255,255,.22)'}`, background: done ? 'rgba(34,197,94,.14)' : active ? 'rgba(255,212,0,.16)' : 'rgba(255,255,255,.06)' }}>
                <div style={{ fontSize: 16, letterSpacing: 4, fontWeight: 700, color: done ? '#86efac' : active ? accent : '#cbd5e1' }}>{done ? 'CHECKED' : active ? 'CHECKING NOW' : 'NEXT'}</div>
                <div className="font-display" style={{ fontSize: 34, fontWeight: 600, marginTop: 2 }}>{s}</div>
              </div>
            )
          })}
          {r.isDecided && (
            <div data-testid="review-final" style={{ flex: 1, borderRadius: 12, padding: '14px 20px', border: `2px solid ${ring}`, background: out ? 'rgba(239,68,68,.16)' : 'rgba(34,197,94,.16)' }}>
              <div style={{ fontSize: 16, letterSpacing: 4, fontWeight: 700, color: '#cbd5e1' }}>FINAL CALL</div>
              <div className="font-display" style={{ fontSize: 34, fontWeight: 700, marginTop: 2 }}>{(r.finalCall ?? '').toUpperCase()}</div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function Face({ p, color, ring, size = 210 }: { p: SubstitutePlayer; color: string; ring: string; size?: number }) {
  return (
    <div style={{ width: size, height: size, borderRadius: '50%', margin: '0 auto', background: color, border: `6px solid ${ring}`, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: size * 0.4, fontWeight: 700 }} className="font-display">
      {p.photoUrl ? <img src={assetUrl(p.photoUrl)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : initials(p.name)}
    </div>
  )
}

const KIND_TITLE: Record<string, string> = { Impact: 'IMPACT PLAYER', Concussion: 'CONCUSSION SUBSTITUTE', Fielder: 'SUBSTITUTE FIELDER' }
const roleText = (r: string) => r.replace(/([a-z])([A-Z])/g, '$1 $2').toUpperCase()

/** The latest substitution: who goes out, who comes on, and how many Impact players each side has left. */
export function ImpactPlayerCard({ state }: { state: MatchState }) {
  const s = state.substitutions?.items[0]
  if (!s) return null
  const accent = state.theme.accentColor
  const impact = state.substitutions?.impact ?? []
  const comingIn = s.kind === 'Fielder' ? 'COMES ON AS A FIELDER' : s.kind === 'Impact' ? 'COMING IN · IMPACT PLAYER' : 'COMING IN'
  return (
    <div data-testid="impact-card" data-kind={s.kind} style={{ position: 'absolute', left: '50%', top: 262, transform: 'translateX(-50%)', width: 1500, color: '#fff', filter: shadow }}>
      <div style={panel(state)}>
        <div className="font-display" style={{ ...header(state), display: 'flex', justifyContent: 'space-between' }}>
          <span data-testid="impact-title">{KIND_TITLE[s.kind] ?? 'SUBSTITUTE'}</span><span style={{ fontWeight: 500 }}>{s.teamName.toUpperCase()} · {s.overText} OVERS</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 24, padding: '26px 56px 14px' }}>
          {s.out && (
            <>
              <div style={{ flex: 1, textAlign: 'center', opacity: 0.9 }} data-testid="impact-out">
                <div style={{ ...small, color: '#fca5a5', fontSize: 20 }}>GOING OUT</div>
                <div style={{ margin: '10px 0 8px' }}><Face p={s.out} color="#475569" ring="#ef4444" /></div>
                <div className="font-display" style={{ fontSize: 52, fontWeight: 700, textTransform: 'uppercase', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.out.name}</div>
                <div style={{ fontSize: 20, letterSpacing: 3, color: '#cbd5e1', fontWeight: 700 }}>{roleText(s.out.role)}</div>
              </div>
              <div className="font-display" style={{ width: 150, textAlign: 'center', fontSize: 110, color: accent, lineHeight: 1 }} aria-hidden>⇄</div>
            </>
          )}
          <div style={{ flex: 1, textAlign: 'center' }} data-testid="impact-in">
            <div style={{ ...small, color: '#86efac', fontSize: 20 }}>{comingIn}</div>
            <div style={{ margin: '10px 0 8px' }}><Face p={s.in} color="#1d4ed8" ring={accent} /></div>
            <div className="font-display" style={{ fontSize: 52, fontWeight: 700, textTransform: 'uppercase', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.in.name}</div>
            <div style={{ fontSize: 20, letterSpacing: 3, color: '#cbd5e1', fontWeight: 700 }}>{roleText(s.in.role)}</div>
          </div>
        </div>
        <div style={{ padding: '8px 56px 30px' }}>
          {s.kind === 'Impact' && impact.length > 0 ? (
            <div style={{ borderRadius: 12, border: `2px solid ${accent}`, background: 'rgba(255,212,0,.1)', padding: '12px 22px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ ...small, fontSize: 18, color: accent }}>IMPACT PLAYERS LEFT</span>
              <span className="font-display" data-testid="impact-left" style={{ fontSize: 40, fontWeight: 700 }}>{impact.map((t) => `${t.shortName} ${t.left}`).join('  ·  ')}</span>
            </div>
          ) : (
            <div style={{ fontSize: 22, color: '#cbd5e1', textAlign: 'center' }}>{s.kind === 'Fielder' ? 'A substitute fielder may not bat or bowl.' : 'The player who went out takes no further part in the match.'}</div>
          )}
        </div>
      </div>
    </div>
  )
}
