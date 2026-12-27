"""Pure analytical calculations for QSL 2026-2027 (Poisson xPTS, standings, intervals, QFA quota)."""

from __future__ import annotations

import math
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Literal, Optional, Sequence

from pipeline.schemas import (
    AggregateXgSource,
    ClubBenchImpact,
    ClubGameState,
    ClubHomeAwaySplit,
    ClubMatchTrendPoint,
    ClubProfile,
    ClubRef,
    ClubSplitRecord,
    ClubStanding,
    ClubsOutput,
    ClubSummary,
    ClubTacticalSummary,
    ClubYouthDevelopment,
    ClubYouthRoundPoint,
    EnrichedGoalEvent,
    GkPercentiles,
    GoalIntervalBucket,
    LeagueTacticalAverages,
    LeagueYouthSummary,
    LocalizedText,
    MatchCard,
    MatchesOutput,
    MatchExpectedOutcome,
    MatchInput,
    MatchLineupPlayer,
    MatchLineups,
    MatchQuotaBlock,
    MatchScore,
    MatchStatus,
    MatchTeamLineup,
    MatchTeamQuotaSummary,
    MatchTeamStats,
    MatchXgSource,
    MatchXgStats,
    PlayerAppearance,
    PlayerCategory,
    PlayerCorridorShares,
    PlayerHeatmap,
    PlayerPercentiles,
    PlayerRatingHistoryPoint,
    PlayerSeasonStats,
    PlayerThirdShares,
    PlayersOutput,
    PositionGroup,
    QfaQuotaBreakdown,
    QfaQuotaRule,
    QuotaGroupStats,
    QuotaGroupVsLocal,
    QuotaUsageStats,
    RoundFile,
    SimilarPlayerMatch,
    StandingsOutput,
)

IntervalLabel = Literal["0-15", "16-30", "31-45+", "46-60", "61-75", "76-90+"]
TIME_INTERVALS: tuple[IntervalLabel, ...] = (
    "0-15",
    "16-30",
    "31-45+",
    "46-60",
    "61-75",
    "76-90+",
)

QFA_MAX_FOREIGN = 5
QFA_MAX_TALENTED = 2
U23_MIN_BIRTH_YEAR = 2003

SCOUTING_MIN_MINUTES = 180
GK_PERCENTILE_AXES: tuple[tuple[str, bool], ...] = (
    ("saves_per_90", False),
    ("save_pct", False),
    ("goals_conceded_per_90", True),  # inverted: fewer conceded/90 -> higher percentile
    ("clean_sheet_pct", False),
    ("avg_pass_accuracy", False),
    ("passes_completed_per_90", False),
    ("avg_rating", False),
)
PERCENTILE_AXES: tuple[str, ...] = (
    "goals_per_90",
    "assists_per_90",
    "key_passes_per_90",
    "shots_per_90",
    "tackles_per_90",
    "avg_rating",
    "duels_won_per_90",
)
SIMILARITY_AXES: tuple[str, ...] = (
    "goals_per_90",
    "assists_per_90",
    "key_passes_per_90",
    "shots_per_90",
    "tackles_per_90",
    "avg_rating",
    "duels_won_per_90",
    "passes_completed_per_90",
    "dribbles_won_per_90",
    "interceptions_per_90",
)
OUTFIELD_POSITIONS: tuple[PositionGroup, ...] = ("DEF", "MID", "FWD")
_POSITION_TIE_ORDER: dict[PositionGroup, int] = {"GK": 0, "DEF": 1, "MID": 2, "FWD": 3}

# Calibrated shot-based xG fallback weights (used only when provider xG is absent)
XG_WEIGHT_PENALTY = 0.76
XG_WEIGHT_BIG_CHANCE = 0.36
XG_WEIGHT_INSIDE_BOX_OTHER = 0.09
XG_WEIGHT_OUTSIDE_BOX = 0.03
XG_WEIGHT_INSIDE_BOX_FALLBACK = 0.13


def estimate_team_xg(
    *,
    shots_inside_box: Optional[int],
    shots_outside_box: Optional[int],
    big_chances: Optional[int],
    penalties: int = 0,
) -> Optional[float]:
    """Estimate team xG from real shot-quality counts when provider xG is unavailable."""
    if shots_inside_box is None or shots_outside_box is None:
        return None
    if big_chances is not None:
        non_pen_big = max(0, big_chances - penalties)
        other_inside = max(0, shots_inside_box - big_chances)
        return round(
            penalties * XG_WEIGHT_PENALTY
            + non_pen_big * XG_WEIGHT_BIG_CHANCE
            + other_inside * XG_WEIGHT_INSIDE_BOX_OTHER
            + shots_outside_box * XG_WEIGHT_OUTSIDE_BOX,
            2,
        )
    return round(
        shots_inside_box * XG_WEIGHT_INSIDE_BOX_FALLBACK
        + shots_outside_box * XG_WEIGHT_OUTSIDE_BOX,
        2,
    )


def resolve_match_xg(
    match: MatchInput,
) -> tuple[Optional[float], Optional[float], Optional[MatchXgSource]]:
    """Return ``(xg_home, xg_away, xg_source)`` preferring provider xG over the calibrated model."""
    if match.xg_home is not None and match.xg_away is not None:
        return match.xg_home, match.xg_away, "provider"
    if match.status != MatchStatus.FINISHED:
        return None, None, None

    penalties_home = sum(
        1 for g in match.goals if g.is_penalty and g.team_id == match.home_team.id
    )
    penalties_away = sum(
        1 for g in match.goals if g.is_penalty and g.team_id == match.away_team.id
    )
    est_home = estimate_team_xg(
        shots_inside_box=match.shots_inside_box_home,
        shots_outside_box=match.shots_outside_box_home,
        big_chances=match.big_chances_home,
        penalties=penalties_home,
    )
    est_away = estimate_team_xg(
        shots_inside_box=match.shots_inside_box_away,
        shots_outside_box=match.shots_outside_box_away,
        big_chances=match.big_chances_away,
        penalties=penalties_away,
    )
    if est_home is not None and est_away is not None:
        return est_home, est_away, "model"
    return None, None, None


def _aggregate_xg_source(sources: set[MatchXgSource]) -> Optional[AggregateXgSource]:
    if not sources:
        return None
    if len(sources) == 1:
        return next(iter(sources))
    return "mixed"


@dataclass(frozen=True)
class PoissonMatchResult:
    win_prob_home: float
    draw_prob: float
    win_prob_away: float
    xpts_home: float
    xpts_away: float


def get_time_interval(
    minute: int,
    extra_minute: Optional[int] = None,
    half: Optional[int] = None,
) -> IntervalLabel:
    """Map a goal minute (with optional stoppage time and half) into a 15-minute bucket."""
    if half == 1:
        if minute <= 15:
            return "0-15"
        if minute <= 30:
            return "16-30"
        return "31-45+"

    if half == 2:
        if minute <= 60:
            return "46-60"
        if minute <= 75:
            return "61-75"
        return "76-90+"

    if minute <= 15:
        return "0-15"
    if minute <= 30:
        return "16-30"
    if minute <= 45:
        return "31-45+"
    if minute <= 60:
        return "46-60"
    if minute <= 75:
        return "61-75"
    return "76-90+"


def format_display_minute(minute: int, extra_minute: Optional[int] = None) -> str:
    """Format a goal minute for display (e.g., 45+2' or 67')."""
    if extra_minute is not None:
        return f"{minute}+{extra_minute}'"
    return f"{minute}'"


def _poisson_pmf_array(lam: float, max_k: int) -> list[float]:
    if lam == 0.0:
        return [1.0] + [0.0] * max_k
    pmf = [0.0] * (max_k + 1)
    pmf[0] = math.exp(-lam)
    for k in range(1, max_k + 1):
        pmf[k] = pmf[k - 1] * lam / k
    return pmf


def compute_poisson_match_probabilities(
    xg_home: Optional[float],
    xg_away: Optional[float],
) -> Optional[PoissonMatchResult]:
    """Compute exact independent-Poisson W/D/L probabilities and xPTS from raw match xG.

    Returns None when either xG value is missing (never invents 0.0).
    """
    if xg_home is None or xg_away is None:
        return None
    if xg_home < 0.0 or xg_away < 0.0:
        raise ValueError("xG values must be non-negative.")

    peak = max(xg_home, xg_away)
    max_k = max(15, int(math.ceil(peak + 6.0 * math.sqrt(max(peak, 1.0)))) + 2)

    ph = _poisson_pmf_array(xg_home, max_k)
    pa = _poisson_pmf_array(xg_away, max_k)

    p_home = 0.0
    p_draw = 0.0
    p_away = 0.0
    for i, pi in enumerate(ph):
        for j, pj in enumerate(pa):
            prob = pi * pj
            if i > j:
                p_home += prob
            elif i == j:
                p_draw += prob
            else:
                p_away += prob

    total = p_home + p_draw + p_away
    if total > 0.0:
        p_home /= total
        p_draw /= total
        p_away /= total

    return PoissonMatchResult(
        win_prob_home=p_home,
        draw_prob=p_draw,
        win_prob_away=p_away,
        xpts_home=3.0 * p_home + p_draw,
        xpts_away=3.0 * p_away + p_draw,
    )


def _round2(value: Optional[float]) -> Optional[float]:
    if value is None:
        return None
    return round(value, 2)


def _ordered_matches(rounds: list[RoundFile]) -> list[MatchInput]:
    all_matches = [match for round_file in rounds for match in round_file.matches]
    return sorted(all_matches, key=lambda m: (m.round_number, m.kickoff_utc, m.match_id))


def _resolve_metadata(
    rounds: list[RoundFile],
    generated_at: Optional[datetime],
) -> tuple[str, str, datetime]:
    season = rounds[0].season if rounds else "2026-2027"
    league = rounds[0].league if rounds else "Qatar Stars League"
    timestamp = generated_at if generated_at is not None else datetime.now(timezone.utc)
    return season, league, timestamp


def _season_reference_year(season: str) -> int:
    for token in season.replace("/", "-").split("-"):
        token = token.strip()
        if len(token) == 4 and token.isdigit():
            return int(token)
    return 2026


