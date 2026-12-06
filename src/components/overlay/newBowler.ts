import type { Bowler, MatchState } from '../../lib/types'

/** How long the "new bowler" card stays on screen. */
export const NEW_BOWLER_MS = 6000

/** Who was bowling in the last state we looked at, for the innings we were looking at. */
export interface BowlerWatch { inningsId: string; bowlerId: string | null }

export interface BowlerDetection { watch: BowlerWatch | null; arrival: Bowler | null }

/**
 * Works out whether a different bowler has just taken the ball. The first look at an innings only records who is bowling
 * (a page reload must not announce him again); after that a new bowler id is an arrival. Nobody bowling (waiting for the
 * scorer to pick the next bowler) is not an arrival, and the bowler who then comes back is compared with the one before the gap.
 */
export function detectNewBowler(watch: BowlerWatch | null, state: MatchState): BowlerDetection {
  const inn = state.innings
  if (!inn) return { watch: null, arrival: null }
  const bowler = inn.bowler
  if (!watch || watch.inningsId !== inn.inningsId) return { watch: { inningsId: inn.inningsId, bowlerId: bowler?.playerId ?? null }, arrival: null }
  if (!bowler) return { watch, arrival: null }
  if (watch.bowlerId === bowler.playerId) return { watch, arrival: null }
  return { watch: { inningsId: inn.inningsId, bowlerId: bowler.playerId }, arrival: bowler }
}
