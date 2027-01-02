"""Pydantic v2 input and output schemas for the QSL 2026-2027 analytics pipeline."""

from __future__ import annotations

from datetime import datetime
from enum import Enum
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, model_validator

MatchXgSource = Literal["provider", "model"]
AggregateXgSource = Literal["provider", "model", "mixed"]
PositionGroup = Literal["GK", "DEF", "MID", "FWD"]
CompetitionFormat = Literal["league", "knockout", "group_and_knockout"]


# ---------------------------------------------------------------------------
# Input schemas (data/raw/round_*.json and data/raw/cups/<comp>/stage_*.json)
# ---------------------------------------------------------------------------


class LocalizedText(BaseModel):
    model_config = ConfigDict(extra="forbid")

    ar: str = Field(min_length=1)
    en: str = Field(min_length=1)
    fr: str = Field(min_length=1)


class ClubRef(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str = Field(pattern=r"^[a-z0-9_-]+$")
    name: LocalizedText
    short_name: Optional[LocalizedText] = None
    primary_color: Optional[str] = Field(default=None, pattern=r"^#[0-9A-Fa-f]{6}$")
    secondary_color: Optional[str] = Field(default=None, pattern=r"^#[0-9A-Fa-f]{6}$")
    logo_url: Optional[str] = None


class GoalEvent(BaseModel):
    model_config = ConfigDict(extra="forbid")

    minute: int = Field(ge=1, le=120)
    extra_minute: Optional[int] = Field(default=None, ge=1, le=30)
    half: Optional[Literal[1, 2, 3, 4]] = None
    team_id: str = Field(min_length=1)
    scorer_id: Optional[str] = None
    scorer_name: Optional[str] = None
    scorer_name_ar: Optional[str] = None
    assist_id: Optional[str] = None
    assist_name: Optional[str] = None
    assist_name_ar: Optional[str] = None
    is_own_goal: bool = False
    is_penalty: bool = False


class PlayerCategory(str, Enum):
    FOREIGN = "foreign"
    TALENTED = "talented"
    LOCAL = "local"


class PlayerAppearance(BaseModel):
    model_config = ConfigDict(extra="forbid")

    player_id: str = Field(min_length=1)
    athlete_id: Optional[str] = None
    name: str = Field(min_length=1)
    name_ar: Optional[str] = None
    team_id: str = Field(min_length=1)
    category: PlayerCategory
    birth_year: Optional[int] = Field(default=None, ge=1950, le=2020)
    nationality: Optional[str] = None
    minutes_played: int = Field(ge=0, le=130)
    started: bool = False
    goals: int = Field(default=0, ge=0)
    assists: int = Field(default=0, ge=0)
    rating: Optional[float] = Field(default=None, ge=0.0, le=10.0)
    jersey_number: Optional[int] = Field(default=None, ge=0, le=999)
    position_line: Optional[int] = Field(default=None, ge=0)
    field_line: Optional[int] = Field(default=None, ge=0, le=100)
    field_position: Optional[int] = Field(default=None, ge=0)
    field_side: Optional[int] = Field(default=None, ge=0, le=100)
    formation_position_id: Optional[int] = Field(default=None, ge=1, le=30)
    position_group: Optional[PositionGroup] = None
    touches: Optional[int] = Field(default=None, ge=0)
    passes_final_third: Optional[int] = Field(default=None, ge=0)
    clearances: Optional[int] = Field(default=None, ge=0)
    ball_recoveries: Optional[int] = Field(default=None, ge=0)
    key_passes: Optional[int] = Field(default=None, ge=0)
    tackles: Optional[int] = Field(default=None, ge=0)
    duels_won: Optional[int] = Field(default=None, ge=0)
    shots: Optional[int] = Field(default=None, ge=0)
    passes_completed: Optional[int] = Field(default=None, ge=0)
    pass_accuracy: Optional[float] = Field(default=None, ge=0.0, le=100.0)
    dribbles_won: Optional[int] = Field(default=None, ge=0)
    interceptions: Optional[int] = Field(default=None, ge=0)
    saves: Optional[int] = Field(default=None, ge=0)
    goals_conceded: Optional[int] = Field(default=None, ge=0)


class MatchStatus(str, Enum):
    FINISHED = "finished"
    SCHEDULED = "scheduled"
    POSTPONED = "postponed"


class MatchInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    match_id: str = Field(min_length=1)
    competition_id: str = "qsl"
    competition_format: CompetitionFormat = "league"
    round_number: int = Field(ge=1)
    stage_code: Optional[str] = None
    stage_name: Optional[LocalizedText] = None
    group_name: Optional[str] = None
    kickoff_utc: datetime
    status: MatchStatus = MatchStatus.FINISHED
    stadium: Optional[LocalizedText] = None
    home_team: ClubRef
    away_team: ClubRef
    home_goals: Optional[int] = Field(default=None, ge=0)
    away_goals: Optional[int] = Field(default=None, ge=0)
    went_to_extra_time: bool = False
    penalties_home: Optional[int] = Field(default=None, ge=0)
    penalties_away: Optional[int] = Field(default=None, ge=0)
    qualified_team_id: Optional[str] = None
    xg_home: Optional[float] = Field(default=None, ge=0.0)
    xg_away: Optional[float] = Field(default=None, ge=0.0)
    shots_home: Optional[int] = Field(default=None, ge=0)
    shots_away: Optional[int] = Field(default=None, ge=0)
    shots_on_target_home: Optional[int] = Field(default=None, ge=0)
    shots_on_target_away: Optional[int] = Field(default=None, ge=0)
    possession_home: Optional[float] = Field(default=None, ge=0.0, le=100.0)
    possession_away: Optional[float] = Field(default=None, ge=0.0, le=100.0)
    big_chances_home: Optional[int] = Field(default=None, ge=0)
    big_chances_away: Optional[int] = Field(default=None, ge=0)
    big_chances_missed_home: Optional[int] = Field(default=None, ge=0)
    big_chances_missed_away: Optional[int] = Field(default=None, ge=0)
    shots_inside_box_home: Optional[int] = Field(default=None, ge=0)
    shots_inside_box_away: Optional[int] = Field(default=None, ge=0)
    shots_outside_box_home: Optional[int] = Field(default=None, ge=0)
    shots_outside_box_away: Optional[int] = Field(default=None, ge=0)
    passes_final_third_home: Optional[int] = Field(default=None, ge=0)
    passes_final_third_away: Optional[int] = Field(default=None, ge=0)
    key_passes_home: Optional[int] = Field(default=None, ge=0)
    key_passes_away: Optional[int] = Field(default=None, ge=0)
    total_passes_home: Optional[int] = Field(default=None, ge=0)
    total_passes_away: Optional[int] = Field(default=None, ge=0)
    passes_own_half_home: Optional[int] = Field(default=None, ge=0)
    passes_own_half_away: Optional[int] = Field(default=None, ge=0)
    passes_opp_half_home: Optional[int] = Field(default=None, ge=0)
    passes_opp_half_away: Optional[int] = Field(default=None, ge=0)
    final_third_recoveries_home: Optional[int] = Field(default=None, ge=0)
    final_third_recoveries_away: Optional[int] = Field(default=None, ge=0)
    long_passes_home: Optional[int] = Field(default=None, ge=0)
    long_passes_away: Optional[int] = Field(default=None, ge=0)
    crosses_completed_home: Optional[int] = Field(default=None, ge=0)
    crosses_completed_away: Optional[int] = Field(default=None, ge=0)
    tackles_home: Optional[int] = Field(default=None, ge=0)
    tackles_away: Optional[int] = Field(default=None, ge=0)
    interceptions_home: Optional[int] = Field(default=None, ge=0)
    interceptions_away: Optional[int] = Field(default=None, ge=0)
    fouls_home: Optional[int] = Field(default=None, ge=0)
    fouls_away: Optional[int] = Field(default=None, ge=0)
    corners_home: Optional[int] = Field(default=None, ge=0)
    corners_away: Optional[int] = Field(default=None, ge=0)
    yellow_cards_home: Optional[int] = Field(default=None, ge=0)
    yellow_cards_away: Optional[int] = Field(default=None, ge=0)
    red_cards_home: Optional[int] = Field(default=None, ge=0)
    red_cards_away: Optional[int] = Field(default=None, ge=0)
    errors_leading_to_goal_home: Optional[int] = Field(default=None, ge=0)
    errors_leading_to_goal_away: Optional[int] = Field(default=None, ge=0)
    first_sub_minute_home: Optional[int] = Field(default=None, ge=1, le=130)
    first_sub_minute_away: Optional[int] = Field(default=None, ge=1, le=130)
    formation_home: Optional[str] = None
    formation_away: Optional[str] = None
    goals: list[GoalEvent] = Field(default_factory=list)
    players: list[PlayerAppearance] = Field(default_factory=list)

    @model_validator(mode="after")
    def validate_match_consistency(self) -> MatchInput:
        if self.home_team.id == self.away_team.id:
            raise ValueError(
                f"Match '{self.match_id}': home_team and away_team must differ ('{self.home_team.id}')."
            )

        if self.status == MatchStatus.FINISHED:
            if self.home_goals is None or self.away_goals is None:
                raise ValueError(
                    f"Match '{self.match_id}': finished matches must specify home_goals and away_goals."
                )
        else:
            if self.home_goals is not None or self.away_goals is not None:
                raise ValueError(
                    f"Match '{self.match_id}': non-finished match (status='{self.status.value}') "
                    "must not specify home_goals or away_goals."
                )
            if self.penalties_home is not None or self.penalties_away is not None:
                raise ValueError(
                    f"Match '{self.match_id}': non-finished match must not specify penalties."
                )

        if (self.penalties_home is None) != (self.penalties_away is None):
            raise ValueError(
                f"Match '{self.match_id}': penalties_home and penalties_away must both be set or both be None."
            )

        valid_teams = {self.home_team.id, self.away_team.id}
        if self.qualified_team_id is not None and self.qualified_team_id not in valid_teams:
            raise ValueError(
                f"Match '{self.match_id}': qualified_team_id '{self.qualified_team_id}' "
                f"is not in {sorted(valid_teams)}."
            )

        home_goal_events = 0
        away_goal_events = 0
        for g in self.goals:
            if g.team_id not in valid_teams:
                raise ValueError(
                    f"Match '{self.match_id}': goal event team_id '{g.team_id}' "
                    f"is not in {sorted(valid_teams)}."
                )
            if g.team_id == self.home_team.id:
                home_goal_events += 1
            else:
                away_goal_events += 1

        if self.status == MatchStatus.FINISHED and self.goals:
            if home_goal_events != self.home_goals or away_goal_events != self.away_goals:
                raise ValueError(
                    f"Match '{self.match_id}': goal events count ({home_goal_events}-{away_goal_events}) "
                    f"does not match score ({self.home_goals}-{self.away_goals})."
                )

        seen_players: set[tuple[str, str]] = set()
        for p in self.players:
            if p.team_id not in valid_teams:
                raise ValueError(
                    f"Match '{self.match_id}': player '{p.player_id}' team_id '{p.team_id}' "
                    f"is not in {sorted(valid_teams)}."
                )
            key = (p.team_id, p.player_id)
            if key in seen_players:
                raise ValueError(
                    f"Match '{self.match_id}': duplicate player appearance for "
                    f"team_id='{p.team_id}', player_id='{p.player_id}'."
                )
            seen_players.add(key)

        if (
            self.shots_home is not None
            and self.shots_on_target_home is not None
            and self.shots_on_target_home > self.shots_home
        ):
            raise ValueError(
                f"Match '{self.match_id}': shots_on_target_home ({self.shots_on_target_home}) "
                f"cannot exceed shots_home ({self.shots_home})."
            )
        if (
            self.shots_away is not None
            and self.shots_on_target_away is not None
            and self.shots_on_target_away > self.shots_away
        ):
            raise ValueError(
                f"Match '{self.match_id}': shots_on_target_away ({self.shots_on_target_away}) "
                f"cannot exceed shots_away ({self.shots_away})."
            )
        if (
            self.possession_home is not None
            and self.possession_away is not None
            and abs((self.possession_home + self.possession_away) - 100.0) > 1.5
        ):
            raise ValueError(
                f"Match '{self.match_id}': possession sum "
                f"({self.possession_home} + {self.possession_away}) must be close to 100%."
            )

        return self


class RoundFile(BaseModel):
    model_config = ConfigDict(extra="forbid")

    season: str = "2026-2027"
    league: str = "Qatar Stars League"
    competition_id: str = "qsl"
    competition_format: CompetitionFormat = "league"
    round_number: int = Field(ge=1)
    matches: list[MatchInput] = Field(default_factory=list)

    @model_validator(mode="after")
    def validate_round_matches(self) -> RoundFile:
        seen_match_ids: set[str] = set()
        for match in self.matches:
            if match.round_number != self.round_number:
                raise ValueError(
                    f"Match '{match.match_id}' has round_number={match.round_number}, "
                    f"expected {self.round_number}."
                )
            if match.match_id in seen_match_ids:
                raise ValueError(
                    f"Round {self.round_number}: duplicate match_id '{match.match_id}'."
                )
            seen_match_ids.add(match.match_id)
        return self


# ---------------------------------------------------------------------------
# Output schemas (web/public/data/*.json)
# ---------------------------------------------------------------------------


class ClubStanding(BaseModel):
    rank: int
    expected_rank: Optional[int] = None
    rank_diff: Optional[int] = None
    club_id: str
    name: LocalizedText
    short_name: Optional[LocalizedText] = None
    logo_url: Optional[str] = None
    played: int
    won: int
    drawn: int
    lost: int
    goals_for: int
    goals_against: int
    goal_difference: int
    points: int
    xg_matches_played: int
    xg_coverage_complete: bool
    xg_source: Optional[AggregateXgSource] = None
    xg_for: Optional[float] = None
    xg_against: Optional[float] = None
    xg_diff: Optional[float] = None
    xpts: Optional[float] = None
    points_minus_xpts: Optional[float] = None
    attack_goals_minus_xg: Optional[float] = None
    defense_goals_minus_xg: Optional[float] = None
    form: list[Literal["W", "D", "L"]] = Field(default_factory=list)


class UpcomingFixturePill(BaseModel):
    round_number: int = Field(ge=1)
    match_id: str
    opponent_id: str
    opponent_name: LocalizedText
    opponent_short_name: Optional[LocalizedText] = None
    is_home: bool
    difficulty_tier: Literal[1, 2, 3, 4, 5] = 3
    win_prob_pct: Optional[float] = Field(default=None, ge=0.0, le=100.0)


class ClubForecastRow(BaseModel):
    club_id: str
    current_rank: int
    current_points: int
    remaining_matches: int = Field(default=0, ge=0)
    projected_points_mean: float
    projected_points_p10: int
    projected_points_median: int
    projected_points_p90: int
    title_prob_pct: float = Field(ge=0.0, le=100.0)
    top3_prob_pct: float = Field(ge=0.0, le=100.0)
    bottom2_prob_pct: float = Field(ge=0.0, le=100.0)
    fdr_next_5: Optional[float] = Field(default=None, ge=1.0, le=5.0)
    upcoming: list[UpcomingFixturePill] = Field(default_factory=list)


class SeasonForecast(BaseModel):
    simulations: int = 10000
    remaining_matches: int = Field(default=0, ge=0)
    next_round_number: Optional[int] = None
    clubs: list[ClubForecastRow] = Field(default_factory=list)


class CalibrationBin(BaseModel):
    label: Literal["underdog_lt30", "balanced_30_55", "favorite_gt55"]
    predictions_count: int = Field(default=0, ge=0)
    mean_predicted_pct: Optional[float] = None
    actual_hit_rate_pct: Optional[float] = None


class ModelValidationMetrics(BaseModel):
    matches_evaluated: int = Field(default=0, ge=0)
    total_actual_goals: int = Field(default=0, ge=0)
    total_expected_goals: float = 0.0
    goals_minus_xg_total: float = 0.0
    xg_per_goal_ratio: Optional[float] = None
    brier_score_1x2: Optional[float] = None
    brier_baseline_climatology: Optional[float] = None
    brier_skill_score_pct: Optional[float] = None
    log_loss_1x2: Optional[float] = None
    calibration_bins: list[CalibrationBin] = Field(default_factory=list)


class StandingsOutput(BaseModel):
    season: str
    league: str
    generated_at: datetime
    rounds_processed: int
    rounds_completed: int = 0
    clubs_count: int
    matches_finished: int
    matches_scheduled: int = 0
    matches_with_xg: int
    xg_source: Optional[AggregateXgSource] = None
    standings: list[ClubStanding] = Field(default_factory=list)
    forecast: Optional[SeasonForecast] = None
    model_validation: Optional[ModelValidationMetrics] = None


class QfaQuotaRule(BaseModel):
    season: str
    max_foreign: int = 5
    max_talented: int = 2
    label: str = "5 foreign + 2 talented"


class ClubSummary(BaseModel):
    rank: int
    expected_rank: Optional[int] = None
    played: int
    points: int
    xpts: Optional[float] = None
    goals_for: int
    goals_against: int
    xg_for: Optional[float] = None
    xg_against: Optional[float] = None
    xg_source: Optional[AggregateXgSource] = None
    attack_goals_minus_xg: Optional[float] = None
    defense_goals_minus_xg: Optional[float] = None


class GoalIntervalBucket(BaseModel):
    interval: Literal["0-15", "16-30", "31-45+", "46-60", "61-75", "76-90+"]
    goals_for: int
    goals_against: int
    net: int


class QuotaGroupStats(BaseModel):
    unique_players: int
    appearances: int
    minutes_played: int
    minutes_share_pct: Optional[float] = None
    goals: int
    assists: int
    goal_involvements: int
    goal_involvements_share_pct: Optional[float] = None


class QuotaGroupVsLocal(BaseModel):
    foreign_plus_talented: QuotaGroupStats
    local: QuotaGroupStats


class QuotaUsageStats(BaseModel):
    max_foreign_in_match: Optional[int] = None
    max_talented_in_match: Optional[int] = None
    max_foreign_starters_in_match: Optional[int] = None
    max_talented_starters_in_match: Optional[int] = None
    foreign_cap: int = 5
    talented_cap: int = 2


class QfaQuotaBreakdown(BaseModel):
    matches_with_lineups: int
    total_minutes: int
    total_goal_involvements: int
    by_category: dict[Literal["foreign", "talented", "local"], QuotaGroupStats]
    quota_group_vs_local: QuotaGroupVsLocal
    quota_usage: QuotaUsageStats


class ClubBenchImpact(BaseModel):
    bench_appearances: int = 0
    bench_goals: int = 0
    bench_assists: int = 0
    bench_goal_involvements: int = 0


class ClubGameState(BaseModel):
    matches_scored_first: int = 0
    points_after_scoring_first: int = 0
    matches_conceded_first: int = 0
    points_after_conceding_first: int = 0


class ClubMatchTrendPoint(BaseModel):
    round_number: int = Field(ge=1)
    match_id: str
    opponent_id: str
    opponent_short_name: Optional[LocalizedText] = None
    is_home: bool
    goals_for: int = Field(ge=0)
    goals_against: int = Field(ge=0)
    xg_for: Optional[float] = None
    xg_against: Optional[float] = None
    points: int = Field(ge=0, le=3)


class ClubSplitRecord(BaseModel):
    played: int = 0
    won: int = 0
    drawn: int = 0
    lost: int = 0
    points: int = 0
    ppg: Optional[float] = None
    goals_for: int = 0
    goals_against: int = 0
    xg_for: Optional[float] = None
    xg_against: Optional[float] = None
    clean_sheets: int = 0


class ClubHomeAwaySplit(BaseModel):
    home: ClubSplitRecord = Field(default_factory=ClubSplitRecord)
    away: ClubSplitRecord = Field(default_factory=ClubSplitRecord)


class ClubTacticalSummary(BaseModel):
    clean_sheets: int = 0
    big_chances_per_match: Optional[float] = None
    big_chances_missed_per_match: Optional[float] = None
    passes_final_third_per_match: Optional[float] = None
    avg_possession: Optional[float] = None
    field_tilt_pct: Optional[float] = None
    ppda_proxy: Optional[float] = None
    high_turnovers_per_match: Optional[float] = None
    long_pass_share_pct: Optional[float] = None
    crosses_per_match: Optional[float] = None
    avg_first_sub_minute: Optional[float] = None
    yellow_cards: int = 0
    red_cards: int = 0
    errors_leading_to_goal: int = 0


class LeagueTacticalAverages(BaseModel):
    xg_for_per_match: Optional[float] = None
    xg_against_per_match: Optional[float] = None
    avg_possession: Optional[float] = None
    passes_final_third_per_match: Optional[float] = None
    big_chances_per_match: Optional[float] = None
    field_tilt_pct: Optional[float] = None
    ppda_proxy: Optional[float] = None
    high_turnovers_per_match: Optional[float] = None


class ClubYouthRoundPoint(BaseModel):
    round_number: int = Field(ge=1)
    u23_minutes_share_pct: Optional[float] = None
    local_minutes_share_pct: Optional[float] = None


class ClubYouthDevelopment(BaseModel):
    u23_unique_players: int = 0
    u23_local_players: int = 0
    u23_minutes: int = 0
    u23_local_minutes: int = 0
    u23_minutes_share_pct: Optional[float] = None
    u23_local_minutes_share_pct: Optional[float] = None
    u23_goals: int = 0
    u23_assists: int = 0
    u23_goal_involvements: int = 0
    avg_squad_age: Optional[float] = None
    round_trend: list[ClubYouthRoundPoint] = Field(default_factory=list)


class LeagueYouthSummary(BaseModel):
    u23_cutoff_birth_year: int = 2003
    players_with_birth_year: int = 0
    total_u23_players: int = 0
    total_u23_local_players: int = 0
    u23_minutes_share_pct: Optional[float] = None
    u23_local_minutes_share_pct: Optional[float] = None
    u23_goal_involvements: int = 0


class ClubFormationUsage(BaseModel):
    formation: str
    matches: int = Field(ge=1)
    share_pct: float = Field(ge=0.0, le=100.0)
    points_per_match: Optional[float] = None


class ClubBestXIPlayer(BaseModel):
    player_id: str
    name: str
    name_ar: Optional[str] = None
    photo_url: Optional[str] = None
    category: PlayerCategory
    position_group: Optional[PositionGroup] = None
    jersey_number: Optional[int] = None
    formation_line: int = Field(ge=1, le=6)
    field_side: float = Field(ge=0.0, le=100.0)
    starts: int = Field(ge=1)
    minutes_played: int = Field(ge=1)
    goals: int = 0
    assists: int = 0
    avg_rating: Optional[float] = None


class ClubBestXI(BaseModel):
    formation: Optional[str] = None
    formation_matches: int = 0
    matches_with_starters: int = 0
    starters: list[ClubBestXIPlayer] = Field(default_factory=list)


class GoalPartnership(BaseModel):
    club_id: str
    assister_id: str
    assister_name: str
    assister_name_ar: Optional[str] = None
    scorer_id: str
    scorer_name: str
    scorer_name_ar: Optional[str] = None
    goals: int = Field(ge=1)


class ClubProfile(BaseModel):
    club_id: str
    name: LocalizedText
    short_name: Optional[LocalizedText] = None
    logo_url: Optional[str] = None
    own_goals_for: int = 0
    xg_for_per_match: Optional[float] = None
    xg_against_per_match: Optional[float] = None
    avg_possession: Optional[float] = None
    passes_final_third_per_match: Optional[float] = None
    big_chances_per_match: Optional[float] = None
    field_tilt_pct: Optional[float] = None
    ppda_proxy: Optional[float] = None
    high_turnovers_per_match: Optional[float] = None
    summary: ClubSummary
    goal_events_matches_available: int
    goal_intervals: list[GoalIntervalBucket]
    qfa_quota: QfaQuotaBreakdown
    bench_impact: ClubBenchImpact = Field(default_factory=ClubBenchImpact)
    game_state: ClubGameState = Field(default_factory=ClubGameState)
    match_trend: list[ClubMatchTrendPoint] = Field(default_factory=list)
    home_away_split: ClubHomeAwaySplit = Field(default_factory=ClubHomeAwaySplit)
    tactical_summary: ClubTacticalSummary = Field(default_factory=ClubTacticalSummary)
    youth_development: Optional[ClubYouthDevelopment] = None
    formations_used: list[ClubFormationUsage] = Field(default_factory=list)
    best_xi: Optional[ClubBestXI] = None
    goal_partnerships: list[GoalPartnership] = Field(default_factory=list)


class ClubsOutput(BaseModel):
    season: str
    league: str
    generated_at: datetime
    qfa_quota_rule: QfaQuotaRule
    clubs_count: int
    xg_source: Optional[AggregateXgSource] = None
    league_averages: Optional[LeagueTacticalAverages] = None
    youth_summary: Optional[LeagueYouthSummary] = None
    top_partnerships: list[GoalPartnership] = Field(default_factory=list)
    clubs: list[ClubProfile] = Field(default_factory=list)


class MatchScore(BaseModel):
    home: Optional[int] = None
    away: Optional[int] = None
    winner: Optional[Literal["home", "away", "draw"]] = None
    went_to_extra_time: bool = False
    penalties_home: Optional[int] = None
    penalties_away: Optional[int] = None
    qualified_team_id: Optional[str] = None


class MatchXgStats(BaseModel):
    available: bool
    xg_source: Optional[MatchXgSource] = None
    home: Optional[float] = None
    away: Optional[float] = None
    diff_home: Optional[float] = None
    goals_minus_xg_home: Optional[float] = None
    goals_minus_xg_away: Optional[float] = None


class MatchExpectedOutcome(BaseModel):
    win_prob_home: float
    draw_prob: float
    win_prob_away: float
    xpts_home: float
    xpts_away: float


class EnrichedGoalEvent(BaseModel):
    minute: int
    extra_minute: Optional[int] = None
    display_minute: str
    interval: Literal["0-15", "16-30", "31-45+", "46-60", "61-75", "76-90+"]
    half: Optional[Literal[1, 2, 3, 4]] = None
    team_id: str
    scorer_id: Optional[str] = None
    scorer_name: Optional[str] = None
    scorer_name_ar: Optional[str] = None
    assist_id: Optional[str] = None
    assist_name: Optional[str] = None
    assist_name_ar: Optional[str] = None
    is_own_goal: bool = False
    is_penalty: bool = False


class MatchTeamQuotaSummary(BaseModel):
    foreign_players: int
    foreign_minutes: int
    talented_players: int
    talented_minutes: int
    local_players: int
    local_minutes: int


class MatchQuotaBlock(BaseModel):
    available: bool
    home: Optional[MatchTeamQuotaSummary] = None
    away: Optional[MatchTeamQuotaSummary] = None


class MatchTeamStats(BaseModel):
    shots_home: Optional[int] = None
    shots_away: Optional[int] = None
    shots_on_target_home: Optional[int] = None
    shots_on_target_away: Optional[int] = None
    possession_home: Optional[float] = None
    possession_away: Optional[float] = None
    big_chances_home: Optional[int] = None
    big_chances_away: Optional[int] = None
    big_chances_missed_home: Optional[int] = None
    big_chances_missed_away: Optional[int] = None
    shots_inside_box_home: Optional[int] = None
    shots_inside_box_away: Optional[int] = None
    shots_outside_box_home: Optional[int] = None
    shots_outside_box_away: Optional[int] = None
    passes_final_third_home: Optional[int] = None
    passes_final_third_away: Optional[int] = None
    key_passes_home: Optional[int] = None
    key_passes_away: Optional[int] = None
    passes_opp_half_home: Optional[int] = None
    passes_opp_half_away: Optional[int] = None
    final_third_recoveries_home: Optional[int] = None
    final_third_recoveries_away: Optional[int] = None
    field_tilt_home_pct: Optional[float] = None
    field_tilt_away_pct: Optional[float] = None
    corners_home: Optional[int] = None
    corners_away: Optional[int] = None
    fouls_home: Optional[int] = None
    fouls_away: Optional[int] = None
    yellow_cards_home: Optional[int] = None
    yellow_cards_away: Optional[int] = None
    red_cards_home: Optional[int] = None
    red_cards_away: Optional[int] = None
    first_sub_minute_home: Optional[int] = None
    first_sub_minute_away: Optional[int] = None


class MatchLineupPlayer(BaseModel):
    player_id: str
    name: str
    name_ar: Optional[str] = None
    category: PlayerCategory
    jersey_number: Optional[int] = None
    position_line: Optional[int] = None
    field_side: Optional[int] = None
    rating: Optional[float] = None
    goals: int = 0
    assists: int = 0
    minutes_played: int


class MatchTeamLineup(BaseModel):
    formation: Optional[str] = None
    starters: list[MatchLineupPlayer] = Field(default_factory=list)


class MatchLineups(BaseModel):
    available: bool
    home: Optional[MatchTeamLineup] = None
    away: Optional[MatchTeamLineup] = None
    best_rating_player_ids: list[str] = Field(default_factory=list)


class MatchPreMatchPrediction(BaseModel):
    projected_xg_home: float = Field(ge=0.0)
    projected_xg_away: float = Field(ge=0.0)
    win_prob_home: float = Field(ge=0.0, le=1.0)
    draw_prob: float = Field(ge=0.0, le=1.0)
    win_prob_away: float = Field(ge=0.0, le=1.0)


class MatchCard(BaseModel):
    match_id: str
    competition_id: str = "qsl"
    competition_name: Optional[LocalizedText] = None
    competition_format: CompetitionFormat = "league"
    round_number: int
    stage_code: Optional[str] = None
    stage_name: Optional[LocalizedText] = None
    group_name: Optional[str] = None
    kickoff_utc: datetime
    status: MatchStatus
    stadium: Optional[LocalizedText] = None
    home_team: ClubRef
    away_team: ClubRef
    score: MatchScore
    xg: MatchXgStats
    expected_outcome: Optional[MatchExpectedOutcome] = None
    pre_match_prediction: Optional[MatchPreMatchPrediction] = None
    formation_home: Optional[str] = None
    formation_away: Optional[str] = None
    stats: MatchTeamStats = Field(default_factory=MatchTeamStats)
    goals: list[EnrichedGoalEvent] = Field(default_factory=list)
    qfa_quota_match: MatchQuotaBlock
    lineups: Optional[MatchLineups] = None


class MatchesOutput(BaseModel):
    season: str
    league: str
    generated_at: datetime
    matches_count: int
    xg_source: Optional[AggregateXgSource] = None
    matches: list[MatchCard] = Field(default_factory=list)


class PlayerPercentiles(BaseModel):
    goals_per_90: Optional[int] = Field(default=None, ge=0, le=99)
    assists_per_90: Optional[int] = Field(default=None, ge=0, le=99)
    key_passes_per_90: Optional[int] = Field(default=None, ge=0, le=99)
    shots_per_90: Optional[int] = Field(default=None, ge=0, le=99)
    tackles_per_90: Optional[int] = Field(default=None, ge=0, le=99)
    avg_rating: Optional[int] = Field(default=None, ge=0, le=99)
    duels_won_per_90: Optional[int] = Field(default=None, ge=0, le=99)


class GkPercentiles(BaseModel):
    saves_per_90: Optional[int] = Field(default=None, ge=0, le=99)
    save_pct: Optional[int] = Field(default=None, ge=0, le=99)
    goals_conceded_per_90: Optional[int] = Field(default=None, ge=0, le=99)
    clean_sheet_pct: Optional[int] = Field(default=None, ge=0, le=99)
    avg_pass_accuracy: Optional[int] = Field(default=None, ge=0, le=99)
    passes_completed_per_90: Optional[int] = Field(default=None, ge=0, le=99)
    avg_rating: Optional[int] = Field(default=None, ge=0, le=99)


class SimilarPlayerMatch(BaseModel):
    player_id: str
    name: str
    name_ar: Optional[str] = None
    photo_url: Optional[str] = None
    club_id: str
    category: PlayerCategory
    age: Optional[int] = Field(default=None, ge=14, le=55)
    similarity_pct: float = Field(ge=0.0, le=100.0)
    level_similarity_pct: Optional[float] = Field(default=None, ge=0.0, le=100.0)


PlayerTacticalRole = Literal[
    "clinical_finisher",
    "creative_forward",
    "pressing_forward",
    "all_round_forward",
    "chance_creator",
    "ball_winner",
    "goal_threat_mid",
    "two_way_midfielder",
    "attacking_fullback",
    "stopper_duelist",
    "ball_playing_defender",
    "shot_stopper_gk",
    "sweeper_keeper",
    "command_goalkeeper",
]


class PlayerMatchLogEntry(BaseModel):
    round_number: int = Field(ge=1)
    match_id: str
    kickoff_utc: datetime
    opponent_id: str
    opponent_short_name: Optional[LocalizedText] = None
    is_home: bool
    team_goals: Optional[int] = None
    opponent_goals: Optional[int] = None
    result: Optional[Literal["W", "D", "L"]] = None
    started: bool
    minutes_played: int = Field(ge=1, le=130)
    goals: int = 0
    assists: int = 0
    key_passes: Optional[int] = None
    shots: Optional[int] = None
    tackles: Optional[int] = None
    rating: Optional[float] = Field(default=None, ge=0.0, le=10.0)


class PlayerRatingHistoryPoint(BaseModel):
    round_number: int = Field(ge=1)
    match_id: str
    opponent_id: str
    rating: float = Field(ge=0.0, le=10.0)
    minutes_played: int = Field(ge=1, le=130)


class PlayerCorridorShares(BaseModel):
    left_pct: float = Field(ge=0.0, le=100.0)
    center_pct: float = Field(ge=0.0, le=100.0)
    right_pct: float = Field(ge=0.0, le=100.0)


class PlayerThirdShares(BaseModel):
    defensive_pct: float = Field(ge=0.0, le=100.0)
    middle_pct: float = Field(ge=0.0, le=100.0)
    attacking_pct: float = Field(ge=0.0, le=100.0)


class PlayerHeatmap(BaseModel):
    available: bool
    source: Optional[Literal["lineup_coords", "role_profile"]] = None
    appearances_tracked: int = Field(default=0, ge=0)
    minutes_tracked: int = Field(default=0, ge=0)
    grid_rows: int = 3
    grid_cols: int = 5
    zones: list[float] = Field(default_factory=list)
    primary_zone_row: Optional[int] = Field(default=None, ge=0, le=2)
    primary_zone_col: Optional[int] = Field(default=None, ge=0, le=4)
    avg_depth_pct: Optional[float] = Field(default=None, ge=0.0, le=100.0)
    avg_width_pct: Optional[float] = Field(default=None, ge=0.0, le=100.0)
    corridor_shares: Optional[PlayerCorridorShares] = None
    third_shares: Optional[PlayerThirdShares] = None


class PlayerSeasonStats(BaseModel):
    player_id: str
    alias_ids: list[str] = Field(default_factory=list)
    name: str
    name_ar: Optional[str] = None
    photo_url: Optional[str] = None
    club_id: str
    club_name: LocalizedText
    category: PlayerCategory
    birth_year: Optional[int] = Field(default=None, ge=1950, le=2020)
    age: Optional[int] = Field(default=None, ge=14, le=55)
    nationality: Optional[str] = None
    position_group: Optional[PositionGroup] = None
    matches_played: int
    starts: int
    sub_appearances: int
    minutes_played: int
    goals: int
    non_penalty_goals: int = 0
    assists: int
    goal_involvements: int
    goals_per_90: Optional[float] = None
    npg_per_90: Optional[float] = None
    assists_per_90: Optional[float] = None
    gi_per_90: Optional[float] = None
    shot_conversion_pct: Optional[float] = Field(default=None, ge=0.0)
    sub_goals: int
    sub_assists: int
    sub_goal_involvements: int
    avg_rating: Optional[float] = None
    avg_pass_accuracy: Optional[float] = Field(default=None, ge=0.0, le=100.0)
    key_passes_per_90: Optional[float] = None
    tackles_per_90: Optional[float] = None
    shots_per_90: Optional[float] = None
    passes_completed_per_90: Optional[float] = None
    dribbles_won_per_90: Optional[float] = None
    interceptions_per_90: Optional[float] = None
    duels_won_per_90: Optional[float] = None
    saves: Optional[int] = Field(default=None, ge=0)
    goals_conceded: Optional[int] = Field(default=None, ge=0)
    clean_sheets: int = Field(default=0, ge=0)
    saves_per_90: Optional[float] = None
    goals_conceded_per_90: Optional[float] = None
    save_pct: Optional[float] = Field(default=None, ge=0.0, le=100.0)
    clean_sheet_pct: Optional[float] = Field(default=None, ge=0.0, le=100.0)
    rating_history: list[PlayerRatingHistoryPoint] = Field(default_factory=list)
    match_log: list[PlayerMatchLogEntry] = Field(default_factory=list)
    tactical_role: Optional[PlayerTacticalRole] = None
    heatmap: Optional[PlayerHeatmap] = None
    percentiles: Optional[PlayerPercentiles] = None
    gk_percentiles: Optional[GkPercentiles] = None
    similar_all: list[SimilarPlayerMatch] = Field(default_factory=list)
    similar_local_u21: list[SimilarPlayerMatch] = Field(default_factory=list)


class PlayersOutput(BaseModel):
    season: str
    league: str
    generated_at: datetime
    players_count: int
    similarity_metrics_count: int = Field(default=0, ge=0)
    players: list[PlayerSeasonStats] = Field(default_factory=list)


# ---------------------------------------------------------------------------
# Cup output schemas (web/public/data/competitions.json & cups/<id>.json)
# ---------------------------------------------------------------------------

CupStatus = Literal["upcoming", "in_progress", "completed"]


class CompetitionIndexEntry(BaseModel):
    id: str
    name: LocalizedText
    short_name: LocalizedText
    format: CompetitionFormat
    season: str = "2026-2027"
    status: CupStatus = "upcoming"
    matches_total: int = Field(default=0, ge=0)
    matches_finished: int = Field(default=0, ge=0)
    matches_scheduled: int = Field(default=0, ge=0)
    clubs_count: int = Field(default=0, ge=0)
    current_stage_code: Optional[str] = None
    current_stage_name: Optional[LocalizedText] = None
    next_kickoff_utc: Optional[datetime] = None
    winner: Optional[ClubRef] = None
    runner_up: Optional[ClubRef] = None
    data_path: str


class CompetitionsIndexOutput(BaseModel):
    season: str = "2026-2027"
    generated_at: datetime
    competitions: list[CompetitionIndexEntry] = Field(default_factory=list)


class CupStageBlock(BaseModel):
    stage_code: str
    stage_name: LocalizedText
    stage_order: int
    matches: list[MatchCard] = Field(default_factory=list)


class CupGroupRow(BaseModel):
    rank: int
    club: ClubRef
    played: int
    won: int
    drawn: int
    lost: int
    goals_for: int
    goals_against: int
    goal_difference: int
    points: int


class CupGroupTable(BaseModel):
    group_name: str
    rows: list[CupGroupRow] = Field(default_factory=list)


class CupPlayerStatRow(BaseModel):
    player_id: str
    name: str
    name_ar: Optional[str] = None
    photo_url: Optional[str] = None
    club_id: str
    club_name: LocalizedText
    club_short_name: Optional[LocalizedText] = None
    matches_played: int = Field(default=0, ge=0)
    minutes_played: int = Field(default=0, ge=0)
    goals: int = Field(default=0, ge=0)
    assists: int = Field(default=0, ge=0)
    avg_rating: Optional[float] = None


class CupLeaderboards(BaseModel):
    top_scorers: list[CupPlayerStatRow] = Field(default_factory=list)
    top_assisters: list[CupPlayerStatRow] = Field(default_factory=list)
    top_rated: list[CupPlayerStatRow] = Field(default_factory=list)


class CupOutput(BaseModel):
    competition_id: str
    name: LocalizedText
    short_name: LocalizedText
    format: CompetitionFormat
    season: str = "2026-2027"
    generated_at: datetime
    status: CupStatus = "upcoming"
    matches_total: int = Field(default=0, ge=0)
    matches_finished: int = Field(default=0, ge=0)
    matches_scheduled: int = Field(default=0, ge=0)
    matches_with_xg: int = Field(default=0, ge=0)
    xg_source: Optional[AggregateXgSource] = None
    clubs_count: int = Field(default=0, ge=0)
    winner: Optional[ClubRef] = None
    runner_up: Optional[ClubRef] = None
    stages: list[CupStageBlock] = Field(default_factory=list)
    groups: list[CupGroupTable] = Field(default_factory=list)
    matches: list[MatchCard] = Field(default_factory=list)
    leaderboards: CupLeaderboards = Field(default_factory=CupLeaderboards)

