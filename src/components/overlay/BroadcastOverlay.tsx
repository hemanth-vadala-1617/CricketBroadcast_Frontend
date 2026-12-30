import { useEffect, useState } from 'react'
import { watchAudioLock } from '../../lib/sound'
import { assetUrl } from '../../lib/utils'
import { BRANDING } from '../../lib/branding'
import type { MatchState } from '../../lib/types'
import { BannerBar } from './BannerBar'
import { BreakCard } from './BreakCard'
import { DeadBallFlash, useDeadBall } from './DeadBallFlash'
import { BatterCard, CARD_GAP, CARD_W } from './BatterCard'
import { BowlerCard } from './BowlerCard'
import { BOX_AFTER_BURST_MS, EventBurst } from './EventBurst'
import { FullScorecardPanel } from './FullScorecardPanel'
import { InfoCard } from './InfoCard'
import { LineupPanel } from './LineupPanel'
import { MilestoneCard, useMilestones } from './MilestoneCard'
import { NewBatterCard, useNewBatter } from './NewBatterCard'
import { NewBowlerCard, useNewBowler } from './NewBowlerCard'
import { CareerMilestoneCard } from './CareerMilestoneCard'
import { ChatShoutoutCard, PollCard, SocialCard, SponsorStrip, SuperChatCard } from './AudienceCards'
import { ImpactPlayerCard, ReviewCard } from './DecisionCards'
import { PlayerIntroCard } from './PlayerIntroCard'
import { HeadToHeadCard, MatchSummaryCard, ScorecardFowCard, WinWormCard } from './DataCards'
import { OverComparisonCard, PartnershipCard, PitchMapCard, WagonWheelCard } from './StatsCards'
import { AlertBanner, DisclaimerBar, PitchCard, SubscriberCard } from './TextGraphics'
import { OutBatterCard, useOutBatter } from './OutBatterCard'
import { PhotoPopup } from './PhotoPopup'
import { SixMeterCard, useSixMeter } from './SixMeterCard'
import { BACKDROP_BLUR_PX, BACKDROP_DIM, BOARD_BLUR_PX, BOARD_DIM, blursBackground } from './backdrop'
import { selectedLineups } from './lineup'
import { Presence } from './OverlayBits'
import { RainEffect } from './RainEffect'
import { Scorebug } from './Scorebug'
import { TIMELINE_H, TIMELINE_TOP, TimelineBar } from './TimelineBar'
import { LastWicketCard } from './LastWicketCard'
import { LiveRow } from './LiveRow'
import { ChannelWatermark } from './ChannelWatermark'
import { TossCard } from './TossCard'
import { SessionSummaryCard, showSessionSummary } from './SessionSummaryCard'
import { FOOTER_H, StatsFooter } from './StatsFooter'
import { WinProbabilityStrip } from './WinProbabilityStrip'
import { CANVAS_H, CANVAS_W, useFitScale } from './useFitScale'

function summaryLines(state: MatchState): string[] {
  return state.scorecard.map((c) => `${c.battingTeam.name} ${c.runs}-${c.wickets} (${c.overs})`)
}

/** "2nd ODI, India tour of Australia · IND lead 1-0" for a series match, else null. */
export function seriesLine(state: MatchState): string | null {
  const s = state.series
  if (!s) return null
  return `${[s.matchLabel, s.name].filter(Boolean).join(', ')} · ${s.scoreText}`
}

/** At the innings break of a limited-overs match: what the side batting next has to chase. */
export function chaseTargetLine(state: MatchState): string | null {
  if (state.isTest || state.scorecard.length !== 1) return null
  const first = state.scorecard[0]!
  const chasing = first.battingTeam.id === state.homeTeam.id ? state.awayTeam : state.homeTeam
  const overs = state.oversPerInnings > 0 ? ` in ${state.oversPerInnings} overs` : ''
  return `${chasing.name} need ${first.runs + 1} runs to win${overs}`
}

/** Where the side cards start: just under the Twin Shields top bar, info strip and over timeline. */
export const SIDE_TOP = TIMELINE_TOP + TIMELINE_H + 24

