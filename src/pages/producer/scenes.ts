import type { GraphicKey, MatchState } from '../../lib/types'

/** The graphics a scene or a pinned key can switch. Each is a card that can be shown by itself (nothing to type first, or typed once already). */
export const SCENE_GRAPHICS: { key: GraphicKey; label: string }[] = [
  { key: 'Scorebug', label: 'Scorebug' },
  { key: 'BatterCards', label: 'Batter cards' },
  { key: 'BowlerCard', label: 'Bowler card' },
  { key: 'Timeline', label: 'Timeline' },
  { key: 'WinProbability', label: 'Win probability' },
  { key: 'Partnership', label: 'Partnership' },
  { key: 'OverComparison', label: 'Over comparison' },
  { key: 'WagonWheel', label: 'Wagon wheel' },
  { key: 'PitchMap', label: 'Pitch map' },
  { key: 'HeadToHead', label: 'Head to head' },
  { key: 'WinWorm', label: 'Win worm' },
  { key: 'ScorecardFow', label: 'Scorecard and wickets' },
  { key: 'MatchSummary', label: 'Match summary' },
  { key: 'FullScorecard', label: 'Full scorecard' },
  { key: 'Poll', label: 'Poll' },
  { key: 'Sponsors', label: 'Sponsors' },
  { key: 'SocialHandles', label: 'Social handles' },
  { key: 'Banner', label: 'Banner' },
]
export const graphicLabel = (k: GraphicKey) => SCENE_GRAPHICS.find((g) => g.key === k)?.label ?? k

/** These need something typed in the console first (the poll question, the sponsor list...). A scene reuses what was typed last. */
const NEEDS_PAYLOAD: GraphicKey[] = ['Poll', 'Sponsors', 'SocialHandles', 'Banner']

export interface Scene { id: string; name: string; graphics: GraphicKey[]; hideOthers: boolean; key: number | null }

export const DEFAULT_SCENES: Scene[] = [
  { id: 'pre', name: 'Pre-match', graphics: ['Scorebug', 'Sponsors', 'Banner'], hideOthers: true, key: 1 },
  { id: 'pp', name: 'Powerplay', graphics: ['Scorebug', 'BatterCards', 'BowlerCard', 'Partnership'], hideOthers: true, key: 2 },
  { id: 'mid', name: 'Middle overs', graphics: ['Scorebug', 'BatterCards', 'BowlerCard', 'Timeline'], hideOthers: true, key: 3 },
  { id: 'death', name: 'Death overs', graphics: ['Scorebug', 'BatterCards', 'WinProbability', 'WagonWheel'], hideOthers: true, key: 4 },
  { id: 'break', name: 'Break', graphics: ['Scorebug', 'MatchSummary', 'Sponsors'], hideOthers: true, key: 5 },
  { id: 'result', name: 'Result', graphics: ['FullScorecard', 'Sponsors'], hideOthers: true, key: 6 },
]
/** The big cards that fill the middle of the picture. The server keeps one of them on air at a time (same list as GraphicsService.OneAtATime). */
export const ONE_AT_A_TIME: GraphicKey[] = [
  'FullScorecard', 'TeamLineup', 'Photo', 'SessionSummary', 'PitchReport', 'Subscriber', 'CareerMilestone', 'SuperChat', 'Poll', 'ChatShoutout',
  'SocialHandles', 'Partnership', 'OverComparison', 'WagonWheel', 'PitchMap', 'HeadToHead', 'WinWorm', 'ScorecardFow', 'MatchSummary', 'Review', 'ImpactPlayer', 'PlayerIntro',
]
/** A scene's graphics with only its first big card kept, because two big cards cannot be on air together. */
export function sceneGraphics(scene: Scene): GraphicKey[] {
  let bigSeen = false
  return scene.graphics.filter((k) => { if (!ONE_AT_A_TIME.includes(k)) return true; if (bigSeen) return false; bigSeen = true; return true })
}
export const DEFAULT_PINS: GraphicKey[] = ['Scorebug', 'BatterCards', 'BowlerCard', 'Timeline', 'Partnership', 'WagonWheel', 'HeadToHead', 'Poll', 'Sponsors']

const SCENES_KEY = 'cs.scenes.v1'
const PINS_KEY = 'cs.pins.v1'
const known = new Set<string>(SCENE_GRAPHICS.map((g) => g.key))

function read<T>(key: string): T | null {
  try { const raw = localStorage.getItem(key); return raw ? (JSON.parse(raw) as T) : null } catch { return null }
}
function write(key: string, value: unknown) { try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* private mode or full: the defaults come back next time */ } }

