import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ClipboardList, Eye, EyeOff, Keyboard, Maximize2, Minimize2, Radio, Volume2, BellRing } from 'lucide-react'
import { playSiren } from '../../lib/sound'
import { useLiveMatch } from '../../hooks/useLiveMatch'
import ConnectionBanner from '../../components/ConnectionBanner'
import { Button, Card, ConfirmDialog, Field, Input, Modal, Spinner, StatusBadge } from '../../components/ui'
import { cn } from '../../lib/utils'
import ScoreStrip from '../../components/scorer/ScoreStrip'
import ScoringPad from '../../components/scorer/ScoringPad'
import WicketModal from '../../components/scorer/WicketModal'
import PreInnings from '../../components/scorer/PreInnings'
import { AbsentHurtModal, CheatSheet, CompleteMatchModal, OversLostModal, PenaltyModal, PlayerPicker, RetireModal, ReviseModal, UndoModal } from '../../components/scorer/Dialogs'
import { useScorer } from './useScorer'
import { LineupToggle } from '../../components/scorer/LineupAirToggle'
import PlacementPad from '../../components/scorer/PlacementPad'
import SixMeterPad from '../../components/scorer/SixMeterPad'
import ThemeToggle from '../../components/ThemeToggle'
import NextPlayerPanel from '../../components/scorer/NextPlayerPanel'
import PowerSurgeCard from '../../components/scorer/PowerSurgeCard'
import BreaksCard from '../../components/scorer/BreaksCard'
import { RecentBalls } from '../../components/scorer/RecentBalls'
import { SuggestBar } from '../../components/scorer/SuggestBar'
import type { PadAction } from './buildRequest'
import { PhotoPopupControl } from '../../components/PhotoPopupControl'
import { AlertControl } from '../../components/TextGraphicsControl'
import { ManualScorecardModal } from '../../components/scorer/ManualScorecardModal'
import { FeedPanel } from '../../components/scorer/FeedPanel'
import { Panel } from '../../components/scorer/Panel'
import { Image as ImageIcon, CalendarClock } from 'lucide-react'
import { SessionSummaryControl } from '../../components/scorer/SessionSummaryControl'
import { DecisionControl } from '../../components/DecisionControl'

type Dlg = null | 'wicket' | 'editWicket' | 'edit' | 'undo' | 'retire' | 'penalty' | 'endInnings' | 'declare' | 'complete'
  | 'oversLost' | 'cheat' | 'changeBowler' | 'cancelInnings' | 'session' | 'absent' | 'revise' | 'manual' | 'manualReset'

/** A folding side-panel card of buttons (see Panel: the chevron in its heading hides or shows it, remembered in this browser). */
function Group({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <Panel id={id} title={title}>
      <div className="flex flex-wrap gap-2 pt-1">{children}</div>
    </Panel>
  )
}