/** Fixed 1920x1080 broadcast canvas, scaled to fit. Transparent unless showBackground (previews). */
export function BroadcastOverlay({ state, showBackground = false }: { state: MatchState; showBackground?: boolean }) {
  const scale = useFitScale()
  const { theme, graphics, innings } = state
  const status = state.status
  const finished = status === 'Completed' || status === 'Abandoned' || status === 'Cancelled'
  const inPlay = !!innings && (status === 'Live' || status === 'RainDelay' || status === 'Paused')
  const showScorebug = !!innings && graphics.Scorebug.isVisible
  const showWin = graphics.WinProbability.isVisible && state.winProbability.home + state.winProbability.draw + state.winProbability.away > 0
  const bg = assetUrl(state.backgroundUrl ?? BRANDING.backgroundUrl)
  const [soundLocked, setSoundLocked] = useState(false)
  useEffect(() => watchAudioLock(setSoundLocked), [])
  const { shown: newBatter, held } = useNewBatter(state, inPlay)
  const outBatter = useOutBatter(state, inPlay)
  const newBowler = useNewBowler(state, inPlay)
  const milestone = useMilestones(state, inPlay)
  const sixMeter = useSixMeter(state, inPlay)
  const deadBall = useDeadBall(state, inPlay)

  // The background picture (previews and a bg=1 page) sits on its own layer so a centre card can blur just that, not the scorebug or the cards.
  // While a pop-up card is on air, the scoreboard behind it (scorebug, batter and bowler cards, timeline, footer, logo) blurs and dims too, in OBS as well.
  // The small cards that come by themselves in play (new batter, wicket, milestone, six meter) blur only the picture, so the score stays readable.
  const blurBoard = blursBackground(state, inPlay, {}, true)
  const blurred = showBackground && blursBackground(state, inPlay, { newBatter: !!newBatter, newBowler: !!newBowler && !outBatter, outBatter: !!outBatter, milestone: !!milestone, sixMeter: !!sixMeter })
  const backdrop = bg ? `center / cover url(${bg})` : 'linear-gradient(180deg, #14532d 0%, #166534 45%, #3f6212 100%)'

  return (
    <div aria-hidden="true" style={{ position: 'fixed', inset: 0, overflow: 'hidden', background: showBackground ? '#000' : 'transparent' }}>
      <div
        data-testid="overlay-canvas"
        style={{
          position: 'absolute', left: (window.innerWidth - CANVAS_W * scale) / 2, top: (window.innerHeight - CANVAS_H * scale) / 2,
          width: CANVAS_W, height: CANVAS_H, transform: `scale(${scale})`, transformOrigin: 'top left', overflow: 'hidden',
          background: 'transparent',
          ['--c-primary' as string]: theme.primaryColor, ['--c-secondary' as string]: theme.secondaryColor, ['--c-accent' as string]: theme.accentColor,
        }}
      >
        {showBackground && (
          <div data-testid="overlay-bg" data-blurred={blurred} style={{
            position: 'absolute', inset: 0, background: backdrop,
            // a little bigger while blurred, so the soft edge of the blur never shows at the sides
            filter: blurred ? `blur(${BACKDROP_BLUR_PX}px) brightness(${BACKDROP_DIM})` : 'none', transform: blurred ? 'scale(1.06)' : 'none',
            transition: 'filter .5s ease, transform .5s ease',
          }} />
        )}

        <div data-testid="overlay-base" data-blurred={blurBoard} style={{
          position: 'absolute', inset: 0,
          filter: blurBoard ? `blur(${BOARD_BLUR_PX}px) brightness(${BOARD_DIM})` : 'none', transition: 'filter .5s ease',
        }}>
        {/* Twin Shields: team panels + last ball across the top, the info strip under them (win probability moves to the footer) */}
        <Presence show={showScorebug} enter="down">
          <Scorebug state={state} boxDelayMs={inPlay ? BOX_AFTER_BURST_MS : 0} />
        </Presence>
        {!showScorebug && (
          <Presence show={showWin} enter="down">
            <div style={{ position: 'absolute', left: 40, top: 28, padding: '10px 36px', borderRadius: 16, background: `color-mix(in srgb, ${theme.secondaryColor} 55%, #e11d8f)`, color: '#fff' }}>
              <WinProbabilityStrip state={state} />
            </div>
          </Presence>
        )}

        {/* Bottom cards */}
        <Presence show={inPlay && graphics.BatterCards.isVisible && !!innings && (!!innings.striker || !!innings.nonStriker)} enter="up">
          {innings && (
            <div style={{ position: 'absolute', left: 40, bottom: FOOTER_H + 16, display: 'flex', gap: CARD_GAP }}>
              {(held?.slot === 'striker' || innings.striker) && <BatterCard batter={held?.slot === 'striker' ? held.batter : innings.striker!} team={innings.battingTeam} theme={theme} out={held?.slot === 'striker' ? held.label : undefined} detail={held?.slot === 'striker' ? held.detail : undefined} />}
              {(held?.slot === 'nonStriker' || innings.nonStriker) && <BatterCard batter={held?.slot === 'nonStriker' ? held.batter : innings.nonStriker!} team={innings.battingTeam} theme={theme} out={held?.slot === 'nonStriker' ? held.label : undefined} detail={held?.slot === 'nonStriker' ? held.detail : undefined} />}
            </div>
          )}
        </Presence>
        <Presence show={inPlay && graphics.BowlerCard.isVisible && !!innings?.bowler} enter="up">
          {innings?.bowler && (
            <div style={{ position: 'absolute', left: 40 + 2 * (CARD_W + CARD_GAP), bottom: FOOTER_H + 16 }}>
              <BowlerCard bowler={innings.bowler} team={innings.bowlingTeam} theme={theme} />
            </div>
          )}
        </Presence>

        <Presence show={inPlay && graphics.Timeline.isVisible} enter="down"><TimelineBar state={state} /></Presence>

        {/* stats footer along the bottom, and the last wicket (photo) on the right while no milestone / OUT / six card needs that spot */}
        <Presence show={showScorebug && inPlay} enter="up"><StatsFooter state={state} /></Presence>
        <Presence show={showScorebug && inPlay && !outBatter && !milestone && !sixMeter} enter="pop"><LastWicketCard state={state} top={SIDE_TOP} /></Presence>

        {/* Right end of the timeline row: win probability, LIVE, the channel's round logo; and SUBSCRIBE + the channel name bottom right.
            No z-index: everything rendered after this (break cards, scorecard, line-ups, photo) covers them. */}
        <LiveRow state={state} showWin={showWin && showScorebug} />
        <ChannelWatermark state={state} />
        </div>

        {/* States without live play */}
        {/* toss recorded, match not started yet: the coin toss and its result */}
        {status === 'TossCompleted' && state.tossText && <TossCard state={state} />}
        {!innings && !finished && !(status === 'TossCompleted' && state.tossText) && (
          <InfoCard title="Match starts soon" accent={theme.accentColor} lines={[`${state.homeTeam.name} vs ${state.awayTeam.name}`, seriesLine(state) ?? '', state.tossText ?? '', state.venueName]} />
        )}
        {status === 'InningsBreak' && <InfoCard title="Innings break" accent={theme.accentColor} lines={[...summaryLines(state), chaseTargetLine(state) ?? '']} />}
        {status === 'RainDelay' && <RainEffect />}
        {(status === 'RainDelay' || status === 'Paused') && (state.break
          ? <BreakCard state={state} brk={state.break} />
          : <InfoCard title="Play suspended" accent="#f59e0b" lines={[status === 'RainDelay' ? 'Rain delay' : 'Play paused']} />)}
        {finished && <InfoCard title={status === 'Abandoned' ? 'Match abandoned' : 'Full time'} accent={theme.accentColor} lines={[state.resultText ?? '', ...summaryLines(state), state.series?.scoreText ?? '']} />}

        {/* Test: today's sessions, switched on from the producer console */}
        <Presence show={showSessionSummary(state)} enter="pop"><SessionSummaryCard state={state} /></Presence>

        <Presence show={graphics.FullScorecard.isVisible && state.scorecard.length > 0} enter="pop"><FullScorecardPanel state={state} /></Presence>

        {/* Stacking order, bottom to top. Later = in front: the banner stays BEHIND the player introduction,
            and the big FOUR / SIX / OUT / NO BALL / WIDE / PENALTY bursts are in front of everything. */}
        <Presence show={graphics.Banner.isVisible} enter="up"><BannerBar state={state} /></Presence>

        {/* Pre-match player introduction: shows in any match state, before or during play */}
        <Presence show={selectedLineups(state).length > 0} enter="up"><LineupPanel state={state} /></Presence>

        {/* Pop-up photo from the producer / scorer console (crowd shot, player, sponsor): in front of the banner and line-ups */}
        <Presence show={graphics.Photo?.isVisible === true && typeof graphics.Photo.payload?.url === 'string'} enter="pop"><PhotoPopup state={state} /></Presence>

        {inPlay && newBatter && <NewBatterCard key={newBatter.playerId} batter={newBatter} state={state} />}
        {inPlay && newBowler && !outBatter && <NewBowlerCard key={newBowler.playerId} bowler={newBowler} state={state} />}

        {/* Typed by the producer: pitch report, thank-you to a new subscriber, small-print disclaimer (in front of the cards, behind the bursts) */}
        <Presence show={graphics.PitchReport?.isVisible === true} enter="pop"><PitchCard state={state} /></Presence>
        <Presence show={graphics.Subscriber?.isVisible === true} enter="pop"><SubscriberCard state={state} /></Presence>
        <Presence show={graphics.CareerMilestone?.isVisible === true} enter="pop"><CareerMilestoneCard state={state} /></Presence>
        {/* Stats cards drawn from the live scoring data, and the audience graphics the producer types */}
        <Presence show={inPlay && graphics.Partnership?.isVisible === true} enter="pop"><PartnershipCard state={state} /></Presence>
        <Presence show={graphics.OverComparison?.isVisible === true} enter="pop"><OverComparisonCard state={state} /></Presence>
        <Presence show={inPlay && graphics.WagonWheel?.isVisible === true} enter="pop"><WagonWheelCard state={state} /></Presence>
        <Presence show={inPlay && graphics.PitchMap?.isVisible === true} enter="pop"><PitchMapCard state={state} /></Presence>
        <Presence show={inPlay && graphics.HeadToHead?.isVisible === true} enter="pop"><HeadToHeadCard state={state} /></Presence>
        <Presence show={graphics.WinWorm?.isVisible === true} enter="pop"><WinWormCard state={state} /></Presence>
        <Presence show={graphics.ScorecardFow?.isVisible === true} enter="pop"><ScorecardFowCard state={state} /></Presence>
        <Presence show={graphics.MatchSummary?.isVisible === true} enter="pop"><MatchSummaryCard state={state} /></Presence>
        <Presence show={graphics.Review?.isVisible === true && !!state.reviews?.current} enter="pop"><ReviewCard state={state} /></Presence>
        <Presence show={graphics.ImpactPlayer?.isVisible === true && !!state.substitutions?.items.length} enter="pop"><ImpactPlayerCard state={state} /></Presence>
        <Presence show={graphics.PlayerIntro?.isVisible === true} enter="pop"><PlayerIntroCard state={state} /></Presence>
        <Presence show={graphics.Poll?.isVisible === true} enter="up"><PollCard state={state} /></Presence>
        <Presence show={graphics.SocialHandles?.isVisible === true} enter="up"><SocialCard state={state} /></Presence>
        <Presence show={graphics.Sponsors?.isVisible === true} enter="up"><SponsorStrip state={state} /></Presence>
        <Presence show={graphics.ChatShoutout?.isVisible === true} enter="up"><ChatShoutoutCard state={state} /></Presence>
        <Presence show={graphics.SuperChat?.isVisible === true} enter="pop"><SuperChatCard state={state} /></Presence>
        <Presence show={graphics.Disclaimer?.isVisible === true} enter="up"><DisclaimerBar state={state} /></Presence>
        <Presence show={graphics.Alert?.isVisible === true} enter="pop"><AlertBanner state={state} /></Presence>

        {/* The dismissed batter on the right, the incoming one on the left; a bowler's milestone waits until the OUT card is gone */}
        {inPlay && outBatter && <OutBatterCard key={outBatter.id} out={outBatter} state={state} />}
        {inPlay && milestone && <MilestoneCard key={milestone.id} milestone={milestone} />}
        {inPlay && sixMeter && <SixMeterCard key={sixMeter.id} meter={sixMeter} />}

        {inPlay && deadBall && <DeadBallFlash />}
        {inPlay && <EventBurst state={state} />}
      </div>
      {/* In a normal browser tab (not OBS) audio stays locked until one click: say so, only on the preview with a background */}
      {showBackground && soundLocked && (
        <div data-testid="sound-locked" style={{ position: 'fixed', left: 12, bottom: 12, padding: '6px 12px', borderRadius: 8, background: 'rgba(0,0,0,.75)', color: '#fff', font: '600 14px system-ui, sans-serif', pointerEvents: 'none' }}>
          Sound is off until you click this page once
        </div>
      )}
    </div>
  )
}
