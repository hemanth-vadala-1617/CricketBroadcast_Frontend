// Mirrors CricketStream.Contracts (camelCase JSON). The server owns all cricket maths; the UI renders these verbatim.

export type Role = 'SuperAdmin' | 'Admin' | 'Scorer' | 'Producer' | 'Viewer'

export interface AuthUser { userId: string; email: string; roles: Role[]; displayName?: string }
export interface AuthResponse { token: string; refreshToken: string; userId: string; email: string; roles: Role[]; displayName?: string }

export interface TeamLite { id: string; name: string; shortName: string; logoUrl: string | null; primaryColor: string | null; secondaryColor: string | null }
export interface Team extends TeamLite { country: string; isActive: boolean; playerCount: number; tournamentIds?: string[] }
export interface TeamInput { name: string; shortName: string; country: string; logoUrl: string | null; primaryColor: string | null; secondaryColor: string | null; tournamentIds?: string[] }

export type PlayerRole = 'Batter' | 'Bowler' | 'AllRounder' | 'WicketKeeper'
export interface Player {
  id: string; currentTeamId: string | null; currentTeamName: string | null
  firstName: string; lastName: string; displayName: string; shortName: string; photoUrl: string | null
  jerseyNumber: number; battingStyle: string; bowlingStyle: string; playerRole: PlayerRole; isActive: boolean
  careerLabel: string; careerMatches: number | null; careerRuns: number | null; careerAverage: number | null
  careerStrikeRate: number | null; careerFifties: number | null; careerHundreds: number | null
  /** Comma separated short phrases for the player introduction ("Chasing targets, Drives through the covers"). */
  strengths?: string; weaknesses?: string
}
export type PlayerInput = Omit<Player, 'id' | 'currentTeamName'>

export interface Venue { id: string; name: string; city: string; state: string; country: string; capacity: number; timezone: string; logoUrl: string | null; groundImageUrl: string | null }
export type VenueInput = Omit<Venue, 'id'>

export type MatchFormat = 'T20' | 'ODI' | 'TEST' | 'CUSTOM'
export interface Tournament {
  id: string; name: string; shortName: string; season: string; format: MatchFormat
  startDate: string; endDate: string; logoUrl: string | null; status: string; description: string | null
  defaultMatchRulesId: string | null; overlayThemeId: string | null
  /** Tournament = many teams; Series = two teams playing seriesMatches matches. */
  kind: CompetitionKind; seriesMatches: number | null; seriesTeamAId: string | null; seriesTeamBId: string | null
  /** A mixed series: how many Tests, ODIs and T20s (seriesMatches is their total). All empty for a one-format series. */
  seriesTests?: number | null; seriesOdis?: number | null; seriesT20s?: number | null
  /** Read only: the series score (null for a tournament). */
  standing?: SeriesStanding | null
}
export type CompetitionKind = 'Tournament' | 'Series'
export interface SeriesStanding {
  teamAShortName: string; teamBShortName: string; teamAWins: number; teamBWins: number; ties: number; draws: number; noResults: number
  played: number; remaining: number; decided: boolean; text: string
}
export type TournamentInput = Omit<Tournament, 'id' | 'standing'>

export interface MatchRules {
  id: string; name: string; isTest: boolean; ballsPerOver: number; oversPerInnings: number; maxOversPerBowler: number
  powerSurgeEnabled?: boolean; powerSurgeOvers?: number; powerSurgeFromOver?: number; powerSurgeToOver?: number
  powerplayOvers: number; wideRuns: number; noBallRuns: number; freeHitEnabled: boolean; followOnEnabled: boolean
  inningsPerSide: number; days: number; oversPerDay: number; sessionsPerDay: number; newBallAfterOvers: number; followOnMargin: number
}
export type MatchRulesInput = Omit<MatchRules, 'id'>

export interface OverlayTheme {
  id: string; name: string; primaryColor: string; secondaryColor: string; accentColor: string
  backgroundUrl: string | null; logoUrl: string | null; watermarkUrl: string | null; watermarkText: string | null; useTeamColors: boolean
}
export type OverlayThemeInput = Omit<OverlayTheme, 'id'>

export type MatchStatus = 'Scheduled' | 'TossCompleted' | 'Live' | 'InningsBreak' | 'RainDelay' | 'Paused' | 'Completed' | 'Abandoned' | 'Cancelled'