@dataclass
class _StandingAcc:
    club: ClubRef
    played: int = 0
    won: int = 0
    drawn: int = 0
    lost: int = 0
    goals_for: int = 0
    goals_against: int = 0
    points: int = 0
    xg_matches_played: int = 0
    xg_for: float = 0.0
    xg_against: float = 0.0
    xpts: float = 0.0
    goals_for_xg_matches: int = 0
    goals_against_xg_matches: int = 0
    points_xg_matches: int = 0
    xg_sources: set[MatchXgSource] = field(default_factory=set)
    form: list[Literal["W", "D", "L"]] = field(default_factory=list)


def build_standings(
    rounds: list[RoundFile],
    generated_at: Optional[datetime] = None,
) -> StandingsOutput:
    """Build real standings, expected (Poisson xPTS) standings, and goals - xG deltas."""
    season, league, timestamp = _resolve_metadata(rounds, generated_at)
    matches = _ordered_matches(rounds)

    clubs: dict[str, _StandingAcc] = {}
    matches_finished = 0
    matches_with_xg = 0
    all_xg_sources: set[MatchXgSource] = set()

    for match in matches:
        if match.home_team.id not in clubs:
            clubs[match.home_team.id] = _StandingAcc(club=match.home_team)
        if match.away_team.id not in clubs:
            clubs[match.away_team.id] = _StandingAcc(club=match.away_team)

        if match.status != MatchStatus.FINISHED:
            continue

        matches_finished += 1
        assert match.home_goals is not None and match.away_goals is not None

        home = clubs[match.home_team.id]
        away = clubs[match.away_team.id]
        hg = match.home_goals
        ag = match.away_goals

        home.played += 1
        away.played += 1
        home.goals_for += hg
        home.goals_against += ag
        away.goals_for += ag
        away.goals_against += hg

        if hg > ag:
            home_pts, away_pts = 3, 0
            home.won += 1
            away.lost += 1
            home.form.append("W")
            away.form.append("L")
        elif hg < ag:
            home_pts, away_pts = 0, 3
            home.lost += 1
            away.won += 1
            home.form.append("L")
            away.form.append("W")
        else:
            home_pts, away_pts = 1, 1
            home.drawn += 1
            away.drawn += 1
            home.form.append("D")
            away.form.append("D")

        home.points += home_pts
        away.points += away_pts

        xg_home, xg_away, xg_source = resolve_match_xg(match)
        poisson = compute_poisson_match_probabilities(xg_home, xg_away)
        if poisson is not None:
            assert xg_home is not None and xg_away is not None and xg_source is not None
            matches_with_xg += 1
            all_xg_sources.add(xg_source)

            home.xg_matches_played += 1
            home.xg_sources.add(xg_source)
            home.xg_for += xg_home
            home.xg_against += xg_away
            home.xpts += poisson.xpts_home
            home.goals_for_xg_matches += hg
            home.goals_against_xg_matches += ag
            home.points_xg_matches += home_pts

            away.xg_matches_played += 1
            away.xg_sources.add(xg_source)
            away.xg_for += xg_away
            away.xg_against += xg_home
            away.xpts += poisson.xpts_away
            away.goals_for_xg_matches += ag
            away.goals_against_xg_matches += hg
            away.points_xg_matches += away_pts

    sorted_real = sorted(
        clubs.values(),
        key=lambda a: (-a.points, -(a.goals_for - a.goals_against), -a.goals_for, a.club.id),
    )

    real_ranks: dict[str, int] = {
        acc.club.id: idx for idx, acc in enumerate(sorted_real, start=1)
    }

    with_xg = [acc for acc in clubs.values() if acc.xg_matches_played > 0]
    sorted_expected = sorted(
        with_xg,
        key=lambda a: (-a.xpts, -(a.xg_for - a.xg_against), -a.xg_for, a.club.id),
    )
    expected_ranks: dict[str, int] = {
        acc.club.id: idx for idx, acc in enumerate(sorted_expected, start=1)
    }

    standings_rows: list[ClubStanding] = []
    for acc in sorted_real:
        cid = acc.club.id
        rank = real_ranks[cid]
        expected_rank = expected_ranks.get(cid)
        rank_diff = (expected_rank - rank) if expected_rank is not None else None
        gd = acc.goals_for - acc.goals_against

        if acc.xg_matches_played > 0:
            xg_for = _round2(acc.xg_for)
            xg_against = _round2(acc.xg_against)
            xg_diff = _round2(acc.xg_for - acc.xg_against)
            xpts = _round2(acc.xpts)
            points_minus_xpts = _round2(acc.points_xg_matches - acc.xpts)
            attack_delta = _round2(acc.goals_for_xg_matches - acc.xg_for)
            defense_delta = _round2(acc.goals_against_xg_matches - acc.xg_against)
        else:
            xg_for = None
            xg_against = None
            xg_diff = None
            xpts = None
            points_minus_xpts = None
            attack_delta = None
            defense_delta = None

        standings_rows.append(
            ClubStanding(
                rank=rank,
                expected_rank=expected_rank,
                rank_diff=rank_diff,
                club_id=cid,
                name=acc.club.name,
                short_name=acc.club.short_name,
                logo_url=acc.club.logo_url,
                played=acc.played,
                won=acc.won,
                drawn=acc.drawn,
                lost=acc.lost,
                goals_for=acc.goals_for,
                goals_against=acc.goals_against,
                goal_difference=gd,
                points=acc.points,
                xg_matches_played=acc.xg_matches_played,
                xg_coverage_complete=(acc.played > 0 and acc.xg_matches_played == acc.played),
                xg_source=_aggregate_xg_source(acc.xg_sources),
                xg_for=xg_for,
                xg_against=xg_against,
                xg_diff=xg_diff,
                xpts=xpts,
                points_minus_xpts=points_minus_xpts,
                attack_goals_minus_xg=attack_delta,
                defense_goals_minus_xg=defense_delta,
                form=acc.form[-5:],
            )
        )

    return StandingsOutput(
        season=season,
        league=league,
        generated_at=timestamp,
        rounds_processed=len(rounds),
        clubs_count=len(standings_rows),
        matches_finished=matches_finished,
        matches_with_xg=matches_with_xg,
        xg_source=_aggregate_xg_source(all_xg_sources),
        standings=standings_rows,
    )


@dataclass
class _QuotaBucketAcc:
    unique_players: set[str] = field(default_factory=set)
    appearances: int = 0
    minutes_played: int = 0
    goals: int = 0
    assists: int = 0

    def add(self, player: PlayerAppearance) -> None:
        if player.minutes_played > 0:
            self.unique_players.add(player.player_id)
            self.appearances += 1
        self.minutes_played += player.minutes_played
        self.goals += player.goals
        self.assists += player.assists

    def to_stats(self, total_minutes: int, total_gi: int) -> QuotaGroupStats:
        gi = self.goals + self.assists
        minutes_share = (
            round(100.0 * self.minutes_played / total_minutes, 2)
            if total_minutes > 0
            else None
        )
        gi_share = round(100.0 * gi / total_gi, 2) if total_gi > 0 else None
        return QuotaGroupStats(
            unique_players=len(self.unique_players),
            appearances=self.appearances,
            minutes_played=self.minutes_played,
            minutes_share_pct=minutes_share,
            goals=self.goals,
            assists=self.assists,
            goal_involvements=gi,
            goal_involvements_share_pct=gi_share,
        )


def _merge_quota_buckets(a: _QuotaBucketAcc, b: _QuotaBucketAcc) -> _QuotaBucketAcc:
    return _QuotaBucketAcc(
        unique_players=a.unique_players | b.unique_players,
        appearances=a.appearances + b.appearances,
        minutes_played=a.minutes_played + b.minutes_played,
        goals=a.goals + b.goals,
        assists=a.assists + b.assists,
    )


@dataclass
class _SplitAcc:
    played: int = 0
    won: int = 0
    drawn: int = 0
    lost: int = 0
    points: int = 0
    goals_for: int = 0
    goals_against: int = 0
    xg_for_sum: float = 0.0
    xg_against_sum: float = 0.0
    xg_matches: int = 0
    clean_sheets: int = 0

    def record(
        self,
        goals_for: int,
        goals_against: int,
        xg_for: Optional[float],
        xg_against: Optional[float],
    ) -> int:
        self.played += 1
        self.goals_for += goals_for
        self.goals_against += goals_against
        if goals_against == 0:
            self.clean_sheets += 1
        if goals_for > goals_against:
            pts = 3
            self.won += 1
        elif goals_for < goals_against:
            pts = 0
            self.lost += 1
        else:
            pts = 1
            self.drawn += 1
        self.points += pts
        if xg_for is not None and xg_against is not None:
            self.xg_for_sum += xg_for
            self.xg_against_sum += xg_against
            self.xg_matches += 1
        return pts

    def to_record(self) -> ClubSplitRecord:
        return ClubSplitRecord(
            played=self.played,
            won=self.won,
            drawn=self.drawn,
            lost=self.lost,
            points=self.points,
            ppg=_round2(self.points / self.played) if self.played > 0 else None,
            goals_for=self.goals_for,
            goals_against=self.goals_against,
            xg_for=_round2(self.xg_for_sum) if self.xg_matches > 0 else None,
            xg_against=_round2(self.xg_against_sum) if self.xg_matches > 0 else None,
            clean_sheets=self.clean_sheets,
        )