export default function ScorerConsole() {
  const { matchId = '' } = useParams()
  const { state, status, apply } = useLiveMatch(matchId)
  const sc = useScorer(matchId, apply)
  const [dlg, setDlg] = useState<Dlg>(null)
  const [preview, setPreview] = useState(true)
  const [editReason, setEditReason] = useState('')
  /** The ball being fixed from the 'Last 5 balls' list; null = the last ball (the plain Edit last ball). */
  const [fixId, setFixId] = useState<string | null>(null)
  const stage = useRef<HTMLDivElement>(null)
  const [full, setFull] = useState(false)
  useEffect(() => {
    const sync = () => setFull(document.fullscreenElement === stage.current)
    document.addEventListener('fullscreenchange', sync)
    return () => document.removeEventListener('fullscreenchange', sync)
  }, [])
  const toggleFull = () => { if (document.fullscreenElement) void document.exitFullscreen(); else void stage.current?.requestFullscreen?.() }

  const close = useCallback(() => setDlg(null), [])
  const openWicket = useCallback(() => setDlg('wicket'), [])
  const openUndo = useCallback(() => setDlg('undo'), [])
  const swap = useCallback(() => { void sc.swapStrike() }, [sc])

  // the tab title names the page (WCAG 2.4.2)
  useEffect(() => { document.title = state ? `Scoring · ${state.title}` : 'Scoring · Cricket Stream' }, [state?.title]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!state) {
    return <div className="grid min-h-full place-items-center bg-slate-100"><Spinner label={status === 'notfound' ? 'Match not found. Open it from the Matches list.' : status === 'offline' ? 'Cannot reach the server. Check the API is running and the address in the URL. Retrying…' : 'Loading match…'} /></div>
  }

  const a = state.actions
  const inn = state.innings
  const inProgress = inn?.status === 'InProgress'
  const paused = state.status === 'RainDelay' || state.status === 'Paused'
  // After a wicket / an over the scorer is asked who is next, in the side panel and only when ready (no pop-up, nothing goes on air meanwhile).
  const needBatter = inProgress && a.awaitingNewBatter
  const needBowler = inProgress && !a.awaitingNewBatter && a.awaitingNewBowler
  const padDisabled = sc.busy || !a.canScoreBall
  const finished = state.status === 'Completed' || state.status === 'Abandoned'

  const doScore = async (action: PadAction) => { await sc.score(action) }
  const submitWicket = async (action: Extract<PadAction, { kind: 'wicket' }>) => { if ((await sc.score(action)) === 'ok') close() }
  const saveEdit = (action: PadAction) => (fixId ? sc.fixBall(fixId, action, editReason.trim()) : sc.editLast(action, editReason.trim()))
  const submitEdit = async (action: PadAction) => { if ((await saveEdit(action)) === 'ok') close() }
  const submitEditWicket = async (action: Extract<PadAction, { kind: 'wicket' }>) => { if ((await saveEdit(action)) === 'ok') close() }
  const run = (p: Promise<unknown>, after: () => void = close) => { void p.then(after) }

  return (
    <div className="min-h-full bg-[#eef1f8] dark:bg-transparent">
      <header className="z-30 flex flex-wrap items-center gap-x-3 gap-y-2 border-b-[3px] border-b-[#f5c542] bg-white px-3 py-2 shadow-sm sm:sticky sm:top-0 sm:px-4">
        {/* on a phone the title gets the whole first line and the buttons wrap onto the next one */}
        <div className="flex min-w-0 basis-full items-center gap-2 sm:basis-0 sm:flex-1">
          <Link to={`/admin/matches/${matchId}`} aria-label="Back to match" className="rounded p-1 text-slate-500 hover:bg-slate-100"><ArrowLeft className="size-5" /></Link>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-base font-bold text-slate-900 sm:text-lg">{state.title}</h1>
            <p className="truncate text-xs text-slate-500">{state.tournamentName} · {state.venueName}</p>
          </div>
        </div>
        <Link to={`/admin/matches/${matchId}/scorecard`} aria-label="Scorecard" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"><ClipboardList className="size-4" /><span className="hidden sm:inline">Scorecard</span></Link>
        <StatusBadge status={state.status} />
        <Link to={`/producer/${matchId}`} aria-label="Producer console" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"><Radio className="size-4" /><span className="hidden sm:inline">Producer</span></Link>
        <Button size="sm" variant="secondary" aria-label="Preview" aria-pressed={preview} onClick={() => setPreview((p) => !p)}>{preview ? <EyeOff className="size-4" /> : <Eye className="size-4" />}<span className="hidden sm:inline">Preview</span></Button>
        <Button size="sm" variant="secondary" aria-label="Test siren sound" title="Play the no-ball siren to check your volume" onClick={playSiren}><Volume2 className="size-4" /></Button>
        <ThemeToggle />
        <Button size="sm" variant="secondary" aria-label="Keyboard shortcuts" onClick={() => setDlg('cheat')}><Keyboard className="size-4" /></Button>
        {/* a full-width bar inside the (sticky) header, so it stays in view while scoring */}
        <ConnectionBanner status={status} />
      </header>

      <div className="mx-auto grid max-w-7xl gap-4 p-3 sm:p-4 lg:grid-cols-[minmax(0,1fr)_22rem] lg:grid-rows-[auto_1fr]">
        {/* who is next: first on a phone (right under the header), top of the side panel on a wide screen */}
        {(needBatter || needBowler) && (
          <div className="lg:col-start-2 lg:row-start-1">
            {needBatter
              ? <NextPlayerPanel kind="batter" players={a.availableBatters} returning={a.retiredHurtIds} busy={sc.busy} onPick={(p) => void sc.newBatter(p.id)}
                  footer={a.availableBatters.length === 0 ? <Button variant="danger" onClick={() => setDlg('endInnings')}>End innings</Button> : undefined} />
              : <NextPlayerPanel kind="bowler" players={a.eligibleBowlers} busy={sc.busy} onPick={(p) => void sc.newBowler(p.id)} />}
          </div>
        )}
        <div className="flex min-w-0 flex-col gap-4 lg:col-start-1 lg:row-span-2 lg:row-start-1">
          {finished && (
            <div role="status" className="rounded-xl bg-purple-700 p-4 text-center text-lg font-bold text-white">{state.resultText ?? state.status}</div>
          )}
          {paused && (
            <div role="status" className="flex items-center justify-between gap-3 rounded-xl bg-amber-700 p-4 font-bold text-white">
              <span>{state.break?.label ?? (state.status === 'RainDelay' ? 'Rain delay' : 'Match paused')}. Scoring is locked.</span>
              <Button variant="secondary" loading={sc.busy} onClick={() => void sc.resume()}>Resume play</Button>
            </div>
          )}

          {/* The TV scoreboard exactly as OBS will show it; it updates on every ball you score. */}
          {preview && (
            <Card className="overflow-hidden">
              <div ref={stage} className="group relative aspect-video w-full bg-black [&:fullscreen]:aspect-auto [&:fullscreen]:h-screen">
                <iframe title="TV scoreboard preview" src={`/overlay/${matchId}?bg=1`} allow="autoplay; fullscreen" className="size-full border-0" />
                <button type="button" onClick={toggleFull} aria-label={full ? 'Exit full screen' : 'Full screen'} title={full ? 'Exit full screen (Esc)' : 'Full screen'}
                  className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-lg bg-black/70 px-3 py-1.5 text-sm font-semibold text-white opacity-80 transition hover:opacity-100 focus-visible:outline-2 focus-visible:outline-white">
                  {full ? <Minimize2 className="size-4" aria-hidden /> : <Maximize2 className="size-4" aria-hidden />}{full ? 'Exit' : 'Full screen'}
                </button>
              </div>
            </Card>
          )}

          {inn && <ScoreStrip state={state} />}
          {inn && <SuggestBar state={state} apply={apply} />}

          {inProgress ? (
            <Card className="p-4">
              <ScoringPad disabled={padDisabled} freeHit={inn.freeHit} shortcuts={dlg === null}
                onAction={(x) => void doScore(x)} onWicket={openWicket} onSwap={swap} onUndo={openUndo} />
              {!a.canScoreBall && !paused && (a.awaitingNewBatter || a.awaitingNewBowler) && <p role="status" className="mt-3 text-sm font-semibold text-amber-700">Choose the {a.awaitingNewBatter ? 'incoming batter' : 'next bowler'} to continue.</p>}
            </Card>
          ) : (!finished || a.canStartSuperOver) && (
            <PreInnings state={state} busy={sc.busy} matchId={matchId}
              onRecordToss={(w, d) => void sc.recordToss(w, d)} onStartMatch={() => void sc.startMatch()} onStart={(i) => void sc.startInnings(i)} onComplete={() => setDlg('complete')} />
          )}

          {/* below the pad so the pad never moves while the list fills up */}
          {inn && <RecentBalls state={state} busy={sc.busy} onUndo={openUndo} onFix={(id) => { setEditReason('Wrong result'); setFixId(id); setDlg('edit') }} />}
        </div>

        <aside className={cn("flex flex-col gap-4 lg:col-start-2", (needBatter || needBowler) ? "lg:row-start-2" : "lg:row-start-1")} aria-label="Scorer actions">
          {/* live data feed: Sync now + auto-sync switch; scoring by hand keeps working alongside it */}
          <FeedPanel matchId={matchId} apply={apply} />

          {inProgress && inn?.powerSurge && <PowerSurgeCard surge={inn.powerSurge} busy={sc.busy} onStart={() => void sc.powerSurge(true)} onCancel={() => void sc.powerSurge(false)} />}

          <BreaksCard isTest={state.isTest} current={state.break ?? (paused ? { kind: 'Other', label: state.status === 'RainDelay' ? 'Rain delay' : 'Match paused', plannedSeconds: 0, elapsedSeconds: 0 } : null)}
            canStart={state.status === 'Live' || state.status === 'InningsBreak'} busy={sc.busy}
            onStart={(k, m) => void sc.startBreak(k, m)} onResume={() => void sc.resume()} />

          <Group id="correct" title="Correct">
            {/* type figures straight in (a whole scorecard, a batter's runs, the total...); ball-by-ball carries on from them */}
            <Button variant="primary" disabled={sc.busy || !inProgress} onClick={() => setDlg('manual')}>Edit scorecard{inn?.hasManualFigures ? ' ✎' : ''}</Button>
            <Button variant="warning" disabled={sc.busy || !a.canUndo} onClick={openUndo}>Undo ball</Button>
            <Button variant="secondary" disabled={sc.busy || !a.canUndo || !state.lastBall} onClick={() => { setEditReason('Wrong runs'); setFixId(null); setDlg('edit') }}>Edit last ball</Button>
            <Button variant="secondary" disabled={sc.busy || !inProgress || a.awaitingNewBatter || paused} onClick={swap}>Swap strike</Button>
            <Button variant="secondary" disabled={sc.busy || !inProgress || a.awaitingNewBatter} onClick={() => setDlg('retire')}>Retire batter</Button>
            <Button variant="secondary" disabled={sc.busy || !inProgress} onClick={() => setDlg('absent')}>Absent hurt</Button>
            <Button variant="secondary" disabled={sc.busy || !inProgress} onClick={() => setDlg('penalty')}>Penalty runs</Button>
            <Button variant="secondary" disabled={sc.busy || !inProgress || paused} onClick={() => void sc.deadBall()}>Dead ball</Button>
            {a.canReviseTarget && <Button variant="secondary" disabled={sc.busy || !inProgress} onClick={() => setDlg('revise')}>Revise overs / target</Button>}
            <Button variant="secondary" disabled={sc.busy || !inProgress || !inn?.bowler || a.awaitingNewBowler} onClick={() => setDlg('changeBowler')}>Change bowler</Button>
          </Group>

          {inProgress && state.lastBall?.kind === 'Six' && <SixMeterPad lastBall={state.lastBall} busy={sc.busy} onSet={(m) => void sc.sixDistance(m)} />}

          {inProgress && state.lastBall && <PlacementPad key={state.lastBall.ballId} lastBall={state.lastBall} busy={sc.busy} onSet={(p) => void sc.placement(p)} />}

          <Panel id="drs-substitutes" title="Review and substitutes">
            <div className="pt-1"><DecisionControl state={state} apply={apply} /></div>
          </Panel>

          <Group id="innings-match" title="Innings & match">
            <Button variant="secondary" disabled={sc.busy || !inProgress} onClick={() => setDlg('endInnings')}>End innings</Button>
            {a.canDeclare && <Button variant="secondary" disabled={sc.busy} onClick={() => setDlg('declare')}>Declare</Button>}
            <Button variant="secondary" disabled={sc.busy || !inProgress || state.lastBall !== null} onClick={() => setDlg('cancelInnings')}>Cancel innings start</Button>
            <Button variant="danger" disabled={sc.busy || !a.canComplete} onClick={() => setDlg('complete')}>Complete match</Button>
          </Group>

          {state.isTest && state.testClock && (
            <Group id="test-clock" title={`Test clock · Day ${state.testClock.day} : Session ${state.testClock.session}`}>
              <p className="w-full text-sm text-slate-600">{state.testClock.oversLeftToday} overs left today{state.testClock.oversLostToday > 0 ? ` (${state.testClock.oversLostToday} lost)` : ''}</p>
              <Button variant="secondary" disabled={sc.busy} onClick={() => setDlg('session')}>Next session</Button>
              <Button variant="secondary" disabled={sc.busy} onClick={() => setDlg('oversLost')}>Overs lost today</Button>
            </Group>
          )}

          {/* Test: today's sessions, and the session summary card on the overlay */}
          {state.isTest && (
            <Panel id="session-summary" title="Session summary" icon={<CalendarClock className="size-4" aria-hidden />}
              badge={state.graphics.SessionSummary?.isVisible ? <span className="rounded bg-emerald-700 px-1.5 py-0.5 text-[10px] font-bold text-white">ON AIR</span> : undefined}>
              <SessionSummaryControl state={state} apply={apply} />
            </Panel>
          )}

          {state.scorecard.length > 0 && (
            <Panel id="innings" title="Innings">
              <ul className="space-y-1 text-sm">
                {state.scorecard.map((c) => (
                  <li key={c.inningsNumber} className="flex justify-between"><span>{c.battingTeam.shortName} · inns {c.inningsNumber}</span><span className="font-mono font-semibold">{c.runs}/{c.wickets} ({c.overs})</span></li>
                ))}
              </ul>
            </Panel>
          )}

          {/* put a team's playing XI on air without leaving the scoring screen */}
          <LineupToggle state={state} onState={apply} />

          {/* flash WICKET ALERT / BIG OVER COMING on the stream with one tap */}
          <Panel id="alerts" title="Alerts" icon={<BellRing className="size-4" aria-hidden />}
            badge={state.graphics.Alert?.isVisible ? <span className="rounded bg-red-700 px-1.5 py-0.5 text-[10px] font-bold text-white">ON AIR</span> : undefined}>
            <AlertControl state={state} apply={apply} compact />
          </Panel>

          {/* pop a photo up on the stream without leaving the scoring screen */}
          <Panel id="photo" title="Photo pop-up" icon={<ImageIcon className="size-4" aria-hidden />}
            badge={state.graphics.Photo?.isVisible ? <span className="rounded bg-emerald-700 px-1.5 py-0.5 text-[10px] font-bold text-white">ON AIR</span> : undefined}>
            <PhotoPopupControl state={state} apply={apply} compact />
          </Panel>
        </aside>
      </div>

      {/* ---- dialogs ---- */}
      {dlg === 'wicket' && inn && <WicketModal state={state} serverError={sc.error} busy={sc.busy} onClose={close} onSubmit={(x) => void submitWicket(x)} />}
      {dlg === 'edit' && inn && (
        <Modal open onClose={close} title={fixId ? 'Fix this ball' : 'Edit last ball'} size="lg" footer={<Button variant="secondary" onClick={close}>Cancel</Button>}>
          <div className="flex flex-col gap-4">
            <p className="text-sm text-slate-600">{fixId ? 'Press the correct result for this ball. The balls after it are replayed on top, so the score and figures are recalculated. If this ball becomes or stops being a wicket, the next batter changes too. The old ball is kept in the audit log.' : 'Press the correct result. The last ball is replaced (the old one is kept in the audit log).'}</p>
            <Field label="Reason" error={editReason.trim().length < 3 ? 'Give a reason (min 3 characters).' : undefined}>
              {(id) => <Input id={id} value={editReason} onChange={(e) => setEditReason(e.target.value)} />}
            </Field>
            <ScoringPad disabled={sc.busy || editReason.trim().length < 3} freeHit={false} shortcuts={false}
              onAction={(x) => void submitEdit(x)} onWicket={() => setDlg('editWicket')} />
          </div>
        </Modal>
      )}
      {dlg === 'editWicket' && inn && <WicketModal state={state} title="Replace last ball with a wicket" serverError={sc.error} busy={sc.busy} onClose={() => setDlg('edit')} onSubmit={(x) => void submitEditWicket(x)} />}
      {dlg === 'undo' && <UndoModal lastBall={state.lastBall} onClose={close} onConfirm={(r) => run(sc.undo(r))} />}
      {dlg === 'retire' && inn && <RetireModal state={state} onClose={close} onConfirm={(p, n, r) => run(sc.retire(p, n, r))} />}
      {dlg === 'penalty' && inn && <PenaltyModal battingName={inn.battingTeam.name} bowlingName={inn.bowlingTeam.name} onClose={close} onConfirm={(runs, r, toFielding) => run(sc.penalty(runs, r, toFielding))} />}
      {dlg === 'absent' && inn && (
        <AbsentHurtModal busy={sc.busy} onClose={close} onSet={(id, absent) => void sc.absentHurt(id, absent)}
          available={a.availableBatters.filter((p) => !(a.retiredHurtIds ?? []).includes(p.id))}
          absent={a.battingXI.filter((p) => (a.absentHurtIds ?? []).includes(p.id))} />
      )}
      {dlg === 'revise' && inn && (
        <ReviseModal oversNow={inn.oversLimit || state.oversPerInnings} maxOvers={100 /* the server checks it against the match rules */}
          hasTarget={inn.target !== null} targetNow={inn.target} onClose={close} onConfirm={(o, t, r) => run(sc.revise(o, t, r))} />
      )}
      {dlg === 'complete' && <CompleteMatchModal state={state} onClose={close} onConfirm={(c) => run(sc.complete(c))} />}
      {dlg === 'oversLost' && state.testClock && (
        <OversLostModal current={state.testClock.oversLostToday} max={90} onClose={close} onConfirm={(n) => run(sc.oversLost(n))} />
      )}
      {dlg === 'cheat' && <CheatSheet onClose={close} />}
      {dlg === 'manual' && inn && (
        <ManualScorecardModal state={state} busy={sc.busy} onClose={close} onReset={() => setDlg('manualReset')}
          onSave={(r) => void sc.setScorecard(r).then((o) => { if (o === 'ok') close() })} />
      )}
      <ConfirmDialog open={dlg === 'manualReset'} title="Go back to the ball-by-ball figures?" confirmLabel="Remove typed figures" danger loading={sc.busy}
        message="Every figure typed by hand in this innings is removed; the scorecard shows only what the balls say."
        onClose={() => setDlg('manual')} onConfirm={() => run(sc.clearScorecard())} />
      {dlg === 'changeBowler' && (
        <PlayerPicker title="Change bowler mid-over" hint="Use only if the bowler cannot finish the over (injury). The new bowler finishes the over." players={a.eligibleBowlers}
          busy={sc.busy} onClose={close} onPick={(p) => run(sc.newBowler(p.id, true))} />
      )}

      <ConfirmDialog open={dlg === 'endInnings'} title="End the innings?" confirmLabel="End innings" danger loading={sc.busy}
        message="This closes the current innings now (all out, time up, forfeit). It cannot be undone except by undoing the last ball."
        onClose={close} onConfirm={() => run(sc.endInnings(false))} />
      <ConfirmDialog open={dlg === 'declare'} title="Declare the innings?" confirmLabel="Declare" danger loading={sc.busy}
        message={`${inn?.battingTeam.name ?? 'The batting side'} declare at ${inn?.runs}/${inn?.wickets}.`}
        onClose={close} onConfirm={() => run(sc.endInnings(true))} />
      <ConfirmDialog open={dlg === 'cancelInnings'} title="Cancel this innings start?" confirmLabel="Cancel innings start" danger loading={sc.busy}
        message="No ball has been scored. The innings is removed so you can start it again with different openers."
        onClose={close} onConfirm={() => run(sc.cancelInnings())} />
      <ConfirmDialog open={dlg === 'session'} title="Move to the next session?" confirmLabel="Next session" loading={sc.busy}
        message={state.testClock ? `Currently Day ${state.testClock.day}, Session ${state.testClock.session}. After the last session the next day starts and lost overs reset.` : ''}
        onClose={close} onConfirm={() => run(sc.advanceSession())} />
    </div>
  )
}