export interface MatchSummary {
  id: string; title: string; tournamentId: string; tournamentName: string
  homeTeamId: string; awayTeamId: string; homeTeamName: string; awayTeamName: string; homeShortName: string; awayShortName: string
  venueId: string; venueName: string; matchRulesId: string; overlayThemeId: string | null
  matchFormat: MatchFormat; status: MatchStatus; scheduledStart: string | null
  tossWinnerTeamId: string | null; tossDecision: 'Bat' | 'Bowl' | null; resultText: string | null; squadSize: number
  seriesMatchNumber?: number | null; seriesLabel?: string | null
}
export interface CreateMatchInput {
  tournamentId: string; homeTeamId: string; awayTeamId: string; venueId: string; matchRulesId: string
  overlayThemeId: string | null; title: string | null; matchFormat: MatchFormat; scheduledStart: string | null
  seriesMatchNumber?: number | null
}

export interface SquadMember { playerId: string; name: string; photoUrl: string | null; role?: string; isPlayingXI: boolean; isCaptain: boolean; isWicketKeeper: boolean; battingOrder: number }
export interface SquadStaff { name: string; role: string }
export interface Squad { teamId: string; players: SquadMember[]; staff: SquadStaff[] }
export interface SquadPlayerInput { playerId: string; isPlayingXI: boolean; isCaptain: boolean; isWicketKeeper: boolean; battingOrder: number }

// ---------------- live match state ----------------
export interface Theme { primaryColor: string; secondaryColor: string; accentColor: string; logoUrl: string | null; watermarkUrl: string | null; watermarkText: string | null; useTeamColors: boolean }
export interface PlayerLite { id: string; name: string; shortName: string; photoUrl: string | null; isWicketKeeper: boolean }
export interface BatterCareer { label: string; matches: number | null; runs: number | null; average: number | null; strikeRate: number | null; fifties: number | null; hundreds: number | null }
export interface Batter {
  playerId: string; name: string; shortName: string; photoUrl: string | null; runs: number; balls: number; fours: number; sixes: number; strikeRate: number; onStrike: boolean
  firstName: string; lastName: string; jerseyNumber: number; battingStyle: string; career: BatterCareer | null
}
export interface Bowler { playerId: string; name: string; shortName: string; photoUrl: string | null; overs: string; maidens: number; runs: number; wickets: number; economy: number }
export interface PartnerShare { playerId: string; name: string; shortName: string; runs: number; balls: number }
export interface Shot {
  ballId: string; batterId: string; batterName: string; bowlerId: string; bowlerName: string; runs: number
  kind: 'Dot' | 'Runs' | 'Four' | 'Six' | 'Wicket'
  shotX: number | null; shotY: number | null; pitchX: number | null; pitchY: number | null
}
export interface Matchup {
  batterId: string; batterName: string; batterShortName: string; bowlerId: string; bowlerName: string; bowlerShortName: string
  runs: number; balls: number; dots: number; fours: number; sixes: number; outs: number
  chips: { label: string; kind: string }[]
}
export interface WinEstimate { available: boolean; battingShortName: string; bowlingShortName: string; battingPercent: number; history: number[] }
export interface InningsOvers { inningsNumber: number; teamShortName: string; color: string; overs: { over: number; runs: number; wickets: number }[] }
export interface InningsState {
  inningsId: string; inningsNumber: number; status: 'NotStarted' | 'InProgress' | 'Completed'; isFollowOn: boolean
  battingTeam: TeamLite; bowlingTeam: TeamLite
  runs: number; wickets: number; overs: string; legalBalls: number; currentRunRate: number; extras: number
  target: number | null; runsRequired: number | null; ballsRemaining: number | null; requiredRunRate: number | null
  projectedScore: number; leadText: string | null; leadRuns: number | null
  partnership: { runs: number; balls: number; batters?: PartnerShare[] }
  /** Balls of this innings with a shot and/or pitch position entered (wagon wheel, pitch map). */
  shots?: Shot[]
  matchups?: Matchup[]
  freeHit: boolean; powerplay: boolean; newBallDue: boolean
  isSuperOver?: boolean; isDls?: boolean; oversLimit?: number; deadBalls?: number; hasManualFigures?: boolean
  /** Runs and wickets in the last five overs bowled (the current over included). */
  lastFiveOvers?: { overs: number; runs: number; wickets: number }
  powerSurge?: PowerSurge | null
  striker: Batter | null; nonStriker: Batter | null; bowler: Bowler | null
}
export interface InningsSummary { inningsNumber: number; teamShortName: string; runs: number; wickets: number; overs: string; isDeclared: boolean; text: string }
export type BallKind = 'Dot' | 'Runs' | 'Four' | 'Six' | 'Wicket' | 'Wide' | 'NoBall' | 'Bye' | 'LegBye'
export interface LastBall { shotX?: number | null; shotY?: number | null; pitchX?: number | null; pitchY?: number | null; ballId: string; label: string; kind: BallKind; runs: number; sixStreak?: number; fourStreak?: number; wicketStreak?: number; duckType?: 'Duck' | 'Golden' | 'Diamond' | null; duckName?: string | null; sixDistance?: number | null }
/** The batter who has just been dismissed, with his final figures (the "OUT" card). id is new for every dismissal. */
export interface OutBatter {
  id: string; playerId: string; name: string; shortName: string; photoUrl: string | null
  runs: number; balls: number; fours: number; sixes: number; strikeRate: number
  dismissalText: string; fallOfWicket: string; bowlerName: string | null
}
export interface SeriesInfo { name: string; shortName: string; matchLabel: string; totalMatches: number; homeWins: number; awayWins: number; scoreText: string }
export interface Milestone { id: string; kind: 'Runs' | 'Maiden' | 'FourWickets' | 'FiveWickets'; value: number; playerId: string; name: string; photoUrl: string | null; detail: string }
// Penalty runs awarded without a ball. The id is new for every award, so the overlay can tell a new one from one already shown.
export interface LastPenalty { id: string; runs: number }
export interface RecentBall { ballId: string; label: string; kind: BallKind; batter: string; bowler: string; over: string }
export interface BallChip { label: string; kind: BallKind }
export interface OverTimeline { overNumber: number; bowlerName: string; runs: number; wickets: number; legalBalls: number; isCompleted: boolean; balls: BallChip[] }
export interface SessionFigures { session: number; runs: number; wickets: number; legalBalls: number; overs: string; runRate: number; isCurrent: boolean; started: boolean }
export interface TestClock { day: number; session: number; oversLeftToday: string; oversLostToday: number; sessions?: SessionFigures[] }
export interface WinProbability { home: number; draw: number; away: number }
export interface GraphicVisibility { isVisible: boolean; payload: Record<string, unknown> | null }
export type GraphicKey = 'Scorebug' | 'BatterCards' | 'BowlerCard' | 'Timeline' | 'WinProbability' | 'FullScorecard' | 'Banner' | 'TeamLineup' | 'Photo' | 'SessionSummary' | 'Disclaimer' | 'PitchReport' | 'Subscriber' | 'Alert' | 'CareerMilestone' | 'SuperChat' | 'Poll' | 'ChatShoutout' | 'Sponsors' | 'SocialHandles' | 'Partnership' | 'OverComparison' | 'WagonWheel' | 'PitchMap' | 'HeadToHead' | 'WinWorm' | 'ScorecardFow' | 'MatchSummary' | 'Review' | 'ImpactPlayer' | 'PlayerIntro'