@dataclass
class _ClubDetailAcc:
    club: ClubRef
    goal_events_matches_available: int = 0
    goals_for_by_interval: dict[IntervalLabel, int] = field(
        default_factory=lambda: {k: 0 for k in TIME_INTERVALS}
    )
    goals_against_by_interval: dict[IntervalLabel, int] = field(
        default_factory=lambda: {k: 0 for k in TIME_INTERVALS}
    )
    matches_with_lineups: int = 0
    quota_by_cat: dict[PlayerCategory, _QuotaBucketAcc] = field(
        default_factory=lambda: {cat: _QuotaBucketAcc() for cat in PlayerCategory}
    )
    max_foreign_in_match: Optional[int] = None
    max_talented_in_match: Optional[int] = None
    max_foreign_starters_in_match: Optional[int] = None
    max_talented_starters_in_match: Optional[int] = None
    bench_appearances: int = 0
    bench_goals: int = 0
    bench_assists: int = 0
    matches_scored_first: int = 0
    points_after_scoring_first: int = 0
    matches_conceded_first: int = 0
    points_after_conceding_first: int = 0
    own_goals_for: int = 0
    xg_for_sum: float = 0.0
    xg_against_sum: float = 0.0
    xg_matches: int = 0
    possession_sum: float = 0.0
    possession_matches: int = 0
    passes_final_third_sum: int = 0
    passes_final_third_matches: int = 0
    big_chances_sum: int = 0
    big_chances_matches: int = 0
    big_chances_missed_sum: int = 0
    big_chances_missed_matches: int = 0
    home_split: _SplitAcc = field(default_factory=_SplitAcc)
    away_split: _SplitAcc = field(default_factory=_SplitAcc)
    match_trend: list[ClubMatchTrendPoint] = field(default_factory=list)
    u23_players: set[str] = field(default_factory=set)
    u23_local_players: set[str] = field(default_factory=set)
    players_with_birth_year: set[str] = field(default_factory=set)
    u23_minutes: int = 0
    u23_local_minutes: int = 0
    u23_goals: int = 0
    u23_assists: int = 0
    age_weighted_minutes_sum: int = 0
    age_minutes_denom: int = 0
    youth_rounds: list[tuple[int, int, int, int, bool]] = field(default_factory=list)


