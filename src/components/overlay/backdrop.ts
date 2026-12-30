import type { GraphicKey, MatchState } from '../../lib/types'
import { showSessionSummary } from './SessionSummaryCard'

/** How blurred the picture behind a centre card gets, and how much darker (so white text on the card stays easy to read). */
export const BACKDROP_BLUR_PX = 18
export const BACKDROP_DIM = 0.72
/** The scoreboard behind a pop-up blurs a little less than the picture, so it still reads as the scoreboard. */
export const BOARD_BLUR_PX = 9
export const BOARD_DIM = 0.62

/** The big cards that sit in the middle of the picture. Each one blurs the background image while it is on air. */
const CENTRE_GRAPHICS: GraphicKey[] = [
  'FullScorecard', 'Partnership', 'OverComparison', 'WagonWheel', 'PitchMap', 'HeadToHead', 'WinWorm', 'ScorecardFow', 'MatchSummary',
  'PitchReport', 'Subscriber', 'CareerMilestone', 'SuperChat', 'ChatShoutout', 'Alert', 'Poll', 'SocialHandles', 'Sponsors', 'Banner',
]
/** Thin strips across the picture: they blur the stadium behind them but leave the scoreboard sharp. */
const PICTURE_ONLY: GraphicKey[] = ['Banner', 'Sponsors']
/** Of those, the ones that are only drawn while the ball is in play (the same rule BroadcastOverlay uses to show them). */
const IN_PLAY_ONLY: GraphicKey[] = ['Partnership', 'WagonWheel', 'PitchMap', 'HeadToHead']

/** The cards the overlay raises on its own during play (BroadcastOverlay knows which are on air). */
export interface Popups { newBatter?: boolean; newBowler?: boolean; outBatter?: boolean; milestone?: boolean; sixMeter?: boolean }

/**
 * True while a card in the middle of the picture is on air, so the stadium background behind it can blur.
 * With scoreboard = true it answers for the scoreboard instead of the picture: Banner and Sponsors do not blur it.
 * Left alone on purpose: the pop-up photo (it blurs its own backdrop), the player spotlight with its strengths and weaknesses,
 * and the playing XI (player photos, with their own dark backdrop), plus everything at the edges (scorebug, bottom cards, strips, banners).
 */
export function blursBackground(state: MatchState, inPlay: boolean, popups: Popups = {}, scoreboard = false): boolean {
  const g = state.graphics
  const on = (k: GraphicKey) => g[k]?.isVisible === true
  const status = state.status
  const finished = status === 'Completed' || status === 'Abandoned' || status === 'Cancelled'

  // the full scorecard needs a scorecard to draw; the others draw themselves
  const drawn = (k: GraphicKey) => on(k) && (k === 'FullScorecard' ? state.scorecard.length > 0 : inPlay || !IN_PLAY_ONLY.includes(k))
  if (CENTRE_GRAPHICS.some((k) => drawn(k) && !(scoreboard && PICTURE_ONLY.includes(k)))) return true
  // the cards that appear by themselves while it plays: a new batter or bowler, the batter out, a milestone, the six meter
  if (inPlay && Object.values(popups).some(Boolean)) return true
  if (on('Review') && !!state.reviews?.current) return true
  if (on('ImpactPlayer') && !!state.substitutions?.items.length) return true
  if (showSessionSummary(state)) return true

  // states with no live play: the toss, "match starts soon", innings break, play suspended, full time
  if (status === 'TossCompleted' && !!state.tossText) return true
  if (!state.innings && !finished) return true
  return status === 'InningsBreak' || status === 'RainDelay' || status === 'Paused' || finished
}