/** The stoppage in progress (strategic timeout, drinks break, lunch...). elapsedSeconds is as of when the server built this state. */
export interface MatchBreak { kind: string; label: string; plannedSeconds: number; elapsedSeconds: number }

/** BBL Power Surge for the innings (null when the match rules have none). */
export interface PowerSurge {
  active: boolean; used: boolean; canStart: boolean; canCancel: boolean; startOver: number; overs: number; oversLeft: number
  pending?: boolean; earliestOver?: number; latestOver?: number; nextStartOver?: number
}

export interface MatchActions {
  canRecordToss: boolean; canStartMatch: boolean; canStartInnings: boolean
  awaitingNewBatter: boolean; awaitingNewBowler: boolean; canScoreBall: boolean; canUndo: boolean
  inningsOver: boolean; canDeclare: boolean; followOnAvailable: boolean; canComplete: boolean
  followOnLead?: number; canStartSuperOver?: boolean; canReviseTarget?: boolean
  retiredHurtIds?: string[]; absentHurtIds?: string[]
  nextBattingTeamId: string | null
  availableBatters: PlayerLite[]; eligibleBowlers: PlayerLite[]; battingXI: PlayerLite[]; fieldingXI: PlayerLite[]
}

export interface BatterLine { playerId: string; name: string; isCaptain: boolean; isWicketKeeper: boolean; runs: number; balls: number; fours: number; sixes: number; strikeRate: number; status: string; dismissalText: string; outByHand?: boolean }
export interface BowlerLine { playerId: string; name: string; overs: string; maidens: number; runs: number; wickets: number; wides: number; noBalls: number; economy: number }
export interface FallOfWicket { wicketNumber: number; score: number; overs: string; batterName: string }
export interface InningsScorecard {
  inningsNumber: number; battingTeam: TeamLite; runs: number; wickets: number; overs: string; extras: number; runRate: number; extrasText: string; isCompleted: boolean
  batting: BatterLine[]; bowling: BowlerLine[]; fallOfWickets: FallOfWicket[]; yetToBat: string[]
  absentHurt?: string[]; isSuperOver?: boolean; isFollowOn?: boolean; isDls?: boolean
}