def build_clubs(
    rounds: list[RoundFile],
    standings: Optional[StandingsOutput] = None,
    generated_at: Optional[datetime] = None,
) -> ClubsOutput:
    """Build detailed per-club profiles: 15-minute goal intervals and QFA quota breakdown."""
    season, league, timestamp = _resolve_metadata(rounds, generated_at)
    if standings is None:
        standings = build_standings(rounds, generated_at=timestamp)

    matches = _ordered_matches(rounds)
    details: dict[str, _ClubDetailAcc] = {}

    for match in matches:
        for club_ref in (match.home_team, match.away_team):
            if club_ref.id not in details:
                details[club_ref.id] = _ClubDetailAcc(club=club_ref)

        if match.status != MatchStatus.FINISHED:
            continue

        assert match.home_goals is not None and match.away_goals is not None
        home_id = match.home_team.id
        away_id = match.away_team.id
        home_detail = details[home_id]
        away_detail = details[away_id]

        has_goal_events = bool(match.goals) or (match.home_goals == 0 and match.away_goals == 0)
        if has_goal_events:
            home_detail.goal_events_matches_available += 1
            away_detail.goal_events_matches_available += 1
            for goal in match.goals:
                interval = get_time_interval(goal.minute, goal.extra_minute, goal.half)
                if goal.team_id == home_id:
                    home_detail.goals_for_by_interval[interval] += 1
                    away_detail.goals_against_by_interval[interval] += 1
                else:
                    away_detail.goals_for_by_interval[interval] += 1
                    home_detail.goals_against_by_interval[interval] += 1
                if goal.is_own_goal:
                    details[goal.team_id].own_goals_for += 1

        # Tactical matrix per-match accumulators
        xg_h, xg_a, _ = resolve_match_xg(match)
        has_xg = xg_h is not None and xg_a is not None
        if has_xg:
            assert xg_h is not None and xg_a is not None
            home_detail.xg_for_sum += xg_h
            home_detail.xg_against_sum += xg_a
            home_detail.xg_matches += 1
            away_detail.xg_for_sum += xg_a
            away_detail.xg_against_sum += xg_h
            away_detail.xg_matches += 1

        home_pts_match = home_detail.home_split.record(
            match.home_goals,
            match.away_goals,
            xg_h if has_xg else None,
            xg_a if has_xg else None,
        )
        away_pts_match = away_detail.away_split.record(
            match.away_goals,
            match.home_goals,
            xg_a if has_xg else None,
            xg_h if has_xg else None,
        )

        home_detail.match_trend.append(
            ClubMatchTrendPoint(
                round_number=match.round_number,
                match_id=match.match_id,
                opponent_id=away_id,
                opponent_short_name=match.away_team.short_name or match.away_team.name,
                is_home=True,
                goals_for=match.home_goals,
                goals_against=match.away_goals,
                xg_for=_round2(xg_h) if has_xg else None,
                xg_against=_round2(xg_a) if has_xg else None,
                points=home_pts_match,
            )
        )
        away_detail.match_trend.append(
            ClubMatchTrendPoint(
                round_number=match.round_number,
                match_id=match.match_id,
                opponent_id=home_id,
                opponent_short_name=match.home_team.short_name or match.home_team.name,
                is_home=False,
                goals_for=match.away_goals,
                goals_against=match.home_goals,
                xg_for=_round2(xg_a) if has_xg else None,
                xg_against=_round2(xg_h) if has_xg else None,
                points=away_pts_match,
            )
        )

        if match.possession_home is not None:
            home_detail.possession_sum += match.possession_home
            home_detail.possession_matches += 1
        if match.possession_away is not None:
            away_detail.possession_sum += match.possession_away
            away_detail.possession_matches += 1

        if match.passes_final_third_home is not None:
            home_detail.passes_final_third_sum += match.passes_final_third_home
            home_detail.passes_final_third_matches += 1
        if match.passes_final_third_away is not None:
            away_detail.passes_final_third_sum += match.passes_final_third_away
            away_detail.passes_final_third_matches += 1

        if match.big_chances_home is not None:
            home_detail.big_chances_sum += match.big_chances_home
            home_detail.big_chances_matches += 1
        if match.big_chances_away is not None:
            away_detail.big_chances_sum += match.big_chances_away
            away_detail.big_chances_matches += 1

        if match.big_chances_missed_home is not None:
            home_detail.big_chances_missed_sum += match.big_chances_missed_home
            home_detail.big_chances_missed_matches += 1
        if match.big_chances_missed_away is not None:
            away_detail.big_chances_missed_sum += match.big_chances_missed_away
            away_detail.big_chances_missed_matches += 1

        if match.goals:
            sorted_goals = sorted(match.goals, key=lambda g: (g.minute, g.extra_minute or 0))
            first_goal = sorted_goals[0]
            if match.home_goals > match.away_goals:
                home_pts, away_pts = 3, 0
            elif match.home_goals < match.away_goals:
                home_pts, away_pts = 0, 3
            else:
                home_pts, away_pts = 1, 1

            if first_goal.team_id == home_id:
                home_detail.matches_scored_first += 1
                home_detail.points_after_scoring_first += home_pts
                away_detail.matches_conceded_first += 1
                away_detail.points_after_conceding_first += away_pts
            else:
                away_detail.matches_scored_first += 1
                away_detail.points_after_scoring_first += away_pts
                home_detail.matches_conceded_first += 1
                home_detail.points_after_conceding_first += home_pts

        if match.players:
            for team_id, acc in ((home_id, home_detail), (away_id, away_detail)):
                team_players = [p for p in match.players if p.team_id == team_id]
                if not team_players:
                    continue
                acc.matches_with_lineups += 1
                foreign_used = 0
                talented_used = 0
                foreign_starters = 0
                talented_starters = 0
                rnd_total_min = 0
                rnd_local_min = 0
                rnd_u23_min = 0
                rnd_has_birth = False
                season_year = _season_reference_year(season)
                for player in team_players:
                    acc.quota_by_cat[player.category].add(player)
                    if player.started:
                        if player.category == PlayerCategory.FOREIGN:
                            foreign_starters += 1
                        elif player.category == PlayerCategory.TALENTED:
                            talented_starters += 1
                    if player.minutes_played > 0:
                        rnd_total_min += player.minutes_played
                        if player.category == PlayerCategory.LOCAL:
                            rnd_local_min += player.minutes_played
                        if player.birth_year is not None:
                            rnd_has_birth = True
                            acc.players_with_birth_year.add(player.player_id)
                            player_age = season_year - player.birth_year
                            if 14 <= player_age <= 55:
                                acc.age_weighted_minutes_sum += player_age * player.minutes_played
                                acc.age_minutes_denom += player.minutes_played
                            if player.birth_year >= U23_MIN_BIRTH_YEAR:
                                acc.u23_players.add(player.player_id)
                                acc.u23_minutes += player.minutes_played
                                acc.u23_goals += player.goals
                                acc.u23_assists += player.assists
                                rnd_u23_min += player.minutes_played
                                if player.category == PlayerCategory.LOCAL:
                                    acc.u23_local_players.add(player.player_id)
                                    acc.u23_local_minutes += player.minutes_played
                        if player.category == PlayerCategory.FOREIGN:
                            foreign_used += 1
                        elif player.category == PlayerCategory.TALENTED:
                            talented_used += 1
                        if not player.started:
                            acc.bench_appearances += 1
                            acc.bench_goals += player.goals
                            acc.bench_assists += player.assists
                if rnd_total_min > 0:
                    acc.youth_rounds.append(
                        (
                            match.round_number,
                            rnd_total_min,
                            rnd_u23_min,
                            rnd_local_min,
                            rnd_has_birth,
                        )
                    )
                if acc.max_foreign_in_match is None or foreign_used > acc.max_foreign_in_match:
                    acc.max_foreign_in_match = foreign_used
                if acc.max_talented_in_match is None or talented_used > acc.max_talented_in_match:
                    acc.max_talented_in_match = talented_used
                if (
                    acc.max_foreign_starters_in_match is None
                    or foreign_starters > acc.max_foreign_starters_in_match
                ):
                    acc.max_foreign_starters_in_match = foreign_starters
                if (
                    acc.max_talented_starters_in_match is None
                    or talented_starters > acc.max_talented_starters_in_match
                ):
                    acc.max_talented_starters_in_match = talented_starters

    clubs_list: list[ClubProfile] = []
    for row in standings.standings:
        acc = details[row.club_id]

        intervals = [
            GoalIntervalBucket(
                interval=interval,
                goals_for=acc.goals_for_by_interval[interval],
                goals_against=acc.goals_against_by_interval[interval],
                net=acc.goals_for_by_interval[interval] - acc.goals_against_by_interval[interval],
            )
            for interval in TIME_INTERVALS
        ]

        foreign_acc = acc.quota_by_cat[PlayerCategory.FOREIGN]
        talented_acc = acc.quota_by_cat[PlayerCategory.TALENTED]
        local_acc = acc.quota_by_cat[PlayerCategory.LOCAL]
        ft_acc = _merge_quota_buckets(foreign_acc, talented_acc)

        total_minutes = (
            foreign_acc.minutes_played + talented_acc.minutes_played + local_acc.minutes_played
        )
        total_gi = (
            foreign_acc.goals
            + foreign_acc.assists
            + talented_acc.goals
            + talented_acc.assists
            + local_acc.goals
            + local_acc.assists
        )

        local_stats = local_acc.to_stats(total_minutes, total_gi)

        avg_possession = (
            _round2(acc.possession_sum / acc.possession_matches)
            if acc.possession_matches > 0
            else None
        )
        passes_final_third_per_match = (
            _round2(acc.passes_final_third_sum / acc.passes_final_third_matches)
            if acc.passes_final_third_matches > 0
            else None
        )
        big_chances_per_match = (
            _round2(acc.big_chances_sum / acc.big_chances_matches)
            if acc.big_chances_matches > 0
            else None
        )
        big_chances_missed_per_match = (
            _round2(acc.big_chances_missed_sum / acc.big_chances_missed_matches)
            if acc.big_chances_missed_matches > 0
            else None
        )
        home_split_rec = acc.home_split.to_record()
        away_split_rec = acc.away_split.to_record()
        total_clean_sheets = home_split_rec.clean_sheets + away_split_rec.clean_sheets

        has_club_birth_data = len(acc.players_with_birth_year) > 0
        youth_round_points: list[ClubYouthRoundPoint] = []
        by_rnd: dict[int, list[tuple[int, int, int, bool]]] = {}
        for r_num, r_tot, r_u23, r_loc, r_hb in acc.youth_rounds:
            by_rnd.setdefault(r_num, []).append((r_tot, r_u23, r_loc, r_hb))
        for r_num in sorted(by_rnd.keys()):
            buckets = by_rnd[r_num]
            tot_m = sum(b[0] for b in buckets)
            u23_m = sum(b[1] for b in buckets)
            loc_m = sum(b[2] for b in buckets)
            any_hb = any(b[3] for b in buckets)
            youth_round_points.append(
                ClubYouthRoundPoint(
                    round_number=r_num,
                    u23_minutes_share_pct=(
                        round(100.0 * u23_m / tot_m, 2) if tot_m > 0 and any_hb else None
                    ),
                    local_minutes_share_pct=(
                        round(100.0 * loc_m / tot_m, 2) if tot_m > 0 else None
                    ),
                )
            )

        youth_dev = ClubYouthDevelopment(
            u23_unique_players=len(acc.u23_players),
            u23_local_players=len(acc.u23_local_players),
            u23_minutes=acc.u23_minutes,
            u23_local_minutes=acc.u23_local_minutes,
            u23_minutes_share_pct=(
                round(100.0 * acc.u23_minutes / total_minutes, 2)
                if total_minutes > 0 and has_club_birth_data
                else None
            ),
            u23_local_minutes_share_pct=(
                round(100.0 * acc.u23_local_minutes / total_minutes, 2)
                if total_minutes > 0 and has_club_birth_data
                else None
            ),
            u23_goals=acc.u23_goals,
            u23_assists=acc.u23_assists,
            u23_goal_involvements=acc.u23_goals + acc.u23_assists,
            avg_squad_age=(
                round(acc.age_weighted_minutes_sum / acc.age_minutes_denom, 1)
                if acc.age_minutes_denom > 0
                else None
            ),
            round_trend=youth_round_points,
        )

        clubs_list.append(
            ClubProfile(
                club_id=row.club_id,
                name=acc.club.name,
                short_name=acc.club.short_name,
                logo_url=acc.club.logo_url,
                own_goals_for=acc.own_goals_for,
                xg_for_per_match=(
                    _round2(acc.xg_for_sum / acc.xg_matches) if acc.xg_matches > 0 else None
                ),
                xg_against_per_match=(
                    _round2(acc.xg_against_sum / acc.xg_matches) if acc.xg_matches > 0 else None
                ),
                avg_possession=avg_possession,
                passes_final_third_per_match=passes_final_third_per_match,
                big_chances_per_match=big_chances_per_match,
                summary=ClubSummary(
                    rank=row.rank,
                    expected_rank=row.expected_rank,
                    played=row.played,
                    points=row.points,
                    xpts=row.xpts,
                    goals_for=row.goals_for,
                    goals_against=row.goals_against,
                    xg_for=row.xg_for,
                    xg_against=row.xg_against,
                    xg_source=row.xg_source,
                    attack_goals_minus_xg=row.attack_goals_minus_xg,
                    defense_goals_minus_xg=row.defense_goals_minus_xg,
                ),
                goal_events_matches_available=acc.goal_events_matches_available,
                goal_intervals=intervals,
                qfa_quota=QfaQuotaBreakdown(
                    matches_with_lineups=acc.matches_with_lineups,
                    total_minutes=total_minutes,
                    total_goal_involvements=total_gi,
                    by_category={
                        "foreign": foreign_acc.to_stats(total_minutes, total_gi),
                        "talented": talented_acc.to_stats(total_minutes, total_gi),
                        "local": local_stats,
                    },
                    quota_group_vs_local=QuotaGroupVsLocal(
                        foreign_plus_talented=ft_acc.to_stats(total_minutes, total_gi),
                        local=local_stats,
                    ),
                    quota_usage=QuotaUsageStats(
                        max_foreign_in_match=acc.max_foreign_in_match,
                        max_talented_in_match=acc.max_talented_in_match,
                        max_foreign_starters_in_match=acc.max_foreign_starters_in_match,
                        max_talented_starters_in_match=acc.max_talented_starters_in_match,
                        foreign_cap=QFA_MAX_FOREIGN,
                        talented_cap=QFA_MAX_TALENTED,
                    ),
                ),
                bench_impact=ClubBenchImpact(
                    bench_appearances=acc.bench_appearances,
                    bench_goals=acc.bench_goals,
                    bench_assists=acc.bench_assists,
                    bench_goal_involvements=acc.bench_goals + acc.bench_assists,
                ),
                game_state=ClubGameState(
                    matches_scored_first=acc.matches_scored_first,
                    points_after_scoring_first=acc.points_after_scoring_first,
                    matches_conceded_first=acc.matches_conceded_first,
                    points_after_conceding_first=acc.points_after_conceding_first,
                ),
                match_trend=acc.match_trend,
                home_away_split=ClubHomeAwaySplit(
                    home=home_split_rec,
                    away=away_split_rec,
                ),
                tactical_summary=ClubTacticalSummary(
                    clean_sheets=total_clean_sheets,
                    big_chances_per_match=big_chances_per_match,
                    big_chances_missed_per_match=big_chances_missed_per_match,
                    passes_final_third_per_match=passes_final_third_per_match,
                    avg_possession=avg_possession,
                ),
                youth_development=youth_dev,
            )
        )

    def _mean_attr(attr: str) -> Optional[float]:
        vals = [getattr(c, attr) for c in clubs_list if getattr(c, attr) is not None]
        if not vals:
            return None
        return _round2(sum(vals) / len(vals))

    league_averages = (
        LeagueTacticalAverages(
            xg_for_per_match=_mean_attr("xg_for_per_match"),
            xg_against_per_match=_mean_attr("xg_against_per_match"),
            avg_possession=_mean_attr("avg_possession"),
            passes_final_third_per_match=_mean_attr("passes_final_third_per_match"),
            big_chances_per_match=_mean_attr("big_chances_per_match"),
        )
        if clubs_list
        else None
    )

    all_birth_players: set[tuple[str, str]] = set()
    all_u23_players: set[tuple[str, str]] = set()
    all_u23_local_players: set[tuple[str, str]] = set()
    league_total_min = 0
    league_u23_min = 0
    league_u23_local_min = 0
    league_u23_gi = 0
    for row in standings.standings:
        acc = details[row.club_id]
        for pid in acc.players_with_birth_year:
            all_birth_players.add((row.club_id, pid))
        for pid in acc.u23_players:
            all_u23_players.add((row.club_id, pid))
        for pid in acc.u23_local_players:
            all_u23_local_players.add((row.club_id, pid))
        c_min = sum(b.minutes_played for b in acc.quota_by_cat.values())
        league_total_min += c_min
        league_u23_min += acc.u23_minutes
        league_u23_local_min += acc.u23_local_minutes
        league_u23_gi += acc.u23_goals + acc.u23_assists

    youth_summary = (
        LeagueYouthSummary(
            u23_cutoff_birth_year=U23_MIN_BIRTH_YEAR,
            players_with_birth_year=len(all_birth_players),
            total_u23_players=len(all_u23_players),
            total_u23_local_players=len(all_u23_local_players),
            u23_minutes_share_pct=(
                round(100.0 * league_u23_min / league_total_min, 2)
                if league_total_min > 0 and len(all_birth_players) > 0
                else None
            ),
            u23_local_minutes_share_pct=(
                round(100.0 * league_u23_local_min / league_total_min, 2)
                if league_total_min > 0 and len(all_birth_players) > 0
                else None
            ),
            u23_goal_involvements=league_u23_gi,
        )
        if clubs_list
        else None
    )

    return ClubsOutput(
        season=season,
        league=league,
        generated_at=timestamp,
        qfa_quota_rule=QfaQuotaRule(
            season=season,
            max_foreign=QFA_MAX_FOREIGN,
            max_talented=QFA_MAX_TALENTED,
            label=f"{QFA_MAX_FOREIGN} foreign + {QFA_MAX_TALENTED} talented",
        ),
        clubs_count=len(clubs_list),
        xg_source=standings.xg_source,
        league_averages=league_averages,
        youth_summary=youth_summary,
        clubs=clubs_list,
    )


