"""Pure analytical calculations for QSL 2026-2027 (Poisson xPTS, standings, intervals, QFA quota)."""

from __future__ import annotations

import math
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Literal, Optional

from pipeline.schemas import (
    AggregateXgSource,
    ClubBenchImpact,
    ClubGameState,
    ClubProfile,
    ClubRef,
    ClubStanding,
    ClubsOutput,
    ClubSummary,
    EnrichedGoalEvent,
    GoalIntervalBucket,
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
    PlayerSeasonStats,
    PlayersOutput,
    QfaQuotaBreakdown,
    QfaQuotaRule,
    QuotaGroupStats,
    QuotaGroupVsLocal,
    QuotaUsageStats,
    RoundFile,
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
                for player in team_players:
                    acc.quota_by_cat[player.category].add(player)
                    if player.started:
                        if player.category == PlayerCategory.FOREIGN:
                            foreign_starters += 1
                        elif player.category == PlayerCategory.TALENTED:
                            talented_starters += 1
                    if player.minutes_played > 0:
                        if player.category == PlayerCategory.FOREIGN:
                            foreign_used += 1
                        elif player.category == PlayerCategory.TALENTED:
                            talented_used += 1
                        if not player.started:
                            acc.bench_appearances += 1
                            acc.bench_goals += player.goals
                            acc.bench_assists += player.assists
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

        clubs_list.append(
            ClubProfile(
                club_id=row.club_id,
                name=acc.club.name,
                short_name=acc.club.short_name,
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
            )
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
                assist_id=g.assist_id,
                assist_name=g.assist_name,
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


@dataclass
class _PlayerSeasonAcc:
    player_id: str
    name: str
    club_id: str
    club_name: LocalizedText
    category: PlayerCategory
    matches_played: int = 0
    starts: int = 0
    sub_appearances: int = 0
    minutes_played: int = 0
    goals: int = 0
    assists: int = 0
    sub_goals: int = 0
    sub_assists: int = 0
    rating_sum: float = 0.0
    rating_count: int = 0
    key_passes: int = 0
    key_passes_minutes: int = 0
    has_key_passes: bool = False
    tackles: int = 0
    tackles_minutes: int = 0
    has_tackles: bool = False


def build_players(
    rounds: list[RoundFile],
    generated_at: Optional[datetime] = None,
) -> PlayersOutput:
    """Build per-player season statistics for players with minutes_played > 0."""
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

        for player in match.players:
            if player.minutes_played <= 0:
                continue

            key = (player.team_id, player.player_id)
            acc = acc_map.get(key)
            if acc is None:
                acc = _PlayerSeasonAcc(
                    player_id=player.player_id,
                    name=player.name,
                    club_id=player.team_id,
                    club_name=team_clubs[player.team_id].name,
                    category=player.category,
                )
                acc_map[key] = acc
            else:
                acc.name = player.name
                acc.club_name = team_clubs[player.team_id].name
                acc.category = player.category

            acc.matches_played += 1
            acc.minutes_played += player.minutes_played
            acc.goals += player.goals
            acc.assists += player.assists
            if player.rating is not None:
                acc.rating_sum += player.rating
                acc.rating_count += 1
            if player.key_passes is not None:
                acc.key_passes += player.key_passes
                acc.key_passes_minutes += player.minutes_played
                acc.has_key_passes = True
            if player.tackles is not None:
                acc.tackles += player.tackles
                acc.tackles_minutes += player.minutes_played
                acc.has_tackles = True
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
        avg_rating = (
            round(acc.rating_sum / acc.rating_count, 2) if acc.rating_count > 0 else None
        )
        if acc.minutes_played >= 90:
            goals_per_90 = round(acc.goals * 90.0 / acc.minutes_played, 2)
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
        else:
            goals_per_90 = None
            assists_per_90 = None
            gi_per_90 = None
            key_passes_per_90 = None
            tackles_per_90 = None

        players_list.append(
            PlayerSeasonStats(
                player_id=acc.player_id,
                name=acc.name,
                club_id=acc.club_id,
                club_name=acc.club_name,
                category=acc.category,
                matches_played=acc.matches_played,
                starts=acc.starts,
                sub_appearances=acc.sub_appearances,
                minutes_played=acc.minutes_played,
                goals=acc.goals,
                assists=acc.assists,
                goal_involvements=gi,
                goals_per_90=goals_per_90,
                assists_per_90=assists_per_90,
                gi_per_90=gi_per_90,
                sub_goals=acc.sub_goals,
                sub_assists=acc.sub_assists,
                sub_goal_involvements=sub_gi,
                avg_rating=avg_rating,
                key_passes_per_90=key_passes_per_90,
                tackles_per_90=tackles_per_90,
            )
        )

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
        players=players_list,
    )