export interface LineupPlayer {
  playerId: string; firstName: string; lastName: string; displayName: string; photoUrl: string | null
  isCaptain: boolean; isWicketKeeper: boolean; battingOrder: number
  role?: string; strengths?: string[]; weaknesses?: string[]
  jerseyNumber?: number; battingStyle?: string; bowlingStyle?: string
  careerLabel?: string; careerMatches?: number | null; careerRuns?: number | null; careerAverage?: number | null; careerStrikeRate?: number | null; careerHundreds?: number | null
}
export interface Lineup { team: TeamLite; players: LineupPlayer[]; bench?: LineupPlayer[] }

/** A decision review (DRS): the checks for its kind, the one being looked at, and the outcome once decided. */
export interface DecisionReview {
  id: string; teamId: string; teamName: string; teamShortName: string; kind: string; batterName: string | null; bowlerName: string | null
  overText: string; inningsNumber: number; steps: string[]; stage: number; isDecided: boolean
  finalCall: string | null; outcome: string | null; reviewLost: boolean
}
export interface ReviewsState { current: DecisionReview | null; teams: { teamId: string; shortName: string; left: number; total: number }[] }
export interface SubstitutePlayer { playerId: string; name: string; shortName: string; photoUrl: string | null; role: string }
export interface Substitution {
  id: string; teamId: string; teamName: string; teamShortName: string; kind: 'Impact' | 'Concussion' | 'Fielder'
  out: SubstitutePlayer | null; in: SubstitutePlayer; overText: string; inningsNumber: number
}
export interface SubstitutionsState { items: Substitution[]; impact: { teamId: string; shortName: string; left: number }[] }
export interface Lineups { home: Lineup; away: Lineup }

export interface MatchState {
  matchId: string; version: number; title: string; format: string; isTest: boolean; status: MatchStatus
  resultText: string | null; resultType: string | null; tournamentName: string; venueName: string; backgroundUrl: string | null
  theme: Theme; homeTeam: TeamLite; awayTeam: TeamLite; tossText: string | null; ballsPerOver: number; oversPerInnings: number
  milestones?: Milestone[]
  lastDismissal?: OutBatter | null
  /** Set for a match of a series: "2nd ODI" and the series score. */
  series?: SeriesInfo | null
  break?: MatchBreak | null
  innings: InningsState | null; previousInnings: InningsSummary[]; scorecard: InningsScorecard[]
  lastBall: LastBall | null; recentBalls?: RecentBall[]; lastPenalty?: LastPenalty | null; timeline: OverTimeline[]; overComparison?: InningsOvers[]; winEstimate?: WinEstimate; testClock: TestClock | null; winProbability: WinProbability
  lineups: Lineups
  reviews?: ReviewsState; substitutions?: SubstitutionsState
  graphics: Record<GraphicKey, GraphicVisibility>; actions: MatchActions
}

// ---------------- requests ----------------
export type ExtrasType = 'None' | 'Wide' | 'NoBall' | 'Bye' | 'LegBye'
export type DismissalType = 'Bowled' | 'Caught' | 'LBW' | 'RunOut' | 'Stumped' | 'HitWicket' | 'HandledBall' | 'ObstructingField'
export interface WicketInput { dismissalType: DismissalType; dismissedPlayerId?: string | null; fielderId?: string | null; newBatterId?: string | null }
export interface ScoreBallInput {
  clientRequestId: string; runsBat: number; extraRuns: number; extrasType: ExtrasType; secondaryExtrasType: ExtrasType
  isBoundary: boolean; wicket?: WicketInput | null
  shortRuns?: number   // runs the umpire took off as short; the strike still changes on the runs actually run
}