def _summarize_team_quota(players: list[PlayerAppearance]) -> Optional[MatchTeamQuotaSummary]:
    if not players:
        return None
    counts: dict[PlayerCategory, int] = {cat: 0 for cat in PlayerCategory}
    minutes: dict[PlayerCategory, int] = {cat: 0 for cat in PlayerCategory}
    for player in players:
        minutes[player.category] += player.minutes_played
        if player.minutes_played > 0:
            counts[player.category] += 1
    return MatchTeamQuotaSummary(
        foreign_players=counts[PlayerCategory.FOREIGN],
        foreign_minutes=minutes[PlayerCategory.FOREIGN],
        talented_players=counts[PlayerCategory.TALENTED],
        talented_minutes=minutes[PlayerCategory.TALENTED],
        local_players=counts[PlayerCategory.LOCAL],
        local_minutes=minutes[PlayerCategory.LOCAL],
    )


def build_matches(
    rounds: list[RoundFile],
    generated_at: Optional[datetime] = None,
) -> MatchesOutput:
    """Build enriched match list ready for UI Match Cards."""
    season, league, timestamp = _resolve_metadata(rounds, generated_at)
    matches = _ordered_matches(rounds)

    cards: list[MatchCard] = []
    all_xg_sources: set[MatchXgSource] = set()
    for match in matches:
        winner: Optional[Literal["home", "away", "draw"]] = None
        if match.status == MatchStatus.FINISHED:
            assert match.home_goals is not None and match.away_goals is not None
            if match.home_goals > match.away_goals:
                winner = "home"
            elif match.home_goals < match.away_goals:
                winner = "away"
            else:
                winner = "draw"

        xg_home, xg_away, xg_source = resolve_match_xg(match)
        poisson = compute_poisson_match_probabilities(xg_home, xg_away)
        if poisson is not None:
            assert xg_home is not None and xg_away is not None and xg_source is not None
            all_xg_sources.add(xg_source)
            xg_block = MatchXgStats(
                available=True,
                xg_source=xg_source,
                home=_round2(xg_home),
                away=_round2(xg_away),
                diff_home=_round2(xg_home - xg_away),
                goals_minus_xg_home=(
                    _round2(match.home_goals - xg_home)
                    if match.status == MatchStatus.FINISHED and match.home_goals is not None
                    else None
                ),
                goals_minus_xg_away=(
                    _round2(match.away_goals - xg_away)
                    if match.status == MatchStatus.FINISHED and match.away_goals is not None
                    else None
                ),
            )
            expected_outcome = MatchExpectedOutcome(
                win_prob_home=round(poisson.win_prob_home, 4),
                draw_prob=round(poisson.draw_prob, 4),
                win_prob_away=round(poisson.win_prob_away, 4),
                xpts_home=round(poisson.xpts_home, 2),
                xpts_away=round(poisson.xpts_away, 2),
            )
        else:
            xg_block = MatchXgStats(
                available=False,
                xg_source=None,
                home=None,
                away=None,
                diff_home=None,
                goals_minus_xg_home=None,
                goals_minus_xg_away=None,
            )
            expected_outcome = None

        sorted_goals = sorted(match.goals, key=lambda g: (g.minute, g.extra_minute or 0))
        enriched_goals = [
            EnrichedGoalEvent(
                minute=g.minute,
                extra_minute=g.extra_minute,
                display_minute=format_display_minute(g.minute, g.extra_minute),
                interval=get_time_interval(g.minute, g.extra_minute, g.half),
                half=g.half,
                team_id=g.team_id,
                scorer_id=g.scorer_id,
                scorer_name=g.scorer_name,
                scorer_name_ar=g.scorer_name_ar,
                assist_id=g.assist_id,
                assist_name=g.assist_name,
                assist_name_ar=g.assist_name_ar,
                is_own_goal=g.is_own_goal,
                is_penalty=g.is_penalty,
            )
            for g in sorted_goals
        ]

        if match.players:
            home_players = [p for p in match.players if p.team_id == match.home_team.id]
            away_players = [p for p in match.players if p.team_id == match.away_team.id]
            quota_block = MatchQuotaBlock(
                available=True,
                home=_summarize_team_quota(home_players),
                away=_summarize_team_quota(away_players),
            )
        else:
            quota_block = MatchQuotaBlock(available=False, home=None, away=None)

        cards.append(
            MatchCard(
                match_id=match.match_id,
                round_number=match.round_number,
                kickoff_utc=match.kickoff_utc,
                status=match.status,
                stadium=match.stadium,
                home_team=match.home_team,
                away_team=match.away_team,
                score=MatchScore(
                    home=match.home_goals,
                    away=match.away_goals,
                    winner=winner,
                ),
                xg=xg_block,
                expected_outcome=expected_outcome,
                formation_home=match.formation_home,
                formation_away=match.formation_away,
                stats=MatchTeamStats(
                    shots_home=match.shots_home,
                    shots_away=match.shots_away,
                    shots_on_target_home=match.shots_on_target_home,
                    shots_on_target_away=match.shots_on_target_away,
                    possession_home=(
                        round(match.possession_home, 1)
                        if match.possession_home is not None
                        else None
                    ),
                    possession_away=(
                        round(match.possession_away, 1)
                        if match.possession_away is not None
                        else None
                    ),
                    big_chances_home=match.big_chances_home,
                    big_chances_away=match.big_chances_away,
                    big_chances_missed_home=match.big_chances_missed_home,
                    big_chances_missed_away=match.big_chances_missed_away,
                    shots_inside_box_home=match.shots_inside_box_home,
                    shots_inside_box_away=match.shots_inside_box_away,
                    shots_outside_box_home=match.shots_outside_box_home,
                    shots_outside_box_away=match.shots_outside_box_away,
                    passes_final_third_home=match.passes_final_third_home,
                    passes_final_third_away=match.passes_final_third_away,
                    key_passes_home=match.key_passes_home,
                    key_passes_away=match.key_passes_away,
                ),
                goals=enriched_goals,
                qfa_quota_match=quota_block,
                lineups=build_match_lineups(match),
            )
        )

    return MatchesOutput(
        season=season,
        league=league,
        generated_at=timestamp,
        matches_count=len(cards),
        xg_source=_aggregate_xg_source(all_xg_sources),
        matches=cards,
    )


def _lineup_sort_key(p: PlayerAppearance) -> tuple[int, int, int, str]:
    return (
        p.position_line if p.position_line is not None else 99,
        p.field_side if p.field_side is not None else 50,
        p.field_position if p.field_position is not None else 99,
        p.player_id,
    )


def _to_lineup_player(p: PlayerAppearance) -> MatchLineupPlayer:
    return MatchLineupPlayer(
        player_id=p.player_id,
        name=p.name,
        name_ar=p.name_ar,
        category=p.category,
        jersey_number=p.jersey_number,
        position_line=p.position_line,
        field_side=p.field_side,
        rating=round(p.rating, 1) if p.rating is not None else None,
        goals=p.goals,
        assists=p.assists,
        minutes_played=p.minutes_played,
    )


def build_match_lineups(match: MatchInput) -> MatchLineups:
    """Extract starting XIs sorted by tactical line/side and compute best-rated starter(s)."""
    home_starters = sorted(
        (p for p in match.players if p.started and p.team_id == match.home_team.id),
        key=_lineup_sort_key,
    )
    away_starters = sorted(
        (p for p in match.players if p.started and p.team_id == match.away_team.id),
        key=_lineup_sort_key,
    )
    if not home_starters and not away_starters:
        return MatchLineups(
            available=False,
            home=None,
            away=None,
            best_rating_player_ids=[],
        )

    rated = [p for p in (*home_starters, *away_starters) if p.rating is not None]
    best_ids: list[str] = []
    if rated:
        best_score = max((p.rating, p.goals + p.assists) for p in rated if p.rating is not None)
        best_ids = [
            p.player_id
            for p in rated
            if p.rating is not None and (p.rating, p.goals + p.assists) == best_score
        ]

    return MatchLineups(
        available=True,
        home=MatchTeamLineup(
            formation=match.formation_home,
            starters=[_to_lineup_player(p) for p in home_starters],
        ),
        away=MatchTeamLineup(
            formation=match.formation_away,
            starters=[_to_lineup_player(p) for p in away_starters],
        ),
        best_rating_player_ids=best_ids,
    )


def compute_percentile_rank(value: float, cohort_values: Sequence[float]) -> int:
    """Compute an inclusive mid-rank percentile scaled cleanly to ``0..99``."""
    n = len(cohort_values)
    if n <= 1:
        return 50
    less = sum(1 for v in cohort_values if v < value)
    equal = sum(1 for v in cohort_values if v == value)
    if equal == n:
        return 50
    pct = (less + 0.5 * (equal - 1)) / (n - 1)
    return min(99, max(0, int(round(pct * 99))))


def cosine_similarity_pct(vec_a: Sequence[float], vec_b: Sequence[float]) -> float:
    """Map cosine similarity in ``[-1, 1]`` to a ``0.0..100.0`` percentage."""
    dot = 0.0
    sq_a = 0.0
    sq_b = 0.0
    for a, b in zip(vec_a, vec_b):
        dot += a * b
        sq_a += a * a
        sq_b += b * b
    norm_a = math.sqrt(sq_a)
    norm_b = math.sqrt(sq_b)
    if norm_a < 1e-9 and norm_b < 1e-9:
        cos = 1.0
    elif norm_a < 1e-9 or norm_b < 1e-9:
        cos = 0.0
    else:
        cos = max(-1.0, min(1.0, dot / (norm_a * norm_b)))
    return round(((cos + 1.0) / 2.0) * 100.0, 1)


def level_proximity_pct(vec_a: Sequence[float], vec_b: Sequence[float]) -> float:
    """Map RMS z-score Euclidean distance between two profiles to ``0.0..100.0``."""
    if not vec_a or len(vec_a) != len(vec_b):
        return 50.0
    sq_diff = sum((a - b) ** 2 for a, b in zip(vec_a, vec_b))
    rms = math.sqrt(sq_diff / len(vec_a))
    return round(100.0 / (1.0 + 0.5 * rms), 1)


