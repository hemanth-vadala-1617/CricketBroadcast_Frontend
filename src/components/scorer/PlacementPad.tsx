import type { MouseEvent } from 'react'
import { Button } from '../ui'
import type { LastBall } from '../../lib/types'
import { Panel } from './Panel'

export interface Placement { shotX: number | null; shotY: number | null; pitchX: number | null; pitchY: number | null }

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, Math.round(v)))
/** A click on the ground: -100..100 across, -100..100 up the picture (up = towards the bowler's end). */
export function fieldPoint(rect: { left: number; top: number; width: number; height: number }, clientX: number, clientY: number): { x: number; y: number } {
  const w = rect.width || 1, h = rect.height || 1
  return { x: clamp(((clientX - rect.left) / w - 0.5) * 200, -100, 100), y: clamp((0.5 - (clientY - rect.top) / h) * 200, -100, 100) }
}
/** A click on the pitch: line -100..100 across, length 0 (batter's feet) at the bottom to 100 (bowler's end) at the top. */
export function pitchPoint(rect: { left: number; top: number; width: number; height: number }, clientX: number, clientY: number): { x: number; y: number } {
  const w = rect.width || 1, h = rect.height || 1
  return { x: clamp(((clientX - rect.left) / w - 0.5) * 200, -100, 100), y: clamp((1 - (clientY - rect.top) / h) * 100, 0, 100) }
}

const KIND_COLOR: Record<string, string> = { Six: '#c084fc', Four: '#4ade80', Wicket: '#ef4444' }

/**
 * After a ball: tap where the shot went on the ground, and where the ball pitched on the pitch. Both are optional;
 * they feed the wagon wheel and pitch map graphics. Each tap is saved at once for the LAST ball.
 */
export default function PlacementPad({ lastBall, busy, onSet }: { lastBall: LastBall; busy: boolean; onSet: (p: Placement) => void }) {
  const cur: Placement = { shotX: lastBall.shotX ?? null, shotY: lastBall.shotY ?? null, pitchX: lastBall.pitchX ?? null, pitchY: lastBall.pitchY ?? null }
  const colour = KIND_COLOR[lastBall.kind] ?? '#ffffff'
  const hasAny = cur.shotX != null || cur.pitchX != null
  const R = 100
  function onField(e: MouseEvent<SVGSVGElement>) {
    if (busy) return
    const p = fieldPoint(e.currentTarget.getBoundingClientRect(), e.clientX, e.clientY)
    onSet({ ...cur, shotX: p.x, shotY: p.y })
  }
  function onPitch(e: MouseEvent<SVGSVGElement>) {
    if (busy) return
    const p = pitchPoint(e.currentTarget.getBoundingClientRect(), e.clientX, e.clientY)
    onSet({ ...cur, pitchX: p.x, pitchY: p.y })
  }
  return (
    <Panel id="placement" title="Shot & pitch" testId="placement-pad"
      badge={hasAny ? <span className="rounded bg-emerald-700 px-1.5 py-0.5 text-[10px] font-bold normal-case text-white">saved</span> : undefined}>
      <p className="mb-3 text-xs text-slate-500">Optional. Tap where the last ball went and where it pitched: they feed the wagon wheel and pitch map.</p>
      <div className="flex flex-wrap items-start gap-4">
        <div>
          <div className="mb-1 text-xs font-semibold text-slate-600">Where it went (up = bowler's end)</div>
          <svg data-testid="field-pad" viewBox="-110 -110 220 220" width={200} height={200} role="img" aria-label="Tap where the ball went" onClick={onField} className="cursor-crosshair rounded-full bg-emerald-800">
            <circle r={R} fill="#166534" stroke="#fff" strokeWidth="2" /><circle r={R * 0.6} fill="none" stroke="rgba(255,255,255,.4)" strokeDasharray="4 4" />
            <rect x="-5" y="-18" width="10" height="36" fill="#d6b27a" />
            {cur.shotX != null && cur.shotY != null && (<><line x1="0" y1="0" x2={cur.shotX} y2={-cur.shotY} stroke={colour} strokeWidth="3" /><circle data-testid="shot-dot" cx={cur.shotX} cy={-cur.shotY} r="6" fill={colour} stroke="#000" /></>)}
          </svg>
        </div>
        <div>
          <div className="mb-1 text-xs font-semibold text-slate-600">Where it pitched</div>
          <svg data-testid="pitch-pad" viewBox="0 0 100 200" width={100} height={200} role="img" aria-label="Tap where the ball pitched" onClick={onPitch} className="cursor-crosshair rounded bg-amber-200">
            {[10, 25, 45].map((l) => <line key={l} x1="0" x2="100" y1={200 - l * 2} y2={200 - l * 2} stroke="rgba(0,0,0,.3)" strokeDasharray="4 4" />)}
            <line x1="0" x2="100" y1="196" y2="196" stroke="#fff" strokeWidth="4" />
            {cur.pitchX != null && cur.pitchY != null && <circle data-testid="pitch-dot" cx={50 + cur.pitchX / 2} cy={200 - cur.pitchY * 2} r="7" fill={colour} stroke="#000" strokeWidth="2" />}
          </svg>
        </div>
      </div>
      {hasAny && <div className="mt-3"><Button size="sm" variant="ghost" disabled={busy} onClick={() => onSet({ shotX: null, shotY: null, pitchX: null, pitchY: null })}>Clear</Button></div>}
    </Panel>
  )
}