/** Saved scenes, kept only where they are well formed (a damaged entry is dropped, never crashes the console). */
export function loadScenes(): Scene[] {
  const raw = read<unknown>(SCENES_KEY)
  if (!Array.isArray(raw)) return DEFAULT_SCENES
  const scenes = raw.flatMap((s): Scene[] => {
    if (!s || typeof s !== 'object') return []
    const o = s as Record<string, unknown>
    if (typeof o.id !== 'string' || typeof o.name !== 'string' || !Array.isArray(o.graphics)) return []
    const key = typeof o.key === 'number' && o.key >= 1 && o.key <= 6 ? o.key : null
    return [{ id: o.id, name: o.name.slice(0, 30) || 'Scene', graphics: o.graphics.filter((g): g is GraphicKey => typeof g === 'string' && known.has(g)), hideOthers: o.hideOthers !== false, key }]
  })
  return scenes.length ? scenes : DEFAULT_SCENES
}
export const saveScenes = (scenes: Scene[]) => write(SCENES_KEY, scenes)

export function loadPins(): GraphicKey[] {
  const raw = read<unknown>(PINS_KEY)
  if (!Array.isArray(raw) || raw.length !== 9 || !raw.every((g) => typeof g === 'string' && known.has(g))) return DEFAULT_PINS
  return raw as GraphicKey[]
}
export const savePins = (pins: GraphicKey[]) => write(PINS_KEY, pins)

export interface Step { key: GraphicKey; isVisible: boolean; payload?: Record<string, unknown> }
type Graphics = MatchState['graphics']

/** What to send to put a graphic on air: the payload typed earlier for the ones that need it, or null when there is none yet. */
export function showStep(key: GraphicKey, graphics: Graphics): Step | null {
  if (!NEEDS_PAYLOAD.includes(key)) return { key, isVisible: true }
  const payload = graphics[key]?.payload
  return payload && Object.keys(payload).length > 0 ? { key, isVisible: true, payload } : null
}

/** The calls that turn the current look into this scene: only what changes. `skipped` are cards that still need typing in first. */
export function planScene(scene: Scene, graphics: Graphics): { steps: Step[]; skipped: GraphicKey[] } {
  const steps: Step[] = []
  const skipped: GraphicKey[] = []
  const wanted = sceneGraphics(scene)
  const bigWanted = wanted.find((k) => ONE_AT_A_TIME.includes(k))
  for (const g of SCENE_GRAPHICS) {
    if (wanted.includes(g.key) || !graphics[g.key]?.isVisible) continue
    // a big card that is not in the scene comes down when the scene has its own, or when the scene hides everything else
    if (scene.hideOthers || (bigWanted && ONE_AT_A_TIME.includes(g.key))) steps.push({ key: g.key, isVisible: false })
  }
  for (const key of wanted) {
    if (graphics[key]?.isVisible) continue
    const step = showStep(key, graphics)
    if (step) steps.push(step); else skipped.push(key)
  }
  return { steps, skipped }
}

/** "Hide everything except the scorebug". */
export function planClear(graphics: Graphics): Step[] {
  return SCENE_GRAPHICS.filter((g) => g.key !== 'Scorebug' && graphics[g.key]?.isVisible).map((g) => ({ key: g.key, isVisible: false }))
}

/** The scene on air right now: all its graphics are up, and (if it hides the rest) nothing else is. */
export function activeScene(scenes: Scene[], graphics: Graphics): Scene | null {
  return scenes.find((s) => s.graphics.length > 0
    && sceneGraphics(s).every((k) => graphics[k]?.isVisible)
    && (!s.hideOthers || SCENE_GRAPHICS.every((g) => sceneGraphics(s).includes(g.key) || !graphics[g.key]?.isVisible))) ?? null
}

export type Hotkey = { type: 'scene'; number: number } | { type: 'pin'; index: number } | { type: 'clear' } | { type: 'newest' }

/** Keyboard shortcuts. Ignored while typing in a box and with Ctrl, Alt or Cmd held, so browser shortcuts keep working. */
export function parseHotkey(e: { code: string; shiftKey: boolean; ctrlKey: boolean; altKey: boolean; metaKey: boolean }, typing: boolean): Hotkey | null {
  if (typing || e.ctrlKey || e.altKey || e.metaKey) return null
  const digit = /^Digit([1-9])$/.exec(e.code)
  if (digit) {
    const n = Number(digit[1])
    if (e.shiftKey) return n <= 6 ? { type: 'scene', number: n } : null
    return { type: 'pin', index: n - 1 }
  }
  if (e.shiftKey) return null
  if (e.code === 'KeyH') return { type: 'clear' }
  if (e.code === 'Space') return { type: 'newest' }
  return null
}