def _enrich_players_scouting(
    players: list[PlayerSeasonStats],
    *,
    min_minutes: int = SCOUTING_MIN_MINUTES,
) -> None:
    """Compute positional percentiles (0-99), GK percentiles, and z-score similarity matches in place."""
    cohorts: dict[PositionGroup, list[PlayerSeasonStats]] = {}
    for player in players:
        if player.minutes_played >= min_minutes and player.position_group is not None:
            cohorts.setdefault(player.position_group, []).append(player)

    for pos_group, cohort in cohorts.items():
        # 1. Positional percentiles (including GK for available axes)
        axis_values: dict[str, list[float]] = {}
        for axis in PERCENTILE_AXES:
            axis_values[axis] = [
                float(v) for p in cohort if (v := getattr(p, axis)) is not None
            ]

        for player in cohort:
            pct_kwargs: dict[str, int] = {}
            for axis in PERCENTILE_AXES:
                raw_val = getattr(player, axis)
                if raw_val is not None:
                    pct_kwargs[axis] = compute_percentile_rank(float(raw_val), axis_values[axis])
            if pct_kwargs:
                player.percentiles = PlayerPercentiles(**pct_kwargs)

        # 1b. Goalkeeper specialized 7-axis percentiles (only when GK saves/conceded stats exist)
        if pos_group == "GK":
            gks_with_shot_stopping = [
                p
                for p in cohort
                if p.saves_per_90 is not None or p.goals_conceded_per_90 is not None
            ]
            if gks_with_shot_stopping:
                gk_axis_vals: dict[str, list[float]] = {}
                for axis, invert in GK_PERCENTILE_AXES:
                    vals = [float(v) for p in cohort if (v := getattr(p, axis)) is not None]
                    gk_axis_vals[axis] = [-v for v in vals] if invert else vals
                for player in cohort:
                    if player.saves_per_90 is None and player.goals_conceded_per_90 is None:
                        continue
                    gk_kwargs: dict[str, int] = {}
                    for axis, invert in GK_PERCENTILE_AXES:
                        raw_val = getattr(player, axis)
                        if raw_val is not None and gk_axis_vals[axis]:
                            target_val = -float(raw_val) if invert else float(raw_val)
                            gk_kwargs[axis] = compute_percentile_rank(
                                target_val, gk_axis_vals[axis]
                            )
                    if gk_kwargs:
                        player.gk_percentiles = GkPercentiles(**gk_kwargs)

        # 2. Pairwise cosine style + Euclidean level similarity on shared non-null z-score axes
        if pos_group not in OUTFIELD_POSITIONS or len(cohort) < 2:
            continue

        active_axes: list[tuple[str, float, float]] = []
        for axis in SIMILARITY_AXES:
            vals = [float(v) for p in cohort if (v := getattr(p, axis)) is not None]
            if len(vals) < 2:
                continue
            mean = sum(vals) / len(vals)
            var = sum((v - mean) ** 2 for v in vals) / len(vals)
            std = math.sqrt(var)
            active_axes.append((axis, mean, std))

        if not active_axes:
            continue

        vectors: dict[tuple[str, str], list[Optional[float]]] = {}
        for player in cohort:
            vec: list[Optional[float]] = []
            for axis, mean, std in active_axes:
                raw_val = getattr(player, axis)
                if raw_val is None:
                    vec.append(None)
                elif std < 1e-9:
                    vec.append(0.0)
                else:
                    vec.append((float(raw_val) - mean) / std)
            vectors[(player.club_id, player.player_id)] = vec

        for player in cohort:
            p_vec = vectors[(player.club_id, player.player_id)]
            scored: list[tuple[float, float, PlayerSeasonStats]] = []
            for candidate in cohort:
                if candidate.player_id == player.player_id:
                    continue
                c_vec = vectors[(candidate.club_id, candidate.player_id)]
                shared_a: list[float] = []
                shared_b: list[float] = []
                for za, zb in zip(p_vec, c_vec):
                    if za is not None and zb is not None:
                        shared_a.append(za)
                        shared_b.append(zb)
                if not shared_a:
                    continue
                sim_pct = cosine_similarity_pct(shared_a, shared_b)
                lvl_pct = level_proximity_pct(shared_a, shared_b)
                scored.append((sim_pct, lvl_pct, candidate))

            scored.sort(
                key=lambda item: (
                    -item[0],
                    -item[1],
                    -item[2].minutes_played,
                    item[2].player_id,
                    item[2].club_id,
                )
            )
            player.similar_all = [
                SimilarPlayerMatch(
                    player_id=c.player_id,
                    name=c.name,
                    name_ar=c.name_ar,
                    photo_url=c.photo_url,
                    club_id=c.club_id,
                    category=c.category,
                    age=c.age,
                    similarity_pct=sim_pct,
                    level_similarity_pct=lvl_pct,
                )
                for sim_pct, lvl_pct, c in scored[:5]
            ]
            player.similar_local_u21 = [
                SimilarPlayerMatch(
                    player_id=c.player_id,
                    name=c.name,
                    name_ar=c.name_ar,
                    photo_url=c.photo_url,
                    club_id=c.club_id,
                    category=c.category,
                    age=c.age,
                    similarity_pct=sim_pct,
                    level_similarity_pct=lvl_pct,
                )
                for sim_pct, lvl_pct, c in scored
                if c.category in (PlayerCategory.LOCAL, PlayerCategory.TALENTED)
            ][:5]


@dataclass
class _PlayerSeasonAcc:
    player_id: str
    name: str
    club_id: str
    club_name: LocalizedText
    category: PlayerCategory
    name_ar: Optional[str] = None
    birth_year: Optional[int] = None
    nationality: Optional[str] = None
    matches_played: int = 0
    starts: int = 0
    sub_appearances: int = 0
    minutes_played: int = 0
    goals: int = 0
    penalty_goals: int = 0
    assists: int = 0
    sub_goals: int = 0
    sub_assists: int = 0
    rating_sum: float = 0.0
    rating_count: int = 0
    pass_accuracy_sum: float = 0.0
    pass_accuracy_count: int = 0
    rating_history: list[PlayerRatingHistoryPoint] = field(default_factory=list)
    key_passes: int = 0
    key_passes_minutes: int = 0
    has_key_passes: bool = False
    tackles: int = 0
    tackles_minutes: int = 0
    has_tackles: bool = False
    shots: int = 0
    shots_minutes: int = 0
    has_shots: bool = False
    passes_completed: int = 0
    passes_completed_minutes: int = 0
    has_passes_completed: bool = False
    dribbles_won: int = 0
    dribbles_won_minutes: int = 0
    has_dribbles_won: bool = False
    interceptions: int = 0
    interceptions_minutes: int = 0
    has_interceptions: bool = False
    duels_won: int = 0
    duels_won_minutes: int = 0
    has_duels_won: bool = False
    saves: int = 0
    saves_minutes: int = 0
    has_saves: bool = False
    goals_conceded: int = 0
    goals_conceded_minutes: int = 0
    has_goals_conceded: bool = False
    clean_sheets: int = 0
    gk_qualifying_matches: int = 0
    position_minutes: dict[PositionGroup, int] = field(default_factory=dict)
    position_apps: dict[PositionGroup, int] = field(default_factory=dict)
    appearances: list[PlayerAppearance] = field(default_factory=list)


_HEATMAP_CORRIDOR_CENTERS: tuple[float, float, float] = (16.67, 50.0, 83.33)
_HEATMAP_COL_CENTERS: tuple[float, float, float, float, float] = (
    10.0,
    30.0,
    50.0,
    70.0,
    90.0,
)
# 365Scores formationPosition ID -> (depth 0..100, width 0..100 where 0=Left, 50=Center, 100=Right)
_FORMATION_POSITION_ANCHORS: dict[int, tuple[float, float]] = {
    1: (8.0, 50.0),    # Goalkeeper
    3: (30.0, 12.0),   # Left Back
    4: (42.0, 50.0),   # Defensive Midfield
    5: (24.0, 50.0),   # Centre Back
    6: (30.0, 88.0),   # Right Back
    7: (58.0, 14.0),   # Left Midfield
    8: (52.0, 50.0),   # Central Midfield
    9: (70.0, 50.0),   # Attacking Midfield
    10: (58.0, 86.0),  # Right Midfield
    11: (76.0, 14.0),  # Left Forward
    12: (85.0, 50.0),  # Centre Forward
    13: (77.0, 50.0),  # Secondary Striker
    14: (76.0, 86.0),  # Right Forward
}
_POSITION_GROUP_ANCHORS: dict[PositionGroup, tuple[float, float]] = {
    "GK": (8.0, 50.0),
    "DEF": (27.0, 50.0),
    "MID": (52.0, 50.0),
    "FWD": (80.0, 50.0),
}


def _gaussian_weights_1d(
    pos: float,
    centers: Sequence[float],
    sigma: float,
) -> list[float]:
    raw = [math.exp(-(((pos - c) / sigma) ** 2)) for c in centers]
    total = sum(raw)
    if total <= 0.0:
        return [1.0 / len(centers)] * len(centers)
    return [v / total for v in raw]


def _normalize_percentages(raw_values: Sequence[float], decimals: int = 1) -> list[float]:
    total = sum(raw_values)
    if total <= 0.0:
        return [0.0] * len(raw_values)
    scale = 10 ** decimals
    target_units = 100 * scale
    exact = [(v / total) * target_units for v in raw_values]
    floored = [int(math.floor(x)) for x in exact]
    remainder = target_units - sum(floored)
    order = sorted(
        range(len(raw_values)),
        key=lambda idx: (exact[idx] - floored[idx], raw_values[idx], -idx),
        reverse=True,
    )
    for idx in order[: max(0, remainder)]:
        floored[idx] += 1
    return [round(u / scale, decimals) for u in floored]


def _starter_anchor_from_appearance(
    app: PlayerAppearance,
) -> Optional[tuple[float, float]]:
    if not app.started or app.field_side is None:
        return None
    if app.field_line is None and app.position_line is None:
        return None

    width = float(min(100, max(0, app.field_side)))
    if app.position_group == "GK" or app.position_line == 1:
        depth = 8.0
    elif app.field_line is not None:
        depth = min(92.0, max(8.0, 8.0 + 0.78 * float(app.field_line)))
    else:
        line_map = {1: 8.0, 2: 27.5, 3: 50.0, 4: 70.0}
        p_line = app.position_line or 3
        depth = line_map.get(p_line, 85.0 if p_line >= 5 else 50.0)
    return depth, width


def _compute_player_heatmap(
    appearances: Sequence[PlayerAppearance],
    fallback_position_group: Optional[PositionGroup] = None,
) -> PlayerHeatmap:
    """Compute a 15-zone (3x5) tactical occupancy & action-density map from real match data."""
    if not appearances:
        return PlayerHeatmap(available=False)

    starter_depth_num = 0.0
    starter_width_num = 0.0
    starter_min_den = 0
    for app in appearances:
        anchor = _starter_anchor_from_appearance(app)
        if anchor is not None and app.minutes_played > 0:
            starter_depth_num += anchor[0] * app.minutes_played
            starter_width_num += anchor[1] * app.minutes_played
            starter_min_den += app.minutes_played

    starter_avg: Optional[tuple[float, float]] = (
        (starter_depth_num / starter_min_den, starter_width_num / starter_min_den)
        if starter_min_den > 0
        else None
    )

    raw_grid = [[0.0 for _ in range(5)] for _ in range(3)]
    tracked_apps = 0
    tracked_minutes = 0
    used_lineup_coords = False

    def _add_component(
        vol: float,
        depth_pos: float,
        row_weights: Sequence[float],
        sigma_depth: float,
    ) -> None:
        if vol <= 0.0:
            return
        col_weights = _gaussian_weights_1d(depth_pos, _HEATMAP_COL_CENTERS, sigma_depth)
        for r_idx in range(3):
            rw = row_weights[r_idx]
            for c_idx in range(5):
                raw_grid[r_idx][c_idx] += vol * rw * col_weights[c_idx]

    for app in appearances:
        if app.minutes_played <= 0:
            continue

        direct_anchor = _starter_anchor_from_appearance(app)
        if direct_anchor is not None:
            depth, width = direct_anchor
            used_lineup_coords = True
        elif starter_avg is not None:
            depth, width = starter_avg
            used_lineup_coords = True
        elif (
            app.formation_position_id is not None
            and app.formation_position_id in _FORMATION_POSITION_ANCHORS
        ):
            depth, width = _FORMATION_POSITION_ANCHORS[app.formation_position_id]
        else:
            pos_grp = app.position_group or fallback_position_group
            if pos_grp is None or pos_grp not in _POSITION_GROUP_ANCHORS:
                continue
            depth, width = _POSITION_GROUP_ANCHORS[pos_grp]

        tracked_apps += 1
        tracked_minutes += app.minutes_played

        w_flank = _gaussian_weights_1d(width, _HEATMAP_CORRIDOR_CENTERS, sigma=22.0)
        w_box = [
            0.60 * wf + 0.40 * wc
            for wf, wc in zip(w_flank, (0.15, 0.70, 0.15))
        ]

        # 1. Baseline match occupancy + real measured touches
        base_vol = (app.minutes_played / 90.0) * 5.5 + 0.10 * float(app.touches or 0)
        _add_component(base_vol, depth, w_flank, sigma_depth=15.5)

        # 2. Goalkeeper shot-stopping in own penalty box
        if (app.saves or 0) > 0:
            _add_component(
                2.0 * float(app.saves or 0),
                8.0,
                (0.10, 0.80, 0.10),
                sigma_depth=10.0,
            )

        # 3. Defensive clearances around own box
        if (app.clearances or 0) > 0:
            _add_component(
                0.85 * float(app.clearances or 0),
                16.0,
                w_box,
                sigma_depth=13.0,
            )

        # 4. Defensive duels & ball recoveries
        def_vol = float((app.tackles or 0) + (app.interceptions or 0)) + 0.45 * float(
            app.ball_recoveries or 0
        )
        if def_vol > 0.0:
            def_depth = 0.55 * depth + 0.45 * 28.0
            _add_component(def_vol, def_depth, w_flank, sigma_depth=15.0)

        # 5. Build-up & midfield passing circulation
        circ_passes = max(0, (app.passes_completed or 0) - (app.passes_final_third or 0))
        if circ_passes > 0:
            is_gk = (app.position_group or fallback_position_group) == "GK"
            circ_depth = 18.0 if is_gk else (0.65 * depth + 0.35 * 48.0)
            _add_component(0.14 * float(circ_passes), circ_depth, w_flank, sigma_depth=16.0)

        # 6. Final-third progression & chance creation
        f3_vol = (
            0.42 * float(app.passes_final_third or 0)
            + 1.35 * float(app.key_passes or 0)
            + 1.15 * float(app.dribbles_won or 0)
            + 1.60 * float(app.assists or 0)
        )
        if f3_vol > 0.0:
            _add_component(f3_vol, max(depth, 71.0), w_flank, sigma_depth=13.5)

        # 7. Penalty-box finishing (shots & goals)
        fin_vol = 1.60 * float(app.shots or 0) + 2.40 * float(app.goals or 0)
        if fin_vol > 0.0:
            _add_component(fin_vol, 88.0, w_box, sigma_depth=11.5)

    raw_flat = [raw_grid[r][c] for r in range(3) for c in range(5)]
    if tracked_apps == 0 or sum(raw_flat) <= 0.0:
        return PlayerHeatmap(available=False)

    zones = _normalize_percentages(raw_flat, decimals=1)
    primary_idx = max(range(15), key=lambda i: (raw_flat[i], -i))
    primary_row = primary_idx // 5
    primary_col = primary_idx % 5

    corridor_raw = [sum(raw_grid[r]) for r in range(3)]
    c_left, c_center, c_right = _normalize_percentages(corridor_raw, decimals=1)

    col_totals = [sum(raw_grid[r][c] for r in range(3)) for c in range(5)]
    thirds_raw = [
        col_totals[0] + (2.0 / 3.0) * col_totals[1],
        (1.0 / 3.0) * col_totals[1] + col_totals[2] + (1.0 / 3.0) * col_totals[3],
        (2.0 / 3.0) * col_totals[3] + col_totals[4],
    ]
    t_def, t_mid, t_att = _normalize_percentages(thirds_raw, decimals=1)

    total_mass = sum(raw_flat)
    avg_depth = sum(
        raw_grid[r][c] * _HEATMAP_COL_CENTERS[c] for r in range(3) for c in range(5)
    ) / total_mass
    avg_width = sum(
        raw_grid[r][c] * _HEATMAP_CORRIDOR_CENTERS[r] for r in range(3) for c in range(5)
    ) / total_mass

    return PlayerHeatmap(
        available=True,
        source="lineup_coords" if used_lineup_coords else "role_profile",
        appearances_tracked=tracked_apps,
        minutes_tracked=tracked_minutes,
        grid_rows=3,
        grid_cols=5,
        zones=zones,
        primary_zone_row=primary_row,
        primary_zone_col=primary_col,
        avg_depth_pct=round(min(100.0, max(0.0, avg_depth)), 1),
        avg_width_pct=round(min(100.0, max(0.0, avg_width)), 1),
        corridor_shares=PlayerCorridorShares(
            left_pct=c_left,
            center_pct=c_center,
            right_pct=c_right,
        ),
        third_shares=PlayerThirdShares(
            defensive_pct=t_def,
            middle_pct=t_mid,
            attacking_pct=t_att,
        ),
    )


def build_players(
    rounds: list[RoundFile],
    generated_at: Optional[datetime] = None,
    players_photo_dir: Optional[Any] = None,
) -> PlayersOutput:
    """Build per-player season statistics for players with minutes_played > 0."""
    from pathlib import Path as _Path

    photo_dir = _Path(players_photo_dir) if players_photo_dir is not None else None
    season, league, timestamp = _resolve_metadata(rounds, generated_at)
    matches = _ordered_matches(rounds)
    acc_map: dict[tuple[str, str], _PlayerSeasonAcc] = {}

    for match in matches:
        if match.status != MatchStatus.FINISHED or not match.players:
            continue

        team_clubs = {
            match.home_team.id: match.home_team,
            match.away_team.id: match.away_team,
        }

        pen_by_id: dict[tuple[str, str], int] = {}
        pen_by_name: dict[tuple[str, str], int] = {}
        for goal in match.goals:
            if not goal.is_penalty or goal.is_own_goal:
                continue
            if goal.scorer_id is not None:
                pk = (goal.team_id, goal.scorer_id)
                pen_by_id[pk] = pen_by_id.get(pk, 0) + 1
            elif goal.scorer_name:
                nk = (goal.team_id, goal.scorer_name.strip().lower())
                pen_by_name[nk] = pen_by_name.get(nk, 0) + 1

        for player in match.players:
            if player.minutes_played <= 0:
                continue

            key = (player.team_id, player.player_id)
            acc = acc_map.get(key)
            if acc is None:
                acc = _PlayerSeasonAcc(
                    player_id=player.player_id,
                    name=player.name,
                    name_ar=player.name_ar,
                    club_id=player.team_id,
                    club_name=team_clubs[player.team_id].name,
                    category=player.category,
                    birth_year=player.birth_year,
                    nationality=player.nationality,
                )
                acc_map[key] = acc
            else:
                acc.name = player.name
                if player.name_ar:
                    acc.name_ar = player.name_ar
                if player.birth_year is not None:
                    acc.birth_year = player.birth_year
                if player.nationality:
                    acc.nationality = player.nationality
                acc.club_name = team_clubs[player.team_id].name
                acc.category = player.category

            acc.matches_played += 1
            acc.minutes_played += player.minutes_played
            acc.appearances.append(player)
            acc.goals += player.goals
            pen_in_match = pen_by_id.get(
                (player.team_id, player.player_id), 0
            ) + pen_by_name.get((player.team_id, player.name.strip().lower()), 0)
            acc.penalty_goals += min(player.goals, pen_in_match)
            acc.assists += player.assists
            if player.position_group is not None:
                acc.position_minutes[player.position_group] = (
                    acc.position_minutes.get(player.position_group, 0) + player.minutes_played
                )
                acc.position_apps[player.position_group] = (
                    acc.position_apps.get(player.position_group, 0) + 1
                )
            if player.rating is not None:
                acc.rating_sum += player.rating
                acc.rating_count += 1
                opponent_id = (
                    match.away_team.id
                    if player.team_id == match.home_team.id
                    else match.home_team.id
                )
                acc.rating_history.append(
                    PlayerRatingHistoryPoint(
                        round_number=match.round_number,
                        match_id=match.match_id,
                        opponent_id=opponent_id,
                        rating=round(player.rating, 2),
                        minutes_played=player.minutes_played,
                    )
                )
            if player.pass_accuracy is not None:
                acc.pass_accuracy_sum += player.pass_accuracy
                acc.pass_accuracy_count += 1
            if player.key_passes is not None:
                acc.key_passes += player.key_passes
                acc.key_passes_minutes += player.minutes_played
                acc.has_key_passes = True
            if player.tackles is not None:
                acc.tackles += player.tackles
                acc.tackles_minutes += player.minutes_played
                acc.has_tackles = True
            if player.shots is not None:
                acc.shots += player.shots
                acc.shots_minutes += player.minutes_played
                acc.has_shots = True
            if player.passes_completed is not None:
                acc.passes_completed += player.passes_completed
                acc.passes_completed_minutes += player.minutes_played
                acc.has_passes_completed = True
            if player.dribbles_won is not None:
                acc.dribbles_won += player.dribbles_won
                acc.dribbles_won_minutes += player.minutes_played
                acc.has_dribbles_won = True
            if player.interceptions is not None:
                acc.interceptions += player.interceptions
                acc.interceptions_minutes += player.minutes_played
                acc.has_interceptions = True
            if player.duels_won is not None:
                acc.duels_won += player.duels_won
                acc.duels_won_minutes += player.minutes_played
                acc.has_duels_won = True
            if player.saves is not None:
                acc.saves += player.saves
                acc.saves_minutes += player.minutes_played
                acc.has_saves = True
            if player.goals_conceded is not None:
                acc.goals_conceded += player.goals_conceded
                acc.goals_conceded_minutes += player.minutes_played
                acc.has_goals_conceded = True
            if player.position_group == "GK" and player.minutes_played >= 60:
                acc.gk_qualifying_matches += 1
                team_ga = (
                    match.away_goals
                    if player.team_id == match.home_team.id
                    else match.home_goals
                )
                conceded_in_app = (
                    player.goals_conceded if player.goals_conceded is not None else team_ga
                )
                if conceded_in_app == 0:
                    acc.clean_sheets += 1
            if player.started:
                acc.starts += 1
            else:
                acc.sub_appearances += 1
                acc.sub_goals += player.goals
                acc.sub_assists += player.assists

    players_list: list[PlayerSeasonStats] = []
    for acc in acc_map.values():
        gi = acc.goals + acc.assists
        sub_gi = acc.sub_goals + acc.sub_assists
        non_penalty_goals = max(0, acc.goals - acc.penalty_goals)
        avg_rating = (
            round(acc.rating_sum / acc.rating_count, 2) if acc.rating_count > 0 else None
        )
        avg_pass_accuracy = (
            round(acc.pass_accuracy_sum / acc.pass_accuracy_count, 2)
            if acc.pass_accuracy_count > 0
            else None
        )
        shot_conversion_pct = (
            round(100.0 * acc.goals / acc.shots, 2) if acc.shots > 0 else None
        )
        position_group: Optional[PositionGroup] = None
        if acc.position_minutes:
            position_group = max(
                acc.position_minutes.keys(),
                key=lambda pos: (
                    acc.position_minutes[pos],
                    acc.position_apps[pos],
                    -_POSITION_TIE_ORDER[pos],
                ),
            )

        if acc.minutes_played >= 90:
            goals_per_90 = round(acc.goals * 90.0 / acc.minutes_played, 2)
            npg_per_90 = round(non_penalty_goals * 90.0 / acc.minutes_played, 2)
            assists_per_90 = round(acc.assists * 90.0 / acc.minutes_played, 2)
            gi_per_90 = round(gi * 90.0 / acc.minutes_played, 2)
            key_passes_per_90 = (
                round(acc.key_passes * 90.0 / acc.key_passes_minutes, 2)
                if acc.has_key_passes and acc.key_passes_minutes >= 90
                else None
            )
            tackles_per_90 = (
                round(acc.tackles * 90.0 / acc.tackles_minutes, 2)
                if acc.has_tackles and acc.tackles_minutes >= 90
                else None
            )
            shots_per_90 = (
                round(acc.shots * 90.0 / acc.shots_minutes, 2)
                if acc.has_shots and acc.shots_minutes >= 90
                else None
            )
            passes_completed_per_90 = (
                round(acc.passes_completed * 90.0 / acc.passes_completed_minutes, 2)
                if acc.has_passes_completed and acc.passes_completed_minutes >= 90
                else None
            )
            dribbles_won_per_90 = (
                round(acc.dribbles_won * 90.0 / acc.dribbles_won_minutes, 2)
                if acc.has_dribbles_won and acc.dribbles_won_minutes >= 90
                else None
            )
            interceptions_per_90 = (
                round(acc.interceptions * 90.0 / acc.interceptions_minutes, 2)
                if acc.has_interceptions and acc.interceptions_minutes >= 90
                else None
            )
            duels_won_per_90 = (
                round(acc.duels_won * 90.0 / acc.duels_won_minutes, 2)
                if acc.has_duels_won and acc.duels_won_minutes >= 90
                else None
            )
        else:
            goals_per_90 = None
            npg_per_90 = None
            assists_per_90 = None
            gi_per_90 = None
            key_passes_per_90 = None
            tackles_per_90 = None
            shots_per_90 = None
            passes_completed_per_90 = None
            dribbles_won_per_90 = None
            interceptions_per_90 = None
            duels_won_per_90 = None

        season_year = _season_reference_year(season)
        raw_age = (season_year - acc.birth_year) if acc.birth_year is not None else None
        age = raw_age if (raw_age is not None and 14 <= raw_age <= 55) else None

        saves_val = acc.saves if acc.has_saves else None
        conceded_val = acc.goals_conceded if acc.has_goals_conceded else None
        saves_per_90 = (
            round(acc.saves * 90.0 / acc.saves_minutes, 2)
            if acc.has_saves and acc.saves_minutes >= 90
            else None
        )
        goals_conceded_per_90 = (
            round(acc.goals_conceded * 90.0 / acc.goals_conceded_minutes, 2)
            if acc.has_goals_conceded and acc.goals_conceded_minutes >= 90
            else None
        )
        save_pct = (
            round(100.0 * acc.saves / (acc.saves + acc.goals_conceded), 2)
            if acc.has_saves and acc.has_goals_conceded and (acc.saves + acc.goals_conceded) > 0
            else None
        )
        clean_sheet_pct = (
            round(100.0 * acc.clean_sheets / acc.gk_qualifying_matches, 2)
            if position_group == "GK" and acc.gk_qualifying_matches > 0
            else None
        )

        photo_url: Optional[str] = None
        if photo_dir is not None:
            candidate_png = photo_dir / f"{acc.player_id}.png"
            try:
                if candidate_png.is_file() and candidate_png.stat().st_size > 100:
                    with candidate_png.open("rb") as _fh:
                        if _fh.read(8) == b"\x89PNG\r\n\x1a\n":
                            photo_url = f"/players/{acc.player_id}.png"
            except OSError:
                photo_url = None

        heatmap = _compute_player_heatmap(
            acc.appearances,
            fallback_position_group=position_group,
        )

        players_list.append(
            PlayerSeasonStats(
                player_id=acc.player_id,
                name=acc.name,
                name_ar=acc.name_ar,
                photo_url=photo_url,
                club_id=acc.club_id,
                club_name=acc.club_name,
                category=acc.category,
                birth_year=acc.birth_year,
                age=age,
                nationality=acc.nationality,
                position_group=position_group,
                matches_played=acc.matches_played,
                starts=acc.starts,
                sub_appearances=acc.sub_appearances,
                minutes_played=acc.minutes_played,
                goals=acc.goals,
                non_penalty_goals=non_penalty_goals,
                assists=acc.assists,
                goal_involvements=gi,
                goals_per_90=goals_per_90,
                npg_per_90=npg_per_90,
                assists_per_90=assists_per_90,
                gi_per_90=gi_per_90,
                shot_conversion_pct=shot_conversion_pct,
                sub_goals=acc.sub_goals,
                sub_assists=acc.sub_assists,
                sub_goal_involvements=sub_gi,
                avg_rating=avg_rating,
                avg_pass_accuracy=avg_pass_accuracy,
                key_passes_per_90=key_passes_per_90,
                tackles_per_90=tackles_per_90,
                shots_per_90=shots_per_90,
                passes_completed_per_90=passes_completed_per_90,
                dribbles_won_per_90=dribbles_won_per_90,
                interceptions_per_90=interceptions_per_90,
                duels_won_per_90=duels_won_per_90,
                saves=saves_val,
                goals_conceded=conceded_val,
                clean_sheets=acc.clean_sheets,
                saves_per_90=saves_per_90,
                goals_conceded_per_90=goals_conceded_per_90,
                save_pct=save_pct,
                clean_sheet_pct=clean_sheet_pct,
                rating_history=acc.rating_history,
                heatmap=heatmap,
            )
        )

    _enrich_players_scouting(players_list)

    players_list.sort(
        key=lambda p: (
            -p.goal_involvements,
            -p.goals,
            -p.assists,
            -p.minutes_played,
            p.name.lower(),
            p.player_id,
            p.club_id,
        )
    )

    return PlayersOutput(
        season=season,
        league=league,
        generated_at=timestamp,
        players_count=len(players_list),
        similarity_metrics_count=len(SIMILARITY_AXES),
        players=players_list,
    )
