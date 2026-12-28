"""Unit and integration tests for pipeline/build_analytics.py (isolated fixtures only)."""

from __future__ import annotations

import json
import math
from datetime import datetime, timezone
from pathlib import Path

import pytest
from pydantic import ValidationError

from pipeline.analytics import (
    SIMILARITY_AXES,
    TIME_INTERVALS,
    build_clubs,
    build_matches,
    build_players,
    build_standings,
    compute_percentile_rank,
    compute_poisson_match_probabilities,
    cosine_similarity_pct,
    estimate_team_xg,
    format_display_minute,
    get_time_interval,
    level_proximity_pct,
    resolve_match_xg,
)
from pipeline.build_analytics import build_all, load_rounds, main
from pipeline.schemas import (
    ClubProfile,
    ClubRef,
    ClubsOutput,
    GoalEvent,
    LocalizedText,
    MatchesOutput,
    MatchInput,
    MatchStatus,
    PlayerAppearance,
    PlayerCategory,
    PlayerSeasonStats,
    PlayersOutput,
    RoundFile,
    StandingsOutput,
)

FIXED_TS = datetime(2026, 12, 22, 12, 0, 0, tzinfo=timezone.utc)


def _club(cid: str, ar: str, en: str, fr: str) -> ClubRef:
    return ClubRef(id=cid, name=LocalizedText(ar=ar, en=en, fr=fr))


TWELVE_CLUBS: list[ClubRef] = [
    _club(f"club_{i:02d}", f"نادي {i:02d}", f"Club {i:02d}", f"Club {i:02d}")
    for i in range(1, 13)
]


def _base_match(
    match_id: str,
    round_number: int,
    home: ClubRef,
    away: ClubRef,
    *,
    home_goals: int | None = 1,
    away_goals: int | None = 0,
    xg_home: float | None = 1.4,
    xg_away: float | None = 0.8,
    status: MatchStatus = MatchStatus.FINISHED,
    goals: list[GoalEvent] | None = None,
    players: list[PlayerAppearance] | None = None,
    day: int = 10,
) -> MatchInput:
    return MatchInput(
        match_id=match_id,
        round_number=round_number,
        kickoff_utc=datetime(2026, 9, day, 17, 0, 0, tzinfo=timezone.utc),
        status=status,
        stadium=LocalizedText(ar="ملعب الاختبار", en="Test Stadium", fr="Stade de Test"),
        home_team=home,
        away_team=away,
        home_goals=home_goals,
        away_goals=away_goals,
        xg_home=xg_home,
        xg_away=xg_away,
        goals=goals or [],
        players=players or [],
    )


def _write_round(raw_dir: Path, filename: str, round_file: RoundFile) -> Path:
    raw_dir.mkdir(parents=True, exist_ok=True)
    path = raw_dir / filename
    path.write_text(
        json.dumps(round_file.model_dump(mode="json"), indent=2, ensure_ascii=False),
        encoding="utf-8",
    )
    return path


def _independent_poisson(lam_h: float, lam_a: float, max_k: int = 30) -> tuple[float, float, float]:
    def pmf(lam: float, k: int) -> float:
        return math.exp(-lam) * (lam**k) / math.factorial(k)

    p_h = p_d = p_a = 0.0
    for i in range(max_k + 1):
        for j in range(max_k + 1):
            p = pmf(lam_h, i) * pmf(lam_a, j)
            if i > j:
                p_h += p
            elif i == j:
                p_d += p
            else:
                p_a += p
    return p_h, p_d, p_a


# ---------------------------------------------------------------------------
# 1. Pydantic validation tests
# ---------------------------------------------------------------------------


class TestValidation:
    def test_rejects_negative_xg(self) -> None:
        with pytest.raises(ValidationError):
            _base_match("m1", 1, TWELVE_CLUBS[0], TWELVE_CLUBS[1], xg_home=-0.1)

    def test_rejects_self_match(self) -> None:
        with pytest.raises(ValidationError):
            _base_match("m1", 1, TWELVE_CLUBS[0], TWELVE_CLUBS[0])

    def test_rejects_finished_match_without_goals(self) -> None:
        with pytest.raises(ValidationError):
            _base_match(
                "m1",
                1,
                TWELVE_CLUBS[0],
                TWELVE_CLUBS[1],
                home_goals=None,
                away_goals=None,
                status=MatchStatus.FINISHED,
            )

    def test_rejects_scheduled_match_with_goals(self) -> None:
        with pytest.raises(ValidationError):
            _base_match(
                "m1",
                1,
                TWELVE_CLUBS[0],
                TWELVE_CLUBS[1],
                home_goals=1,
                away_goals=0,
                status=MatchStatus.SCHEDULED,
            )

    def test_rejects_goal_event_count_mismatch(self) -> None:
        with pytest.raises(ValidationError):
            _base_match(
                "m1",
                1,
                TWELVE_CLUBS[0],
                TWELVE_CLUBS[1],
                home_goals=2,
                away_goals=0,
                goals=[GoalEvent(minute=10, team_id=TWELVE_CLUBS[0].id)],
            )

    def test_rejects_duplicate_player_in_match(self) -> None:
        p = PlayerAppearance(
            player_id="p1",
            name="Player 1",
            team_id=TWELVE_CLUBS[0].id,
            category=PlayerCategory.LOCAL,
            minutes_played=90,
        )
        with pytest.raises(ValidationError):
            _base_match("m1", 1, TWELVE_CLUBS[0], TWELVE_CLUBS[1], players=[p, p])

    def test_rejects_invalid_player_category(self) -> None:
        with pytest.raises(ValidationError):
            PlayerAppearance(
                player_id="p1",
                name="Player 1",
                team_id=TWELVE_CLUBS[0].id,
                category="u23",  # type: ignore[arg-type]
                minutes_played=45,
            )

    def test_rejects_duplicate_match_id_across_rounds(self, tmp_path: Path) -> None:
        m1 = _base_match("dup_m", 1, TWELVE_CLUBS[0], TWELVE_CLUBS[1])
        m2 = _base_match("dup_m", 2, TWELVE_CLUBS[2], TWELVE_CLUBS[3])
        _write_round(tmp_path, "round_01.json", RoundFile(round_number=1, matches=[m1]))
        _write_round(tmp_path, "round_02.json", RoundFile(round_number=2, matches=[m2]))

        with pytest.raises(ValueError, match="Duplicate match_id"):
            load_rounds(tmp_path)

    def test_rejects_duplicate_round_number_across_files(self, tmp_path: Path) -> None:
        m1 = _base_match("m1", 1, TWELVE_CLUBS[0], TWELVE_CLUBS[1])
        m2 = _base_match("m2", 1, TWELVE_CLUBS[2], TWELVE_CLUBS[3])
        _write_round(tmp_path, "round_01a.json", RoundFile(round_number=1, matches=[m1]))
        _write_round(tmp_path, "round_01b.json", RoundFile(round_number=1, matches=[m2]))

        with pytest.raises(ValueError, match="Duplicate round_number"):
            load_rounds(tmp_path)

    def test_rejects_shots_on_target_exceeding_shots(self) -> None:
        with pytest.raises(ValidationError, match="shots_on_target_home"):
            MatchInput(
                match_id="m_sot_h",
                round_number=1,
                kickoff_utc=FIXED_TS,
                home_team=TWELVE_CLUBS[0],
                away_team=TWELVE_CLUBS[1],
                home_goals=1,
                away_goals=0,
                shots_home=5,
                shots_on_target_home=6,
            )
        with pytest.raises(ValidationError, match="shots_on_target_away"):
            MatchInput(
                match_id="m_sot_a",
                round_number=1,
                kickoff_utc=FIXED_TS,
                home_team=TWELVE_CLUBS[0],
                away_team=TWELVE_CLUBS[1],
                home_goals=1,
                away_goals=0,
                shots_away=3,
                shots_on_target_away=4,
            )

    def test_rejects_invalid_possession_sum(self) -> None:
        with pytest.raises(ValidationError, match="possession sum"):
            MatchInput(
                match_id="m_poss",
                round_number=1,
                kickoff_utc=FIXED_TS,
                home_team=TWELVE_CLUBS[0],
                away_team=TWELVE_CLUBS[1],
                home_goals=1,
                away_goals=0,
                possession_home=70.0,
                possession_away=60.0,
            )

    def test_optional_match_stats_and_club_branding_passthrough(self) -> None:
        home = ClubRef(
            id="al_sadd_t",
            name=LocalizedText(ar="السد", en="Al Sadd", fr="Al-Sadd"),
            primary_color="#FFFFFF",
            secondary_color="#111111",
            logo_url="https://example.com/sadd.png",
        )
        away = ClubRef(
            id="al_duhail_t",
            name=LocalizedText(ar="الدحيل", en="Al Duhail", fr="Al-Duhail"),
            primary_color="#B91C1C",
            secondary_color="#1E293B",
        )
        m_full = MatchInput(
            match_id="m_full",
            round_number=1,
            kickoff_utc=FIXED_TS,
            home_team=home,
            away_team=away,
            home_goals=2,
            away_goals=1,
            xg_home=1.85,
            xg_away=1.12,
            shots_home=14,
            shots_away=9,
            shots_on_target_home=6,
            shots_on_target_away=3,
            possession_home=57.44,
            possession_away=42.56,
        )
        m_bare = _base_match("m_bare", 1, TWELVE_CLUBS[2], TWELVE_CLUBS[3])
        r1 = RoundFile(round_number=1, matches=[m_full, m_bare])
        matches_out = build_matches([r1], generated_at=FIXED_TS)
        by_id = {m.match_id: m for m in matches_out.matches}

        full_card = by_id["m_full"]
        assert full_card.home_team.primary_color == "#FFFFFF"
        assert full_card.home_team.secondary_color == "#111111"
        assert full_card.home_team.logo_url == "https://example.com/sadd.png"
        assert full_card.away_team.primary_color == "#B91C1C"
        assert full_card.stats.shots_home == 14
        assert full_card.stats.shots_away == 9
        assert full_card.stats.shots_on_target_home == 6
        assert full_card.stats.shots_on_target_away == 3
        assert full_card.stats.possession_home == 57.4
        assert full_card.stats.possession_away == 42.6

        bare_card = by_id["m_bare"]
        assert bare_card.stats.shots_home is None
        assert bare_card.stats.shots_away is None
        assert bare_card.stats.shots_on_target_home is None
        assert bare_card.stats.shots_on_target_away is None
        assert bare_card.stats.possession_home is None
        assert bare_card.stats.possession_away is None


# ---------------------------------------------------------------------------
# 2. Poisson xPTS calculation tests
# ---------------------------------------------------------------------------


class TestPoisson:
    def test_symmetry(self) -> None:
        res = compute_poisson_match_probabilities(1.25, 1.25)
        assert res is not None
        assert math.isclose(res.win_prob_home, res.win_prob_away, abs_tol=1e-12)
        assert math.isclose(res.xpts_home, res.xpts_away, abs_tol=1e-12)
        assert math.isclose(res.win_prob_home + res.draw_prob + res.win_prob_away, 1.0, abs_tol=1e-12)
        assert math.isclose(res.xpts_home + res.xpts_away, 3.0 - res.draw_prob, abs_tol=1e-12)

    def test_zero_zero(self) -> None:
        res = compute_poisson_match_probabilities(0.0, 0.0)
        assert res is not None
        assert res.draw_prob == 1.0
        assert res.win_prob_home == 0.0
        assert res.win_prob_away == 0.0
        assert res.xpts_home == 1.0
        assert res.xpts_away == 1.0

    def test_asymmetric_with_zero(self) -> None:
        res = compute_poisson_match_probabilities(2.0, 0.0)
        assert res is not None
        expected_draw = math.exp(-2.0)
        expected_home = 1.0 - expected_draw
        assert res.win_prob_away == 0.0
        assert math.isclose(res.draw_prob, expected_draw, abs_tol=1e-12)
        assert math.isclose(res.win_prob_home, expected_home, abs_tol=1e-12)

    def test_matches_independent_factorial_formula(self) -> None:
        res = compute_poisson_match_probabilities(1.5, 1.0)
        assert res is not None
        p_h, p_d, p_a = _independent_poisson(1.5, 1.0)
        assert math.isclose(res.win_prob_home, p_h, abs_tol=1e-10)
        assert math.isclose(res.draw_prob, p_d, abs_tol=1e-10)
        assert math.isclose(res.win_prob_away, p_a, abs_tol=1e-10)
        assert math.isclose(res.xpts_home, 3.0 * p_h + p_d, abs_tol=1e-10)
        assert math.isclose(res.xpts_away, 3.0 * p_a + p_d, abs_tol=1e-10)

    def test_high_xg_sums_to_one(self) -> None:
        res = compute_poisson_match_probabilities(5.5, 4.2)
        assert res is not None
        assert math.isclose(res.win_prob_home + res.draw_prob + res.win_prob_away, 1.0, abs_tol=1e-12)

    @pytest.mark.parametrize(
        ("xg_h", "xg_a"),
        [(None, 1.2), (1.2, None), (None, None)],
    )
    def test_null_xg_returns_none(self, xg_h: float | None, xg_a: float | None) -> None:
        assert compute_poisson_match_probabilities(xg_h, xg_a) is None


# ---------------------------------------------------------------------------
# 3. Null-xG match handling tests (standings + matches)
# ---------------------------------------------------------------------------


class TestNullXgMatches:
    def test_club_with_only_null_xg_match(self) -> None:
        c1, c2 = TWELVE_CLUBS[0], TWELVE_CLUBS[1]
        r1 = RoundFile(
            round_number=1,
            matches=[
                _base_match("m1", 1, c1, c2, home_goals=3, away_goals=1, xg_home=None, xg_away=None)
            ],
        )

        standings = build_standings([r1], generated_at=FIXED_TS)
        matches = build_matches([r1], generated_at=FIXED_TS)

        assert standings.matches_finished == 1
        assert standings.matches_with_xg == 0

        by_id = {row.club_id: row for row in standings.standings}
        row1 = by_id[c1.id]
        assert row1.played == 1
        assert row1.points == 3
        assert row1.goals_for == 3
        assert row1.goals_against == 1
        assert row1.xg_matches_played == 0
        assert row1.xg_coverage_complete is False
        assert row1.xg_for is None
        assert row1.xg_against is None
        assert row1.xg_diff is None
        assert row1.xpts is None
        assert row1.points_minus_xpts is None
        assert row1.attack_goals_minus_xg is None
        assert row1.defense_goals_minus_xg is None
        assert row1.expected_rank is None
        assert row1.rank_diff is None

        card = matches.matches[0]
        assert card.xg.available is False
        assert card.xg.home is None
        assert card.xg.away is None
        assert card.xg.diff_home is None
        assert card.xg.goals_minus_xg_home is None
        assert card.xg.goals_minus_xg_away is None
        assert card.expected_outcome is None

    def test_mixed_xg_and_null_xg_is_apples_to_apples(self) -> None:
        c1, c2, c3 = TWELVE_CLUBS[0], TWELVE_CLUBS[1], TWELVE_CLUBS[2]
        r1 = RoundFile(
            round_number=1,
            matches=[
                _base_match("m1", 1, c1, c2, home_goals=2, away_goals=1, xg_home=1.5, xg_away=1.0, day=1),
            ],
        )
        r2 = RoundFile(
            round_number=2,
            matches=[
                _base_match("m2", 2, c1, c3, home_goals=4, away_goals=0, xg_home=None, xg_away=None, day=8),
            ],
        )

        standings = build_standings([r1, r2], generated_at=FIXED_TS)
        by_id = {row.club_id: row for row in standings.standings}
        row1 = by_id[c1.id]

        expected_m1 = compute_poisson_match_probabilities(1.5, 1.0)
        assert expected_m1 is not None

        assert row1.played == 2
        assert row1.points == 6
        assert row1.goals_for == 6
        assert row1.goals_against == 1
        assert row1.xg_matches_played == 1
        assert row1.xg_coverage_complete is False
        assert row1.xg_for == 1.5
        assert row1.xg_against == 1.0
        # Deltas must only compare the 1 match with xG (2 GF - 1.5 xG, 1 GA - 1.0 xGA, 3 pts - xPTS).
        assert row1.attack_goals_minus_xg == 0.5
        assert row1.defense_goals_minus_xg == 0.0
        assert row1.xpts == round(expected_m1.xpts_home, 2)
        assert row1.points_minus_xpts == round(3.0 - expected_m1.xpts_home, 2)

        row3 = by_id[c3.id]
        assert row3.xg_matches_played == 0
        assert row3.xpts is None
        assert row3.expected_rank is None


# ---------------------------------------------------------------------------
# 4. 15-minute goal interval tests
# ---------------------------------------------------------------------------


class TestGoalIntervals:
    @pytest.mark.parametrize(
        ("minute", "extra", "half", "expected"),
        [
            (1, None, None, "0-15"),
            (15, None, None, "0-15"),
            (16, None, None, "16-30"),
            (30, None, None, "16-30"),
            (31, None, None, "31-45+"),
            (45, None, None, "31-45+"),
            (45, 3, 1, "31-45+"),
            (47, None, 1, "31-45+"),
            (46, None, None, "46-60"),
            (60, None, None, "46-60"),
            (61, None, None, "61-75"),
            (75, None, None, "61-75"),
            (76, None, None, "76-90+"),
            (90, None, None, "76-90+"),
            (90, 6, 2, "76-90+"),
            (94, None, None, "76-90+"),
        ],
    )
    def test_interval_boundaries(
        self, minute: int, extra: int | None, half: int | None, expected: str
    ) -> None:
        assert get_time_interval(minute, extra, half) == expected

    def test_display_minute_format(self) -> None:
        assert format_display_minute(12) == "12'"
        assert format_display_minute(45, 3) == "45+3'"

    def test_own_goal_credited_to_beneficiary_interval(self) -> None:
        c1, c2 = TWELVE_CLUBS[0], TWELVE_CLUBS[1]
        goals = [
            GoalEvent(minute=12, team_id=c1.id, scorer_name="A"),
            GoalEvent(minute=45, extra_minute=2, half=1, team_id=c1.id, is_own_goal=True),
            GoalEvent(minute=88, team_id=c2.id, scorer_name="B"),
        ]
        r1 = RoundFile(
            round_number=1,
            matches=[_base_match("m1", 1, c1, c2, home_goals=2, away_goals=1, goals=goals)],
        )

        clubs = build_clubs([r1], generated_at=FIXED_TS)
        by_id = {c.club_id: c for c in clubs.clubs}

        assert tuple(b.interval for b in by_id[c1.id].goal_intervals) == TIME_INTERVALS
        c1_buckets = {b.interval: b for b in by_id[c1.id].goal_intervals}
        c2_buckets = {b.interval: b for b in by_id[c2.id].goal_intervals}

        assert c1_buckets["0-15"].goals_for == 1
        assert c1_buckets["31-45+"].goals_for == 1
        assert c1_buckets["76-90+"].goals_against == 1
        assert c1_buckets["76-90+"].net == -1

        assert c2_buckets["0-15"].goals_against == 1
        assert c2_buckets["31-45+"].goals_against == 1
        assert c2_buckets["76-90+"].goals_for == 1


# ---------------------------------------------------------------------------
# 5. QFA 2026-2027 quota tests
# ---------------------------------------------------------------------------


class TestQfaQuota:
    def test_multi_match_aggregation_and_shares(self) -> None:
        c1, c2 = TWELVE_CLUBS[0], TWELVE_CLUBS[1]
        r1_players = [
            PlayerAppearance(
                player_id="f1", name="Foreign 1", team_id=c1.id, category=PlayerCategory.FOREIGN,
                minutes_played=90, started=True, goals=1, assists=0,
            ),
            PlayerAppearance(
                player_id="t1", name="Talented 1", team_id=c1.id, category=PlayerCategory.TALENTED,
                minutes_played=60, started=True, goals=0, assists=1,
            ),
            PlayerAppearance(
                player_id="l1", name="Local 1", team_id=c1.id, category=PlayerCategory.LOCAL,
                minutes_played=90, started=True, goals=0, assists=0,
            ),
            PlayerAppearance(
                player_id="l2", name="Local 2", team_id=c1.id, category=PlayerCategory.LOCAL,
                minutes_played=60, started=False, goals=0, assists=0,
            ),
        ]
        r2_players = [
            PlayerAppearance(
                player_id="f1", name="Foreign 1", team_id=c1.id, category=PlayerCategory.FOREIGN,
                minutes_played=90, started=True, goals=1, assists=1,
            ),
            PlayerAppearance(
                player_id="f2", name="Foreign 2", team_id=c1.id, category=PlayerCategory.FOREIGN,
                minutes_played=30, started=False, goals=0, assists=0,
            ),
            PlayerAppearance(
                player_id="f3", name="Foreign Unused", team_id=c1.id, category=PlayerCategory.FOREIGN,
                minutes_played=0, started=False, goals=0, assists=0,
            ),
            PlayerAppearance(
                player_id="t1", name="Talented 1", team_id=c1.id, category=PlayerCategory.TALENTED,
                minutes_played=90, started=True, goals=0, assists=0,
            ),
            PlayerAppearance(
                player_id="l1", name="Local 1", team_id=c1.id, category=PlayerCategory.LOCAL,
                minutes_played=90, started=True, goals=1, assists=0,
            ),
        ]

        r1 = RoundFile(round_number=1, matches=[_base_match("m1", 1, c1, c2, players=r1_players, day=1)])
        r2 = RoundFile(round_number=2, matches=[_base_match("m2", 2, c1, c2, players=r2_players, day=8)])

        clubs = build_clubs([r1, r2], generated_at=FIXED_TS)
        assert clubs.qfa_quota_rule.max_foreign == 5
        assert clubs.qfa_quota_rule.max_talented == 2

        by_id = {c.club_id: c for c in clubs.clubs}
        q1 = by_id[c1.id].qfa_quota

        assert q1.matches_with_lineups == 2
        # foreign: 90 + 90 + 30 = 210, talented: 60 + 90 = 150, local: 90 + 60 + 90 = 240 -> total = 600
        assert q1.total_minutes == 600
        # foreign G+A: (1+0)+(1+1)=3, talented: (0+1)+0=1, local: 0+(1+0)=1 -> total = 5
        assert q1.total_goal_involvements == 5

        assert q1.by_category["foreign"].unique_players == 2  # f3 played 0 min
        assert q1.by_category["foreign"].appearances == 3
        assert q1.by_category["foreign"].minutes_share_pct == 35.0
        assert q1.by_category["foreign"].goal_involvements_share_pct == 60.0

        ft = q1.quota_group_vs_local.foreign_plus_talented
        loc = q1.quota_group_vs_local.local
        assert ft.unique_players == 3
        assert ft.minutes_played == 360
        assert ft.minutes_share_pct == 60.0
        assert ft.goal_involvements == 4
        assert ft.goal_involvements_share_pct == 80.0
        assert loc.minutes_played == 240
        assert loc.minutes_share_pct == 40.0
        assert loc.goal_involvements == 1
        assert loc.goal_involvements_share_pct == 20.0

        assert q1.quota_usage.max_foreign_in_match == 2
        assert q1.quota_usage.max_talented_in_match == 1
        assert q1.quota_usage.max_foreign_starters_in_match == 1
        assert q1.quota_usage.max_talented_starters_in_match == 1

        # Opponent had no lineup entries -> shares must be None (no division by zero).
        q2 = by_id[c2.id].qfa_quota
        assert q2.matches_with_lineups == 0
        assert q2.by_category["local"].minutes_share_pct is None
        assert q2.by_category["local"].goal_involvements_share_pct is None
        assert q2.quota_usage.max_foreign_in_match is None
        assert q2.quota_usage.max_talented_in_match is None
        assert q2.quota_usage.max_foreign_starters_in_match is None
        assert q2.quota_usage.max_talented_starters_in_match is None


# ---------------------------------------------------------------------------
# 6. Player season stats & club bench/game-state tests
# ---------------------------------------------------------------------------


class TestPlayers:
    def test_multi_match_aggregation_starts_subs_and_per_90(self) -> None:
        c1, c2 = TWELVE_CLUBS[0], TWELVE_CLUBS[1]
        r1 = RoundFile(
            round_number=1,
            matches=[
                _base_match(
                    "m1",
                    1,
                    c1,
                    c2,
                    players=[
                        PlayerAppearance(
                            player_id="p_star",
                            name="Star Player",
                            team_id=c1.id,
                            category=PlayerCategory.FOREIGN,
                            minutes_played=90,
                            started=True,
                            goals=1,
                            assists=0,
                        ),
                        PlayerAppearance(
                            player_id="p_sub89",
                            name="Sub Under 90",
                            team_id=c1.id,
                            category=PlayerCategory.TALENTED,
                            minutes_played=89,
                            started=False,
                            goals=1,
                            assists=1,
                        ),
                        PlayerAppearance(
                            player_id="p_unused",
                            name="Unused Sub",
                            team_id=c1.id,
                            category=PlayerCategory.LOCAL,
                            minutes_played=0,
                            started=False,
                            goals=0,
                            assists=0,
                        ),
                    ],
                    day=1,
                )
            ],
        )
        r2 = RoundFile(
            round_number=2,
            matches=[
                _base_match(
                    "m2",
                    2,
                    c2,
                    c1,
                    players=[
                        PlayerAppearance(
                            player_id="p_star",
                            name="Star Player",
                            team_id=c1.id,
                            category=PlayerCategory.FOREIGN,
                            minutes_played=45,
                            started=False,
                            goals=1,
                            assists=2,
                        ),
                        PlayerAppearance(
                            player_id="p_exact90",
                            name="Exact 90",
                            team_id=c2.id,
                            category=PlayerCategory.LOCAL,
                            minutes_played=90,
                            started=True,
                            goals=0,
                            assists=1,
                        ),
                        PlayerAppearance(
                            player_id="p_unused",
                            name="Unused Sub",
                            team_id=c1.id,
                            category=PlayerCategory.LOCAL,
                            minutes_played=0,
                            started=False,
                            goals=0,
                            assists=0,
                        ),
                    ],
                    day=8,
                )
            ],
        )
        r3 = RoundFile(
            round_number=3,
            matches=[
                _base_match(
                    "m3_sched",
                    3,
                    c1,
                    c2,
                    home_goals=None,
                    away_goals=None,
                    xg_home=None,
                    xg_away=None,
                    status=MatchStatus.SCHEDULED,
                    players=[
                        PlayerAppearance(
                            player_id="p_star",
                            name="Star Player",
                            team_id=c1.id,
                            category=PlayerCategory.FOREIGN,
                            minutes_played=90,
                            started=True,
                            goals=3,
                            assists=0,
                        ),
                    ],
                    day=15,
                )
            ],
        )

        out = build_players([r1, r2, r3], generated_at=FIXED_TS)
        assert out.players_count == 3
        by_id = {p.player_id: p for p in out.players}
        assert "p_unused" not in by_id

        star = by_id["p_star"]
        assert star.name == "Star Player"
        assert star.club_id == c1.id
        assert star.club_name == c1.name
        assert star.category == PlayerCategory.FOREIGN
        assert star.matches_played == 2
        assert star.starts == 1
        assert star.sub_appearances == 1
        assert star.minutes_played == 135
        assert star.goals == 2
        assert star.assists == 2
        assert star.goal_involvements == 4
        assert star.goals_per_90 == round(2 * 90.0 / 135, 2)
        assert star.assists_per_90 == round(2 * 90.0 / 135, 2)
        assert star.gi_per_90 == round(4 * 90.0 / 135, 2)
        assert star.sub_goals == 1
        assert star.sub_assists == 2
        assert star.sub_goal_involvements == 3

        sub89 = by_id["p_sub89"]
        assert sub89.minutes_played == 89
        assert sub89.goals_per_90 is None
        assert sub89.assists_per_90 is None
        assert sub89.gi_per_90 is None
        assert sub89.sub_appearances == 1
        assert sub89.sub_goal_involvements == 2

        exact90 = by_id["p_exact90"]
        assert exact90.minutes_played == 90
        assert exact90.goals_per_90 == 0.0
        assert exact90.assists_per_90 == 1.0
        assert exact90.gi_per_90 == 1.0
        assert exact90.sub_appearances == 0
        assert exact90.sub_goal_involvements == 0

    def test_zero_minute_appearance_does_not_inflate_active_player_counts(self) -> None:
        c1, c2 = TWELVE_CLUBS[0], TWELVE_CLUBS[1]
        r1 = RoundFile(
            round_number=1,
            matches=[
                _base_match(
                    "m1",
                    1,
                    c1,
                    c2,
                    players=[
                        PlayerAppearance(
                            player_id="p1",
                            name="Mixed Player",
                            team_id=c1.id,
                            category=PlayerCategory.LOCAL,
                            minutes_played=30,
                            started=False,
                            goals=1,
                            assists=0,
                        )
                    ],
                    day=1,
                )
            ],
        )
        r2 = RoundFile(
            round_number=2,
            matches=[
                _base_match(
                    "m2",
                    2,
                    c1,
                    c2,
                    players=[
                        PlayerAppearance(
                            player_id="p1",
                            name="Mixed Player",
                            team_id=c1.id,
                            category=PlayerCategory.LOCAL,
                            minutes_played=0,
                            started=False,
                            goals=0,
                            assists=0,
                        )
                    ],
                    day=8,
                )
            ],
        )

        out = build_players([r1, r2], generated_at=FIXED_TS)
        assert out.players_count == 1
        p = out.players[0]
        assert p.matches_played == 1
        assert p.sub_appearances == 1
        assert p.minutes_played == 30
        assert p.gi_per_90 is None


class TestClubBenchImpactAndGameState:
    def test_bench_impact_and_game_state_edge_cases(self) -> None:
        c1, c2, c3, c4 = TWELVE_CLUBS[0], TWELVE_CLUBS[1], TWELVE_CLUBS[2], TWELVE_CLUBS[3]

        # m1: c1 scores first in stoppage time (45+2') unsorted after 46' -> c1 wins 2-1 (c1: 3 pts, c2: 0 pts).
        m1 = _base_match(
            "m1",
            1,
            c1,
            c2,
            home_goals=2,
            away_goals=1,
            goals=[
                GoalEvent(minute=46, half=2, team_id=c2.id),
                GoalEvent(minute=45, extra_minute=2, half=1, team_id=c1.id),
                GoalEvent(minute=80, half=2, team_id=c1.id),
            ],
            players=[
                PlayerAppearance(
                    player_id="s1", name="Starter", team_id=c1.id, category=PlayerCategory.LOCAL,
                    minutes_played=90, started=True, goals=1, assists=0,
                ),
                PlayerAppearance(
                    player_id="b1", name="Super Sub", team_id=c1.id, category=PlayerCategory.FOREIGN,
                    minutes_played=25, started=False, goals=1, assists=1,
                ),
                PlayerAppearance(
                    player_id="b0", name="Unused Sub", team_id=c1.id, category=PlayerCategory.LOCAL,
                    minutes_played=0, started=False, goals=0, assists=0,
                ),
            ],
            day=1,
        )

        # m2: c2 scores first via regular goal at 45' (unsorted after 45+2' for c1), then c1 comes back 2-1.
        # c2 scored first -> 0 pts; c1 conceded first -> 3 pts.
        m2 = _base_match(
            "m2",
            2,
            c1,
            c2,
            home_goals=2,
            away_goals=1,
            goals=[
                GoalEvent(minute=45, extra_minute=2, half=1, team_id=c1.id),
                GoalEvent(minute=45, extra_minute=None, half=1, team_id=c2.id),
                GoalEvent(minute=70, half=2, team_id=c1.id),
            ],
            players=[
                PlayerAppearance(
                    player_id="b2", name="Sub 2", team_id=c1.id, category=PlayerCategory.TALENTED,
                    minutes_played=15, started=False, goals=0, assists=1,
                ),
            ],
            day=8,
        )

        # m3: c1 vs c3 ends 1-1; earliest goal is own goal credited to c3 -> c3 scored first (1 pt), c1 conceded first (1 pt).
        m3 = _base_match(
            "m3",
            3,
            c1,
            c3,
            home_goals=1,
            away_goals=1,
            goals=[
                GoalEvent(minute=60, half=2, team_id=c1.id),
                GoalEvent(minute=12, half=1, team_id=c3.id, is_own_goal=True),
            ],
            day=15,
        )

        # m4: 0-0 draw -> must NOT count in game_state.
        m4 = _base_match("m4", 4, c3, c4, home_goals=0, away_goals=0, goals=[], day=20)

        # m5: finished match missing goal events -> must NOT count in game_state.
        m5 = _base_match("m5", 5, c3, c4, home_goals=2, away_goals=0, goals=[], day=25)

        clubs = build_clubs(
            [
                RoundFile(round_number=1, matches=[m1]),
                RoundFile(round_number=2, matches=[m2]),
                RoundFile(round_number=3, matches=[m3]),
                RoundFile(round_number=4, matches=[m4]),
                RoundFile(round_number=5, matches=[m5]),
            ],
            generated_at=FIXED_TS,
        )
        by_id = {c.club_id: c for c in clubs.clubs}

        c1_profile = by_id[c1.id]
        assert c1_profile.bench_impact.bench_appearances == 2
        assert c1_profile.bench_impact.bench_goals == 1
        assert c1_profile.bench_impact.bench_assists == 2
        assert c1_profile.bench_impact.bench_goal_involvements == 3

        assert c1_profile.game_state.matches_scored_first == 1
        assert c1_profile.game_state.points_after_scoring_first == 3
        assert c1_profile.game_state.matches_conceded_first == 2
        assert c1_profile.game_state.points_after_conceding_first == 4

        c2_profile = by_id[c2.id]
        assert c2_profile.bench_impact.bench_appearances == 0
        assert c2_profile.bench_impact.bench_goal_involvements == 0
        assert c2_profile.game_state.matches_scored_first == 1
        assert c2_profile.game_state.points_after_scoring_first == 0
        assert c2_profile.game_state.matches_conceded_first == 1
        assert c2_profile.game_state.points_after_conceding_first == 0

        c3_profile = by_id[c3.id]
        assert c3_profile.game_state.matches_scored_first == 1
        assert c3_profile.game_state.points_after_scoring_first == 1
        assert c3_profile.game_state.matches_conceded_first == 0
        assert c3_profile.game_state.points_after_conceding_first == 0

        c4_profile = by_id[c4.id]
        assert c4_profile.game_state.matches_scored_first == 0
        assert c4_profile.game_state.matches_conceded_first == 0

    def test_club_profile_backward_compatible_without_new_fields(self) -> None:
        c1, c2 = TWELVE_CLUBS[0], TWELVE_CLUBS[1]
        clubs = build_clubs(
            [RoundFile(round_number=1, matches=[_base_match("m1", 1, c1, c2)])],
            generated_at=FIXED_TS,
        )
        legacy_payload = clubs.clubs[0].model_dump(mode="json")
        legacy_payload.pop("bench_impact")
        legacy_payload.pop("game_state")

        parsed = ClubProfile.model_validate_json(json.dumps(legacy_payload))
        assert parsed.bench_impact.bench_appearances == 0
        assert parsed.bench_impact.bench_goals == 0
        assert parsed.bench_impact.bench_assists == 0
        assert parsed.bench_impact.bench_goal_involvements == 0
        assert parsed.game_state.matches_scored_first == 0
        assert parsed.game_state.points_after_scoring_first == 0
        assert parsed.game_state.matches_conceded_first == 0
        assert parsed.game_state.points_after_conceding_first == 0


# ---------------------------------------------------------------------------
# 7. Full 12-club multi-round end-to-end & CLI tests
# ---------------------------------------------------------------------------


class TestEndToEnd:
    def test_twelve_clubs_numeric_round_order_and_utf8(self, tmp_path: Path) -> None:
        raw_dir = tmp_path / "raw"
        out_dir = tmp_path / "out"

        # Round 1: 6 matches covering all 12 clubs. Match 0 has null xG.
        r1_matches = []
        for i in range(6):
            home, away = TWELVE_CLUBS[2 * i], TWELVE_CLUBS[2 * i + 1]
            xg_h = None if i == 0 else (2.2 if i == 1 else 1.1)
            xg_a = None if i == 0 else (0.5 if i == 1 else 1.3)
            goals = [
                GoalEvent(minute=10, team_id=home.id),
                GoalEvent(minute=55, team_id=away.id),
            ]
            r1_matches.append(
                _base_match(
                    f"r1_m{i+1}",
                    1,
                    home,
                    away,
                    home_goals=1,
                    away_goals=1,
                    xg_home=xg_h,
                    xg_away=xg_a,
                    goals=goals,
                    players=[
                        PlayerAppearance(
                            player_id=f"p_{i}",
                            name=f"Player {i}",
                            team_id=home.id,
                            category=PlayerCategory.LOCAL,
                            minutes_played=90,
                            started=True,
                            goals=1 if i == 0 else 0,
                            assists=0,
                        )
                    ] if i == 0 else [],
                    day=1,
                )
            )

        # Round 2: club_03 beats club_01 despite lower xG (tests real vs expected rank divergence).
        r2_matches = [
            _base_match(
                "r2_m1",
                2,
                TWELVE_CLUBS[2],
                TWELVE_CLUBS[0],
                home_goals=1,
                away_goals=0,
                xg_home=0.4,
                xg_away=2.6,
                goals=[GoalEvent(minute=78, team_id=TWELVE_CLUBS[2].id)],
                day=8,
            )
        ]

        # Round 10: scheduled match (verifies numeric sort: 1, 2, 10 rather than 1, 10, 2).
        r10_matches = [
            _base_match(
                "r10_m1",
                10,
                TWELVE_CLUBS[0],
                TWELVE_CLUBS[1],
                home_goals=None,
                away_goals=None,
                xg_home=None,
                xg_away=None,
                status=MatchStatus.SCHEDULED,
                day=25,
            )
        ]

        _write_round(raw_dir, "round_10.json", RoundFile(round_number=10, matches=r10_matches))
        _write_round(raw_dir, "round_02.json", RoundFile(round_number=2, matches=r2_matches))
        _write_round(raw_dir, "round_01.json", RoundFile(round_number=1, matches=r1_matches))

        written = build_all(raw_dir=raw_dir, output_dir=out_dir, generated_at=FIXED_TS)

        standings_raw = written["standings"].read_text(encoding="utf-8")
        clubs_raw = written["clubs"].read_text(encoding="utf-8")
        matches_raw = written["matches"].read_text(encoding="utf-8")
        players_raw = written["players"].read_text(encoding="utf-8")

        # Arabic names must be preserved verbatim (not \uXXXX escaped).
        assert "نادي 01" in standings_raw
        assert "نادي 01" in clubs_raw
        assert "ملعب الاختبار" in matches_raw
        assert "نادي 01" in players_raw

        standings = StandingsOutput.model_validate_json(standings_raw)
        clubs = ClubsOutput.model_validate_json(clubs_raw)
        matches = MatchesOutput.model_validate_json(matches_raw)
        players = PlayersOutput.model_validate_json(players_raw)

        assert standings.rounds_processed == 3
        assert standings.clubs_count == 12
        assert standings.matches_finished == 7
        assert standings.matches_with_xg == 6
        assert clubs.clubs_count == 12
        assert players.players_count == 1
        assert players.players[0].player_id == "p_0"
        assert players.players[0].club_name.ar == "نادي 01"

        # Verify numeric round ordering in matches.json.
        assert [m.round_number for m in matches.matches] == [1, 1, 1, 1, 1, 1, 2, 10]
        assert matches.matches[-1].status == MatchStatus.SCHEDULED
        assert matches.matches[-1].score.winner is None
        assert matches.matches[0].xg.available is False

        # club_02 only played r1_m1 which had null xG.
        by_id = {r.club_id: r for r in standings.standings}
        assert by_id["club_02"].xg_matches_played == 0
        assert by_id["club_02"].xpts is None
        assert by_id["club_02"].expected_rank is None
        # club_01 played r1_m1 (null xG) and r2_m1 (high xG 2.6) -> xPTS > 0 despite 1 real point.
        assert by_id["club_01"].points == 1
        assert by_id["club_01"].xg_matches_played == 1
        assert by_id["club_01"].xpts is not None and by_id["club_01"].xpts > 2.0

    def test_empty_raw_dir_produces_valid_empty_outputs(
        self, tmp_path: Path, capsys: pytest.CaptureFixture[str]
    ) -> None:
        empty_raw = tmp_path / "does_not_exist"
        out_dir = tmp_path / "out"

        rc = main(["--raw-dir", str(empty_raw), "--output-dir", str(out_dir)])
        assert rc == 0

        captured = capsys.readouterr()
        assert "Warning: no round_*.json files found" in captured.err

        standings = StandingsOutput.model_validate_json((out_dir / "standings.json").read_text(encoding="utf-8"))
        clubs = ClubsOutput.model_validate_json((out_dir / "clubs.json").read_text(encoding="utf-8"))
        matches = MatchesOutput.model_validate_json((out_dir / "matches.json").read_text(encoding="utf-8"))
        players = PlayersOutput.model_validate_json((out_dir / "players.json").read_text(encoding="utf-8"))

        assert standings.clubs_count == 0
        assert standings.standings == []
        assert clubs.clubs_count == 0
        assert clubs.clubs == []
        assert matches.matches_count == 0
        assert matches.matches == []
        assert players.players_count == 0
        assert players.players == []


# ---------------------------------------------------------------------------
# 8. Calibrated xG model & enriched player metrics
# ---------------------------------------------------------------------------


class TestCalibratedXgModelAndEnrichedPlayers:
    def test_estimate_team_xg_full_fallback_and_clamping(self) -> None:
        # 1 penalty (0.76) + 2 non-pen big chances (0.72) + 5 other inside (0.45) + 4 outside (0.12) = 2.05
        assert (
            estimate_team_xg(
                shots_inside_box=8,
                shots_outside_box=4,
                big_chances=3,
                penalties=1,
            )
            == 2.05
        )
        # Clamping when penalties > big_chances and big_chances > shots_inside_box
        # 2 penalties (1.52) + 0 non-pen big + 0 other inside + 2 outside (0.06) = 1.58
        assert (
            estimate_team_xg(
                shots_inside_box=1,
                shots_outside_box=2,
                big_chances=1,
                penalties=2,
            )
            == 1.58
        )
        # Fallback without big_chances: 10 * 0.13 + 5 * 0.03 = 1.45
        assert (
            estimate_team_xg(
                shots_inside_box=10,
                shots_outside_box=5,
                big_chances=None,
                penalties=1,
            )
            == 1.45
        )
        # Missing shot location counts -> None
        assert (
            estimate_team_xg(
                shots_inside_box=10,
                shots_outside_box=None,
                big_chances=2,
            )
            is None
        )

    def test_resolve_match_xg_prefers_provider_and_propagates_model_source(self) -> None:
        c1, c2, c3 = TWELVE_CLUBS[0], TWELVE_CLUBS[1], TWELVE_CLUBS[2]
        m_model = MatchInput(
            match_id="m_model",
            round_number=1,
            kickoff_utc=FIXED_TS,
            status=MatchStatus.FINISHED,
            home_team=c1,
            away_team=c2,
            home_goals=2,
            away_goals=1,
            xg_home=None,
            xg_away=None,
            big_chances_home=3,
            big_chances_away=1,
            big_chances_missed_home=1,
            big_chances_missed_away=0,
            shots_inside_box_home=8,
            shots_inside_box_away=5,
            shots_outside_box_home=4,
            shots_outside_box_away=3,
            passes_final_third_home=62,
            passes_final_third_away=41,
            key_passes_home=10,
            key_passes_away=6,
            formation_home="4-2-3-1",
            formation_away="4-3-3",
            goals=[
                GoalEvent(minute=12, team_id=c1.id, is_penalty=True),
                GoalEvent(minute=55, team_id=c1.id),
                GoalEvent(minute=70, team_id=c2.id),
            ],
        )
        m_provider = MatchInput(
            match_id="m_prov",
            round_number=2,
            kickoff_utc=FIXED_TS,
            status=MatchStatus.FINISHED,
            home_team=c1,
            away_team=c3,
            home_goals=1,
            away_goals=0,
            xg_home=1.75,
            xg_away=0.65,
            big_chances_home=4,
            big_chances_away=1,
            shots_inside_box_home=9,
            shots_inside_box_away=3,
            shots_outside_box_home=2,
            shots_outside_box_away=4,
        )

        xh, xa, src = resolve_match_xg(m_model)
        assert (xh, xa, src) == (2.05, 0.81, "model")

        pxh, pxa, psrc = resolve_match_xg(m_provider)
        assert (pxh, pxa, psrc) == (1.75, 0.65, "provider")

        # Pure model round -> xg_source == "model" everywhere
        r_model = RoundFile(round_number=1, matches=[m_model])
        st_m = build_standings([r_model], generated_at=FIXED_TS)
        cl_m = build_clubs([r_model], standings=st_m, generated_at=FIXED_TS)
        mt_m = build_matches([r_model], generated_at=FIXED_TS)

        assert st_m.matches_with_xg == 1
        assert st_m.xg_source == "model"
        assert cl_m.xg_source == "model"
        assert mt_m.xg_source == "model"
        by_id = {r.club_id: r for r in st_m.standings}
        assert by_id[c1.id].xg_source == "model"
        assert by_id[c1.id].xg_for == 2.05
        assert by_id[c1.id].expected_rank == 1
        assert by_id[c1.id].xpts is not None
        assert by_id[c1.id].points_minus_xpts is not None
        assert by_id[c1.id].attack_goals_minus_xg == -0.05

        card = mt_m.matches[0]
        assert card.xg.available is True
        assert card.xg.xg_source == "model"
        assert card.xg.home == 2.05 and card.xg.away == 0.81
        assert card.formation_home == "4-2-3-1"
        assert card.formation_away == "4-3-3"
        assert card.stats.big_chances_home == 3
        assert card.stats.big_chances_missed_home == 1
        assert card.stats.shots_inside_box_home == 8
        assert card.stats.shots_outside_box_away == 3
        assert card.stats.passes_final_third_home == 62
        assert card.stats.key_passes_away == 6

        # Combined provider + model -> "mixed" at league level and for c1, pure for c2/c3
        r_prov = RoundFile(round_number=2, matches=[m_provider])
        st_mix = build_standings([r_model, r_prov], generated_at=FIXED_TS)
        assert st_mix.xg_source == "mixed"
        mix_by_id = {r.club_id: r for r in st_mix.standings}
        assert mix_by_id[c1.id].xg_source == "mixed"
        assert mix_by_id[c2.id].xg_source == "model"
        assert mix_by_id[c3.id].xg_source == "provider"

    def test_players_avg_rating_and_per_90_metrics(self) -> None:
        c1, c2 = TWELVE_CLUBS[0], TWELVE_CLUBS[1]
        r1 = RoundFile(
            round_number=1,
            matches=[
                _base_match(
                    "m1",
                    1,
                    c1,
                    c2,
                    players=[
                        PlayerAppearance(
                            player_id="p_reg",
                            name="Regular Mid",
                            team_id=c1.id,
                            category=PlayerCategory.LOCAL,
                            minutes_played=90,
                            started=True,
                            rating=7.2,
                            key_passes=3,
                            tackles=2,
                        ),
                        PlayerAppearance(
                            player_id="p_short",
                            name="Short Cameo",
                            team_id=c1.id,
                            category=PlayerCategory.TALENTED,
                            minutes_played=60,
                            started=False,
                            rating=6.8,
                            key_passes=2,
                            tackles=1,
                        ),
                        PlayerAppearance(
                            player_id="p_nostats",
                            name="Legacy Entry",
                            team_id=c2.id,
                            category=PlayerCategory.FOREIGN,
                            minutes_played=90,
                            started=True,
                        ),
                    ],
                )
            ],
        )
        r2 = RoundFile(
            round_number=2,
            matches=[
                _base_match(
                    "m2",
                    2,
                    c2,
                    c1,
                    players=[
                        PlayerAppearance(
                            player_id="p_reg",
                            name="Regular Mid",
                            team_id=c1.id,
                            category=PlayerCategory.LOCAL,
                            minutes_played=90,
                            started=True,
                            rating=8.0,
                            key_passes=1,
                            tackles=4,
                        ),
                    ],
                )
            ],
        )
        out = build_players([r1, r2], generated_at=FIXED_TS)
        by_id = {p.player_id: p for p in out.players}

        reg = by_id["p_reg"]
        assert reg.avg_rating == 7.6
        assert reg.key_passes_per_90 == 2.0
        assert reg.tackles_per_90 == 3.0

        short = by_id["p_short"]
        assert short.avg_rating == 6.8
        assert short.key_passes_per_90 is None
        assert short.tackles_per_90 is None

        legacy = by_id["p_nostats"]
        assert legacy.avg_rating is None
        assert legacy.key_passes_per_90 is None
        assert legacy.tackles_per_90 is None

    def test_per_90_key_passes_and_tackles_use_covered_minutes_only(self) -> None:
        c1, c2 = TWELVE_CLUBS[0], TWELVE_CLUBS[1]
        r1 = RoundFile(
            round_number=1,
            matches=[
                _base_match(
                    "m1",
                    1,
                    c1,
                    c2,
                    players=[
                        PlayerAppearance(
                            player_id="p_partial",
                            name="Partial Coverage",
                            team_id=c1.id,
                            category=PlayerCategory.LOCAL,
                            minutes_played=90,
                            started=True,
                            key_passes=3,
                            tackles=2,
                        ),
                        PlayerAppearance(
                            player_id="p_under90_cov",
                            name="Under 90 Covered",
                            team_id=c2.id,
                            category=PlayerCategory.LOCAL,
                            minutes_played=60,
                            started=False,
                            tackles=2,
                        ),
                    ],
                )
            ],
        )
        r2 = RoundFile(
            round_number=2,
            matches=[
                _base_match(
                    "m2",
                    2,
                    c2,
                    c1,
                    players=[
                        PlayerAppearance(
                            player_id="p_partial",
                            name="Partial Coverage",
                            team_id=c1.id,
                            category=PlayerCategory.LOCAL,
                            minutes_played=90,
                            started=True,
                            key_passes=1,
                            tackles=None,
                        ),
                        PlayerAppearance(
                            player_id="p_under90_cov",
                            name="Under 90 Covered",
                            team_id=c2.id,
                            category=PlayerCategory.LOCAL,
                            minutes_played=60,
                            started=False,
                            tackles=None,
                        ),
                    ],
                )
            ],
        )
        out = build_players([r1, r2], generated_at=FIXED_TS)
        by_id = {p.player_id: p for p in out.players}

        partial = by_id["p_partial"]
        # key_passes covered in 180 min: (3+1)*90/180 = 2.0
        # tackles covered in 90 min only: 2*90/90 = 2.0 (not 1.0)
        assert partial.key_passes_per_90 == 2.0
        assert partial.tackles_per_90 == 2.0

        under = by_id["p_under90_cov"]
        assert under.minutes_played == 120
        assert under.tackles_per_90 is None


class TestMatchLineups:
    def test_lineups_sorted_best_rating_ties_and_jersey_zero(self) -> None:
        c1, c2 = TWELVE_CLUBS[0], TWELVE_CLUBS[1]
        players = [
            PlayerAppearance(
                player_id="h_fwd",
                name="Home Striker",
                team_id=c1.id,
                category=PlayerCategory.FOREIGN,
                minutes_played=90,
                started=True,
                jersey_number=9,
                position_line=4,
                field_side=50,
                rating=8.4,
                goals=1,
                assists=0,
            ),
            PlayerAppearance(
                player_id="h_gk",
                name="Home Keeper",
                team_id=c1.id,
                category=PlayerCategory.LOCAL,
                minutes_played=90,
                started=True,
                jersey_number=0,
                position_line=1,
                field_side=50,
                rating=6.5,
            ),
            PlayerAppearance(
                player_id="h_sub",
                name="Unused Sub",
                team_id=c1.id,
                category=PlayerCategory.LOCAL,
                minutes_played=15,
                started=False,
                jersey_number=21,
                rating=9.9,
            ),
            PlayerAppearance(
                player_id="a_mid_r",
                name="Away Right",
                team_id=c2.id,
                category=PlayerCategory.TALENTED,
                minutes_played=90,
                started=True,
                jersey_number=8,
                position_line=3,
                field_side=80,
                rating=8.4,
                goals=0,
                assists=1,
            ),
            PlayerAppearance(
                player_id="a_mid_l",
                name="Away Left",
                team_id=c2.id,
                category=PlayerCategory.LOCAL,
                minutes_played=90,
                started=True,
                jersey_number=7,
                position_line=3,
                field_side=20,
                rating=8.4,
                goals=0,
                assists=0,
            ),
        ]
        m = _base_match("m_lu", 1, c1, c2, players=players)
        m.formation_home = "4-2-3-1"
        m.formation_away = "4-4-2"
        out = build_matches([RoundFile(round_number=1, matches=[m])], generated_at=FIXED_TS)
        lu = out.matches[0].lineups
        assert lu is not None
        assert lu.available is True
        assert lu.home is not None and lu.away is not None
        assert lu.home.formation == "4-2-3-1"
        assert [p.player_id for p in lu.home.starters] == ["h_gk", "h_fwd"]
        assert lu.home.starters[0].jersey_number == 0
        assert [p.player_id for p in lu.away.starters] == ["a_mid_l", "a_mid_r"]
        # Both h_fwd (8.4, 1G) and a_mid_r (8.4, 1A) tie on (8.4, 1); a_mid_l has 0 G+A; h_sub is not a starter.
        assert set(lu.best_rating_player_ids) == {"h_fwd", "a_mid_r"}

    def test_lineups_ten_starters_and_empty_lineups(self) -> None:
        c1, c2 = TWELVE_CLUBS[0], TWELVE_CLUBS[1]
        ten_starters = [
            PlayerAppearance(
                player_id=f"a_{i}",
                name=f"Away {i}",
                team_id=c2.id,
                category=PlayerCategory.LOCAL,
                minutes_played=90,
                started=True,
                position_line=1 if i == 0 else 2,
                field_side=i * 10,
                rating=6.5,
            )
            for i in range(10)
        ]
        m_ten = _base_match("m_ten", 1, c1, c2, players=ten_starters)
        m_empty = _base_match("m_empty", 1, c1, c2, players=[])
        out = build_matches([RoundFile(round_number=1, matches=[m_ten, m_empty])], generated_at=FIXED_TS)
        by_id = {m.match_id: m for m in out.matches}

        lu_ten = by_id["m_ten"].lineups
        assert lu_ten is not None and lu_ten.available is True
        assert lu_ten.home is not None and len(lu_ten.home.starters) == 0
        assert lu_ten.away is not None and len(lu_ten.away.starters) == 10

        lu_empty = by_id["m_empty"].lineups
        assert lu_empty is not None and lu_empty.available is False
        assert lu_empty.home is None and lu_empty.away is None
        assert lu_empty.best_rating_player_ids == []


# ---------------------------------------------------------------------------
# 9. Tactical matrix (clubs.json) & own_goals_for
# ---------------------------------------------------------------------------


class TestTacticalMatrixAndOwnGoals:
    def test_per_match_averages_league_averages_own_goals_and_logo_url(self) -> None:
        c1 = ClubRef(
            id="al_alpha",
            name=LocalizedText(ar="ألفا", en="Alpha", fr="Alpha"),
            logo_url="/logos/al_alpha.png",
        )
        c2 = ClubRef(
            id="al_beta",
            name=LocalizedText(ar="بيتا", en="Beta", fr="Beta"),
            logo_url="/logos/al_beta.png",
        )
        c3 = ClubRef(
            id="al_gamma",
            name=LocalizedText(ar="غاما", en="Gamma", fr="Gamma"),
            logo_url="/logos/al_gamma.png",
        )

        # Match 1: c1 vs c2 (full stats, plus 1 own goal benefiting c1).
        m1 = MatchInput(
            match_id="tm1",
            round_number=1,
            kickoff_utc=FIXED_TS,
            home_team=c1,
            away_team=c2,
            home_goals=2,
            away_goals=1,
            xg_home=2.0,
            xg_away=1.0,
            possession_home=60.0,
            possession_away=40.0,
            passes_final_third_home=80,
            passes_final_third_away=40,
            big_chances_home=4,
            big_chances_away=2,
            goals=[
                GoalEvent(minute=10, team_id=c1.id, is_own_goal=True),
                GoalEvent(minute=50, team_id=c1.id),
                GoalEvent(minute=75, team_id=c2.id),
            ],
        )
        # Match 2: c1 vs c3 (no xG, no tactical stats -> must NOT dilute c1 averages or turn c3 into 0.0).
        m2 = MatchInput(
            match_id="tm2",
            round_number=2,
            kickoff_utc=FIXED_TS,
            home_team=c1,
            away_team=c3,
            home_goals=1,
            away_goals=0,
            xg_home=None,
            xg_away=None,
        )

        rounds = [
            RoundFile(round_number=1, matches=[m1]),
            RoundFile(round_number=2, matches=[m2]),
        ]
        st = build_standings(rounds, generated_at=FIXED_TS)
        cl = build_clubs(rounds, standings=st, generated_at=FIXED_TS)

        st_by_id = {r.club_id: r for r in st.standings}
        assert st_by_id[c1.id].logo_url == "/logos/al_alpha.png"

        by_id = {c.club_id: c for c in cl.clubs}
        p1, p2, p3 = by_id[c1.id], by_id[c2.id], by_id[c3.id]

        assert p1.logo_url == "/logos/al_alpha.png"
        assert p1.own_goals_for == 1
        assert p1.xg_for_per_match == 2.0
        assert p1.xg_against_per_match == 1.0
        assert p1.avg_possession == 60.0
        assert p1.passes_final_third_per_match == 80.0
        assert p1.big_chances_per_match == 4.0

        assert p2.own_goals_for == 0
        assert p2.xg_for_per_match == 1.0
        assert p2.xg_against_per_match == 2.0
        assert p2.avg_possession == 40.0
        assert p2.passes_final_third_per_match == 40.0
        assert p2.big_chances_per_match == 2.0

        assert p3.own_goals_for == 0
        assert p3.xg_for_per_match is None
        assert p3.xg_against_per_match is None
        assert p3.avg_possession is None
        assert p3.passes_final_third_per_match is None
        assert p3.big_chances_per_match is None

        assert cl.league_averages is not None
        assert cl.league_averages.xg_for_per_match == 1.5
        assert cl.league_averages.xg_against_per_match == 1.5
        assert cl.league_averages.avg_possession == 50.0
        assert cl.league_averages.passes_final_third_per_match == 60.0
        assert cl.league_averages.big_chances_per_match == 3.0


# ---------------------------------------------------------------------------
# 10. Scouting engine: percentiles & cosine similarity
# ---------------------------------------------------------------------------


class TestScoutingEngine:
    def test_percentile_rank_helpers(self) -> None:
        cohort = [1.0, 2.0, 3.0, 4.0, 5.0]
        assert compute_percentile_rank(1.0, cohort) == 0
        assert compute_percentile_rank(3.0, cohort) == 50
        assert compute_percentile_rank(5.0, cohort) == 99
        # Single value & all-equal cohorts return 50.
        assert compute_percentile_rank(7.5, [7.5]) == 50
        assert compute_percentile_rank(2.0, [2.0, 2.0, 2.0]) == 50
        # Ties take mid-rank.
        tied = [1.0, 2.0, 2.0, 5.0]
        assert compute_percentile_rank(2.0, tied) == int(round(((1 + 0.5) / 3) * 99))

    def test_cosine_similarity_pct_helpers(self) -> None:
        assert cosine_similarity_pct([1.0, 2.0, -1.0], [2.0, 4.0, -2.0]) == 100.0
        assert cosine_similarity_pct([1.0, 0.0], [0.0, 1.0]) == 50.0
        assert cosine_similarity_pct([1.0, -2.0], [-1.0, 2.0]) == 0.0
        assert cosine_similarity_pct([0.0, 0.0], [0.0, 0.0]) == 100.0
        assert cosine_similarity_pct([0.0, 0.0], [1.0, 2.0]) == 50.0

    def test_build_players_percentiles_similarity_and_local_u21_filter(self) -> None:
        c1, c2 = TWELVE_CLUBS[0], TWELVE_CLUBS[1]

        def _make_player(
            pid: str,
            name: str,
            cat: PlayerCategory,
            pos: str,
            *,
            minutes: int = 90,
            goals: int = 0,
            assists: int = 0,
            kp: int = 0,
            shots: int = 0,
            tackles: int = 0,
            rating: float = 7.0,
            duels: int = 4,
            passes: int = 30,
            dribbles: int = 1,
            interceptions: int = 1,
            team: ClubRef = c1,
        ) -> PlayerAppearance:
            return PlayerAppearance(
                player_id=pid,
                name=name,
                team_id=team.id,
                category=cat,
                position_group=pos,  # type: ignore[arg-type]
                minutes_played=minutes,
                started=True,
                goals=goals,
                assists=assists,
                key_passes=kp,
                shots=shots,
                tackles=tackles,
                rating=rating,
                duels_won=duels,
                passes_completed=passes,
                dribbles_won=dribbles,
                interceptions=interceptions,
            )

        # Build 2 rounds of 90 minutes each (180 min total for regulars).
        star_specs = [
            # Foreign star attacker (high goals, high shots, low tackles)
            ("fwd_foreign_star", "Foreign Star", PlayerCategory.FOREIGN, "FWD", 2, 1, 3, 5, 0, 8.2, 5, 25, 4, 0),
            # Near-identical talented replacement (should rank #1 in similar_local_u21)
            ("fwd_talented_clone", "U21 Clone", PlayerCategory.TALENTED, "FWD", 2, 1, 3, 5, 0, 8.1, 5, 24, 4, 0),
            # 6 more FWDs to verify top-5 capping
            ("fwd_local_a", "Local Fwd A", PlayerCategory.LOCAL, "FWD", 1, 0, 1, 3, 1, 7.2, 4, 22, 2, 0),
            ("fwd_local_b", "Local Fwd B", PlayerCategory.LOCAL, "FWD", 0, 0, 0, 1, 3, 6.5, 6, 15, 0, 2),
            ("fwd_foreign_b", "Foreign Fwd B", PlayerCategory.FOREIGN, "FWD", 0, 1, 1, 2, 2, 6.8, 3, 18, 1, 1),
            ("fwd_foreign_c", "Foreign Fwd C", PlayerCategory.FOREIGN, "FWD", 1, 1, 2, 3, 1, 7.5, 4, 20, 2, 0),
            ("fwd_local_c", "Local Fwd C", PlayerCategory.LOCAL, "FWD", 0, 0, 1, 2, 2, 6.6, 3, 19, 1, 1),
            ("fwd_talented_b", "U21 Fwd B", PlayerCategory.TALENTED, "FWD", 0, 0, 0, 1, 4, 6.3, 7, 14, 0, 2),
            # Goalkeepers (percentiles only, NO similarity lists)
            ("gk_1", "Keeper 1", PlayerCategory.LOCAL, "GK", 0, 0, 0, 0, 0, 7.6, 1, 28, 0, 0),
            ("gk_2", "Keeper 2", PlayerCategory.FOREIGN, "GK", 0, 0, 0, 0, 0, 6.8, 0, 22, 0, 0),
        ]

        r1_players = []
        r2_players = []
        for idx, spec in enumerate(star_specs):
            pid, name, cat, pos, g, a, kp, sh, tk, rat, dl, ps, dr, ic = spec
            team = c1 if idx % 2 == 0 else c2
            r1_players.append(
                _make_player(
                    pid, name, cat, pos, minutes=90, goals=g, assists=a,
                    kp=kp, shots=sh, tackles=tk, rating=rat, duels=dl,
                    passes=ps, dribbles=dr, interceptions=ic, team=team,
                )
            )
            r2_players.append(
                _make_player(
                    pid, name, cat, pos, minutes=90, goals=g, assists=a,
                    kp=kp, shots=sh, tackles=tk, rating=rat, duels=dl,
                    passes=ps, dribbles=dr, interceptions=ic, team=team,
                )
            )

        # Add a <180 min FWD (90 min only) -> excluded from percentiles & similarity.
        r1_players.append(
            _make_player(
                "fwd_short", "Short Cameo", PlayerCategory.LOCAL, "FWD",
                minutes=90, goals=5, shots=8, rating=9.0, team=c1,
            )
        )

        # Add a player switching MID (120 min) -> FWD (60 min): season position_group must be MID.
        r1_players.append(
            _make_player("multi_pos", "Utility Man", PlayerCategory.LOCAL, "MID", minutes=90, team=c2)
        )
        r2_players.append(
            _make_player("multi_pos", "Utility Man", PlayerCategory.LOCAL, "MID", minutes=30, team=c2)
        )
        r1_players.append(
            _make_player("mid_peer", "Mid Peer", PlayerCategory.LOCAL, "MID", minutes=90, team=c1)
        )
        r2_players.append(
            _make_player("mid_peer", "Mid Peer", PlayerCategory.LOCAL, "MID", minutes=90, team=c1)
        )

        # Round 3 adds 60 min as FWD to multi_pos (total 120 MID vs 60 FWD -> MID).
        r3_players = [
            _make_player("multi_pos", "Utility Man", PlayerCategory.LOCAL, "FWD", minutes=60, team=c2),
        ]

        rounds = [
            RoundFile(round_number=1, matches=[_base_match("s1", 1, c1, c2, players=r1_players, day=1)]),
            RoundFile(round_number=2, matches=[_base_match("s2", 2, c1, c2, players=r2_players, day=8)]),
            RoundFile(round_number=3, matches=[_base_match("s3", 3, c1, c2, players=r3_players, day=15)]),
        ]
        out = build_players(rounds, generated_at=FIXED_TS)
        by_id = {p.player_id: p for p in out.players}

        # <180 min excluded from scouting outputs
        short = by_id["fwd_short"]
        assert short.minutes_played == 90
        assert short.percentiles is None
        assert short.similar_all == []
        assert short.similar_local_u21 == []

        # Goalkeeper gets percentiles, no outfield similarity
        gk1 = by_id["gk_1"]
        assert gk1.position_group == "GK"
        assert gk1.percentiles is not None
        assert gk1.percentiles.avg_rating == 99
        assert gk1.similar_all == []
        assert gk1.similar_local_u21 == []

        # Multi-position player resolved to MID by minutes-weighted mode
        assert by_id["multi_pos"].position_group == "MID"

        # Foreign star checks
        star = by_id["fwd_foreign_star"]
        assert star.position_group == "FWD"
        assert star.percentiles is not None
        assert star.percentiles.avg_rating == 99
        assert star.percentiles.shots_per_90 is not None
        assert star.percentiles.shots_per_90 >= 90
        assert len(star.similar_all) == 5
        assert all(m.player_id != star.player_id for m in star.similar_all)
        assert star.similar_all[0].player_id == "fwd_talented_clone"
        assert star.similar_all[0].similarity_pct >= 99.0

        assert len(star.similar_local_u21) == 5
        assert star.similar_local_u21[0].player_id == "fwd_talented_clone"
        assert all(
            m.category in (PlayerCategory.LOCAL, PlayerCategory.TALENTED)
            for m in star.similar_local_u21
        )
        assert all(m.player_id != star.player_id for m in star.similar_local_u21)
        assert all(0.0 <= m.similarity_pct <= 100.0 for m in star.similar_all)
        assert out.similarity_metrics_count == len(SIMILARITY_AXES)


# ---------------------------------------------------------------------------
# 11. Club match_trend, home_away_split, tactical_summary & Player deep stats
# ---------------------------------------------------------------------------


class TestClubTrendSplitAndTacticalSummary:
    def test_match_trend_ordering_home_away_split_and_tactical_summary(self) -> None:
        c1 = ClubRef(
            id="al-sadd",
            name=LocalizedText(ar="السد", en="Al-Sadd", fr="Al-Sadd"),
            short_name=LocalizedText(ar="سد", en="SAD", fr="SAD"),
        )
        c2 = ClubRef(
            id="al-duhail",
            name=LocalizedText(ar="الدحيل", en="Al-Duhail", fr="Al-Duhail"),
            short_name=LocalizedText(ar="دحيل", en="DUH", fr="DUH"),
        )
        # c3 deliberately omits short_name to verify fallback to name.
        c3 = _club("al-rayyan", "الريان", "Al-Rayyan", "Al-Rayyan")

        # Round 1: c1 (home) beats c2 2-0 with full xG & tactical stats (clean sheet for c1).
        m1 = MatchInput(
            match_id="r1_c1_c2",
            round_number=1,
            kickoff_utc=datetime(2026, 9, 1, 17, 0, tzinfo=timezone.utc),
            home_team=c1,
            away_team=c2,
            home_goals=2,
            away_goals=0,
            xg_home=2.15,
            xg_away=0.65,
            possession_home=62.0,
            possession_away=38.0,
            big_chances_home=4,
            big_chances_away=1,
            big_chances_missed_home=2,
            big_chances_missed_away=1,
            passes_final_third_home=80,
            passes_final_third_away=44,
        )
        # Round 2: c2 (home) draws c1 1-1 with NO xG and NO big_chances_missed (c1 away).
        m2 = MatchInput(
            match_id="r2_c2_c1",
            round_number=2,
            kickoff_utc=datetime(2026, 9, 8, 17, 0, tzinfo=timezone.utc),
            home_team=c2,
            away_team=c1,
            home_goals=1,
            away_goals=1,
            xg_home=None,
            xg_away=None,
            possession_home=48.0,
            possession_away=52.0,
            big_chances_home=2,
            big_chances_away=2,
            passes_final_third_home=50,
            passes_final_third_away=60,
        )
        # Round 3: c3 (home) beats c1 2-1 with xG & big_chances_missed (c1 away loss).
        m3 = MatchInput(
            match_id="r3_c3_c1",
            round_number=3,
            kickoff_utc=datetime(2026, 9, 15, 17, 0, tzinfo=timezone.utc),
            home_team=c3,
            away_team=c1,
            home_goals=2,
            away_goals=1,
            xg_home=1.80,
            xg_away=1.20,
            possession_home=45.0,
            possession_away=55.0,
            big_chances_home=3,
            big_chances_away=3,
            big_chances_missed_home=1,
            big_chances_missed_away=4,
            passes_final_third_home=55,
            passes_final_third_away=70,
        )
        # Round 4: scheduled match (must be excluded from match_trend and home_away_split).
        m4 = _base_match(
            "r4_sched",
            4,
            c1,
            c3,
            home_goals=None,
            away_goals=None,
            xg_home=None,
            xg_away=None,
            status=MatchStatus.SCHEDULED,
            day=22,
        )

        # Pass rounds intentionally out of order (3, 4, 1, 2) to verify numeric round sorting.
        clubs = build_clubs(
            [
                RoundFile(round_number=3, matches=[m3]),
                RoundFile(round_number=4, matches=[m4]),
                RoundFile(round_number=1, matches=[m1]),
                RoundFile(round_number=2, matches=[m2]),
            ],
            generated_at=FIXED_TS,
        )
        by_id = {c.club_id: c for c in clubs.clubs}

        # c1 match_trend: J1 (home win), J2 (away draw, null xG), J3 (away loss)
        p1 = by_id[c1.id]
        assert [pt.round_number for pt in p1.match_trend] == [1, 2, 3]
        assert [pt.match_id for pt in p1.match_trend] == ["r1_c1_c2", "r2_c2_c1", "r3_c3_c1"]

        pt1, pt2, pt3 = p1.match_trend
        assert pt1.opponent_id == c2.id
        assert pt1.opponent_short_name == c2.short_name
        assert pt1.is_home is True
        assert (pt1.goals_for, pt1.goals_against, pt1.points) == (2, 0, 3)
        assert (pt1.xg_for, pt1.xg_against) == (2.15, 0.65)

        assert pt2.opponent_id == c2.id
        assert pt2.is_home is False
        assert (pt2.goals_for, pt2.goals_against, pt2.points) == (1, 1, 1)
        assert pt2.xg_for is None and pt2.xg_against is None

        assert pt3.opponent_id == c3.id
        assert pt3.opponent_short_name == c3.name  # fallback when short_name is None
        assert pt3.is_home is False
        assert (pt3.goals_for, pt3.goals_against, pt3.points) == (1, 2, 0)
        assert (pt3.xg_for, pt3.xg_against) == (1.20, 1.80)

        # c1 home_away_split
        assert p1.home_away_split.home.played == 1
        assert p1.home_away_split.home.won == 1
        assert p1.home_away_split.home.drawn == 0
        assert p1.home_away_split.home.lost == 0
        assert p1.home_away_split.home.points == 3
        assert p1.home_away_split.home.ppg == 3.0
        assert p1.home_away_split.home.goals_for == 2
        assert p1.home_away_split.home.goals_against == 0
        assert p1.home_away_split.home.xg_for == 2.15
        assert p1.home_away_split.home.xg_against == 0.65
        assert p1.home_away_split.home.clean_sheets == 1

        assert p1.home_away_split.away.played == 2
        assert p1.home_away_split.away.won == 0
        assert p1.home_away_split.away.drawn == 1
        assert p1.home_away_split.away.lost == 1
        assert p1.home_away_split.away.points == 1
        assert p1.home_away_split.away.ppg == 0.5
        assert p1.home_away_split.away.goals_for == 2
        assert p1.home_away_split.away.goals_against == 3
        assert p1.home_away_split.away.xg_for == 1.2
        assert p1.home_away_split.away.xg_against == 1.8
        assert p1.home_away_split.away.clean_sheets == 0

        # c1 tactical_summary
        assert p1.tactical_summary.clean_sheets == 1
        assert p1.tactical_summary.big_chances_per_match == 3.0  # (4+2+3)/3
        assert p1.tactical_summary.big_chances_missed_per_match == 3.0  # (2+4)/2 (m2 omitted)
        assert p1.tactical_summary.passes_final_third_per_match == 70.0  # (80+60+70)/3
        assert p1.tactical_summary.avg_possession == 56.33  # (62+52+55)/3

        # c2 home split had ONLY m2 (no xG) -> xg_for & xg_against must be None, ppg=1.0
        p2 = by_id[c2.id]
        assert p2.home_away_split.home.played == 1
        assert p2.home_away_split.home.ppg == 1.0
        assert p2.home_away_split.home.xg_for is None
        assert p2.home_away_split.home.xg_against is None
        assert p2.home_away_split.away.played == 1
        assert p2.home_away_split.away.xg_for == 0.65

        # c3 never played away -> away.ppg, xg_for, xg_against must be None
        p3 = by_id[c3.id]
        assert p3.home_away_split.home.played == 1
        assert p3.home_away_split.away.played == 0
        assert p3.home_away_split.away.ppg is None
        assert p3.home_away_split.away.xg_for is None
        assert p3.home_away_split.away.xg_against is None
        assert p3.home_away_split.away.clean_sheets == 0

    def test_club_profile_backward_compatible_without_trend_split_tactical(self) -> None:
        c1, c2 = TWELVE_CLUBS[0], TWELVE_CLUBS[1]
        clubs = build_clubs(
            [RoundFile(round_number=1, matches=[_base_match("m1", 1, c1, c2)])],
            generated_at=FIXED_TS,
        )
        legacy = clubs.clubs[0].model_dump(mode="json")
        legacy.pop("match_trend")
        legacy.pop("home_away_split")
        legacy.pop("tactical_summary")

        parsed = ClubProfile.model_validate_json(json.dumps(legacy))
        assert parsed.match_trend == []
        assert parsed.home_away_split.home.played == 0
        assert parsed.home_away_split.away.played == 0
        assert parsed.tactical_summary.clean_sheets == 0


class TestPlayerDeepAnalytics:
    def test_npg_per_90_shot_conversion_pass_accuracy_and_rating_history(self) -> None:
        c1, c2, c3 = TWELVE_CLUBS[0], TWELVE_CLUBS[1], TWELVE_CLUBS[2]

        # Round 1: Striker scores 2 goals (1 penalty by scorer_id + 1 open play), 5 shots, rating 8.1, pass_acc 84.0
        # Sub plays 45 min, scores 1 penalty (by scorer_name fallback), 2 shots, rating 7.0, pass_acc 90.0
        m1 = _base_match(
            "m1",
            1,
            c1,
            c2,
            home_goals=3,
            away_goals=0,
            goals=[
                GoalEvent(minute=12, team_id=c1.id, scorer_id="p_st", scorer_name="Striker", is_penalty=True),
                GoalEvent(minute=40, team_id=c1.id, scorer_id="p_st", scorer_name="Striker", is_penalty=False),
                GoalEvent(minute=75, team_id=c1.id, scorer_id=None, scorer_name="Short Sub", is_penalty=True),
            ],
            players=[
                PlayerAppearance(
                    player_id="p_st",
                    name="Striker",
                    team_id=c1.id,
                    category=PlayerCategory.FOREIGN,
                    minutes_played=90,
                    started=True,
                    goals=2,
                    shots=5,
                    rating=8.1,
                    pass_accuracy=84.0,
                    dribbles_won=3,
                    interceptions=1,
                ),
                PlayerAppearance(
                    player_id="p_sub",
                    name="Short Sub",
                    team_id=c1.id,
                    category=PlayerCategory.TALENTED,
                    minutes_played=45,
                    started=False,
                    goals=1,
                    shots=2,
                    rating=7.0,
                    pass_accuracy=90.0,
                ),
                PlayerAppearance(
                    player_id="p_zero_shots",
                    name="No Shots",
                    team_id=c2.id,
                    category=PlayerCategory.LOCAL,
                    minutes_played=90,
                    started=True,
                    goals=0,
                    shots=0,
                    rating=None,
                    pass_accuracy=None,
                ),
            ],
            day=1,
        )

        # Round 2: Striker plays away at c3, 90 min, scores 2 penalties (both pen -> 0 NPG), 3 shots, rating None, pass_acc 92.0
        m2 = _base_match(
            "m2",
            2,
            c3,
            c1,
            home_goals=0,
            away_goals=2,
            goals=[
                GoalEvent(minute=20, team_id=c1.id, scorer_id="p_st", scorer_name="Striker", is_penalty=True),
                GoalEvent(minute=65, team_id=c1.id, scorer_id="p_st", scorer_name="Striker", is_penalty=True),
            ],
            players=[
                PlayerAppearance(
                    player_id="p_st",
                    name="Striker",
                    team_id=c1.id,
                    category=PlayerCategory.FOREIGN,
                    minutes_played=90,
                    started=True,
                    goals=2,
                    shots=3,
                    rating=None,  # omitted rating -> must NOT appear in rating_history
                    pass_accuracy=92.0,
                    dribbles_won=1,
                    interceptions=3,
                ),
            ],
            day=8,
        )

        # Round 3: Striker plays at home vs c3, 60 min, 1 open-play goal, 2 shots, rating 7.5, pass_acc None
        m3 = _base_match(
            "m3",
            3,
            c1,
            c3,
            home_goals=1,
            away_goals=0,
            goals=[
                GoalEvent(minute=30, team_id=c1.id, scorer_id="p_st", scorer_name="Striker", is_penalty=False),
            ],
            players=[
                PlayerAppearance(
                    player_id="p_st",
                    name="Striker",
                    team_id=c1.id,
                    category=PlayerCategory.FOREIGN,
                    minutes_played=60,
                    started=True,
                    goals=1,
                    shots=2,
                    rating=7.5,
                    pass_accuracy=None,
                    dribbles_won=2,
                    interceptions=0,
                ),
            ],
            day=15,
        )

        # Pass rounds out of order (3, 1, 2) to verify rating_history sorts by round_number.
        out = build_players(
            [
                RoundFile(round_number=3, matches=[m3]),
                RoundFile(round_number=1, matches=[m1]),
                RoundFile(round_number=2, matches=[m2]),
            ],
            generated_at=FIXED_TS,
        )
        assert out.similarity_metrics_count == len(SIMILARITY_AXES)
        by_id = {p.player_id: p for p in out.players}

        st = by_id["p_st"]
        # Total goals = 5 (2 + 2 + 1), penalties = 3 (1 + 2 + 0) -> NPG = 2, minutes = 240
        assert st.goals == 5
        assert st.non_penalty_goals == 2
        assert st.npg_per_90 == round(2 * 90.0 / 240, 2)  # 0.75
        # Shots = 5 + 3 + 2 = 10 -> 100 * 5 / 10 = 50.0%
        assert st.shot_conversion_pct == 50.0
        # Pass accuracy available in R1 (84.0) & R2 (92.0) -> avg = 88.0
        assert st.avg_pass_accuracy == 88.0
        assert st.dribbles_won_per_90 == round(6 * 90.0 / 240, 2)
        assert st.interceptions_per_90 == round(4 * 90.0 / 240, 2)
        # rating_history: R1 (8.1 vs c2, 90 min) and R3 (7.5 vs c3, 60 min); R2 excluded because rating is None
        assert [(h.round_number, h.match_id, h.opponent_id, h.rating, h.minutes_played) for h in st.rating_history] == [
            (1, "m1", c2.id, 8.1, 90),
            (3, "m3", c3.id, 7.5, 60),
        ]

        sub = by_id["p_sub"]
        assert sub.goals == 1
        assert sub.non_penalty_goals == 0
        assert sub.npg_per_90 is None  # < 90 minutes
        assert sub.shot_conversion_pct == 50.0  # 100 * 1 / 2
        assert sub.avg_pass_accuracy == 90.0
        assert len(sub.rating_history) == 1
        assert sub.rating_history[0].round_number == 1

        no_shots = by_id["p_zero_shots"]
        assert no_shots.shot_conversion_pct is None
        assert no_shots.avg_pass_accuracy is None
        assert no_shots.rating_history == []

    def test_player_schemas_backward_compatible_without_new_fields(self) -> None:
        c1, c2 = TWELVE_CLUBS[0], TWELVE_CLUBS[1]
        out = build_players(
            [
                RoundFile(
                    round_number=1,
                    matches=[
                        _base_match(
                            "m1",
                            1,
                            c1,
                            c2,
                            players=[
                                PlayerAppearance(
                                    player_id="p1",
                                    name="Legacy Player",
                                    team_id=c1.id,
                                    category=PlayerCategory.LOCAL,
                                    minutes_played=90,
                                    started=True,
                                    goals=1,
                                )
                            ],
                        )
                    ],
                )
            ],
            generated_at=FIXED_TS,
        )
        legacy_out = out.model_dump(mode="json")
        legacy_out.pop("similarity_metrics_count")
        legacy_player = legacy_out["players"][0]
        for key in (
            "non_penalty_goals",
            "npg_per_90",
            "shot_conversion_pct",
            "avg_pass_accuracy",
            "rating_history",
        ):
            legacy_player.pop(key)

        parsed_player = PlayerSeasonStats.model_validate_json(json.dumps(legacy_player))
        assert parsed_player.non_penalty_goals == 0
        assert parsed_player.npg_per_90 is None
        assert parsed_player.shot_conversion_pct is None
        assert parsed_player.avg_pass_accuracy is None
        assert parsed_player.rating_history == []

        parsed_out = PlayersOutput.model_validate_json(json.dumps(legacy_out))
        assert parsed_out.similarity_metrics_count == 0

    def test_gk_percentiles_level_similarity_arabic_names_and_u23_youth_observatory(self) -> None:
        c1, c2 = TWELVE_CLUBS[0], TWELVE_CLUBS[1]

        def _make_match_players(round_idx: int) -> list[PlayerAppearance]:
            return [
                # Elite GK: 5 saves, 0 conceded per match (clean sheets)
                PlayerAppearance(
                    player_id="gk_elite",
                    name="Mohammed Al Bakri",
                    name_ar="محمد البكري",
                    team_id=c1.id,
                    category=PlayerCategory.LOCAL,
                    birth_year=1997,
                    nationality="QAT",
                    position_group="GK",
                    minutes_played=90,
                    started=True,
                    saves=5,
                    goals_conceded=0,
                    passes_completed=24,
                    pass_accuracy=82.0,
                    rating=7.9,
                ),
                # Second GK: 2 saves, 2 conceded per match
                PlayerAppearance(
                    player_id="gk_two",
                    name="Keeper Two",
                    name_ar="حارس ثان",
                    team_id=c2.id,
                    category=PlayerCategory.FOREIGN,
                    birth_year=1992,
                    nationality="ESP",
                    position_group="GK",
                    minutes_played=90,
                    started=True,
                    saves=2,
                    goals_conceded=2,
                    passes_completed=16,
                    pass_accuracy=70.0,
                    rating=6.4,
                ),
                # U23 Local Midfielder (born 2004 -> age 22 in 2026-2027)
                PlayerAppearance(
                    player_id="mid_u23_loc",
                    name="Jassem Gaber",
                    name_ar="جاسم جابر",
                    team_id=c1.id,
                    category=PlayerCategory.LOCAL,
                    birth_year=2004,
                    nationality="QAT",
                    position_group="MID",
                    minutes_played=90,
                    started=True,
                    goals=1 if round_idx == 1 else 0,
                    assists=1,
                    key_passes=3,
                    shots=2,
                    tackles=2,
                    duels_won=None,  # missing duels -> must not prevent pairwise similarity on shared axes
                    passes_completed=45,
                    pass_accuracy=88.0,
                    dribbles_won=2,
                    interceptions=2,
                    rating=7.8,
                ),
                # Senior Foreign Midfielder with similar ratios but lower volume
                PlayerAppearance(
                    player_id="mid_sen_for",
                    name="Veteran Mid",
                    name_ar="وسط خبير",
                    team_id=c2.id,
                    category=PlayerCategory.FOREIGN,
                    birth_year=1994,
                    nationality="FRA",
                    position_group="MID",
                    minutes_played=90,
                    started=True,
                    goals=0,
                    assists=0,
                    key_passes=1,
                    shots=1,
                    tackles=1,
                    duels_won=5,
                    passes_completed=25,
                    pass_accuracy=84.0,
                    dribbles_won=1,
                    interceptions=1,
                    rating=6.9,
                ),
            ]

        r1 = RoundFile(
            round_number=1,
            matches=[
                _base_match(
                    "y1",
                    1,
                    c1,
                    c2,
                    home_goals=2,
                    away_goals=0,
                    goals=[
                        GoalEvent(
                            minute=22,
                            team_id=c1.id,
                            scorer_id="mid_u23_loc",
                            scorer_name="Jassem Gaber",
                            scorer_name_ar="جاسم جابر",
                        ),
                        GoalEvent(minute=60, team_id=c1.id, scorer_name="Other"),
                    ],
                    players=_make_match_players(1),
                    day=1,
                )
            ],
        )
        r2 = RoundFile(
            round_number=2,
            matches=[
                _base_match(
                    "y2",
                    2,
                    c1,
                    c2,
                    home_goals=2,
                    away_goals=0,
                    players=_make_match_players(2),
                    day=8,
                )
            ],
        )

        players_out = build_players([r1, r2], generated_at=FIXED_TS)
        p_by_id = {p.player_id: p for p in players_out.players}

        gk1 = p_by_id["gk_elite"]
        gk2 = p_by_id["gk_two"]
        assert gk1.name_ar == "محمد البكري"
        assert gk1.age == 29
        assert gk1.saves == 10 and gk1.goals_conceded == 0
        assert gk1.clean_sheets == 2 and gk1.clean_sheet_pct == 100.0
        assert gk1.save_pct == 100.0
        assert gk1.gk_percentiles is not None
        assert gk2.gk_percentiles is not None
        # Inverted goals_conceded_per_90: 0.0 conceded/90 beats 2.0 conceded/90 -> 99 vs 0
        assert gk1.gk_percentiles.goals_conceded_per_90 == 99
        assert gk2.gk_percentiles.goals_conceded_per_90 == 0
        assert gk1.gk_percentiles.saves_per_90 == 99
        assert gk1.gk_percentiles.save_pct == 99

        u23_mid = p_by_id["mid_u23_loc"]
        assert u23_mid.age == 22
        assert len(u23_mid.similar_all) == 1
        sim_match = u23_mid.similar_all[0]
        assert sim_match.player_id == "mid_sen_for"
        assert sim_match.name_ar == "وسط خبير"
        assert sim_match.age == 32
        assert sim_match.level_similarity_pct is not None
        assert 0.0 < sim_match.level_similarity_pct < 100.0
        assert level_proximity_pct([1.0, 1.0], [1.0, 1.0]) == 100.0

        clubs_out = build_clubs([r1, r2], generated_at=FIXED_TS)
        assert clubs_out.youth_summary is not None
        assert clubs_out.youth_summary.total_u23_players == 1
        assert clubs_out.youth_summary.total_u23_local_players == 1
        assert clubs_out.youth_summary.u23_goal_involvements == 3  # 1 goal + 2 assists

        c_by_id = {c.club_id: c for c in clubs_out.clubs}
        yd1 = c_by_id[c1.id].youth_development
        assert yd1 is not None
        assert yd1.u23_unique_players == 1
        assert yd1.u23_local_players == 1
        assert yd1.u23_minutes == 180
        assert yd1.u23_minutes_share_pct == 50.0
        assert yd1.u23_local_minutes_share_pct == 50.0
        assert yd1.avg_squad_age == 25.5  # (29 + 22) / 2 equally weighted
        assert len(yd1.round_trend) == 2

        matches_out = build_matches([r1, r2], generated_at=FIXED_TS)
        assert matches_out.matches[0].goals[0].scorer_name_ar == "جاسم جابر"
        assert matches_out.matches[0].lineups is not None
        assert matches_out.matches[0].lineups.home is not None
        assert matches_out.matches[0].lineups.home.starters[0].name_ar == "محمد البكري"


class TestPlayerHeatmapAndPhotos:
    def test_heatmap_tracks_left_winger_goalkeeper_role_sub_and_missing_na(
        self, tmp_path: Path
    ) -> None:
        c1, c2 = TWELVE_CLUBS[0], TWELVE_CLUBS[1]
        # Write a valid local PNG only for lw_star
        (tmp_path / "lw_star.png").write_bytes(b"\x89PNG\r\n\x1a\n" + (b"\x00" * 150))

        r1 = RoundFile(
            round_number=1,
            matches=[
                _base_match(
                    "m_heat_1",
                    1,
                    c1,
                    c2,
                    home_goals=2,
                    away_goals=0,
                    goals=[
                        GoalEvent(minute=30, half=1, team_id=c1.id, scorer_id="lw_star"),
                        GoalEvent(minute=75, half=2, team_id=c1.id, scorer_id="lw_star"),
                    ],
                    players=[
                        PlayerAppearance(
                            player_id="lw_star",
                            name="Left Winger",
                            team_id=c1.id,
                            category=PlayerCategory.LOCAL,
                            minutes_played=90,
                            started=True,
                            position_line=4,
                            field_line=75,
                            field_side=0,  # Left flank
                            formation_position_id=11,
                            position_group="FWD",
                            touches=64,
                            passes_completed=38,
                            passes_final_third=19,
                            key_passes=4,
                            dribbles_won=5,
                            shots=4,
                            goals=2,
                            assists=1,
                        ),
                        PlayerAppearance(
                            player_id="gk_one",
                            name="Home Keeper",
                            team_id=c1.id,
                            category=PlayerCategory.LOCAL,
                            minutes_played=90,
                            started=True,
                            position_line=1,
                            field_line=0,
                            field_side=50,
                            formation_position_id=1,
                            position_group="GK",
                            touches=34,
                            passes_completed=24,
                            saves=5,
                            goals_conceded=0,
                        ),
                        PlayerAppearance(
                            player_id="rb_sub",
                            name="Right Back Sub",
                            team_id=c2.id,
                            category=PlayerCategory.FOREIGN,
                            minutes_played=28,
                            started=False,
                            formation_position_id=6,  # Right Back
                            position_group="DEF",
                            touches=18,
                            tackles=2,
                            interceptions=1,
                        ),
                        PlayerAppearance(
                            player_id="no_spatial",
                            name="Mystery Sub",
                            team_id=c2.id,
                            category=PlayerCategory.LOCAL,
                            minutes_played=10,
                            started=False,
                            # No position_group, no formation_position_id, no lineup coords -> N/A
                        ),
                    ],
                    day=1,
                )
            ],
        )

        out = build_players([r1], generated_at=FIXED_TS, players_photo_dir=tmp_path)
        by_id = {p.player_id: p for p in out.players}

        lw = by_id["lw_star"]
        assert lw.photo_url == "/players/lw_star.png"
        assert lw.heatmap is not None and lw.heatmap.available is True
        assert lw.heatmap.source == "lineup_coords"
        assert len(lw.heatmap.zones) == 15
        assert round(sum(lw.heatmap.zones), 1) == 100.0
        assert lw.heatmap.primary_zone_row == 0  # Left corridor
        assert lw.heatmap.primary_zone_col in (3, 4)  # Final third / attacking box
        assert lw.heatmap.corridor_shares is not None
        assert lw.heatmap.corridor_shares.left_pct > lw.heatmap.corridor_shares.right_pct
        assert lw.heatmap.third_shares is not None
        assert lw.heatmap.third_shares.attacking_pct > lw.heatmap.third_shares.defensive_pct

        gk = by_id["gk_one"]
        assert gk.photo_url is None
        assert gk.heatmap is not None and gk.heatmap.available is True
        assert gk.heatmap.primary_zone_row == 1  # Central corridor
        assert gk.heatmap.primary_zone_col == 0  # Own penalty box
        assert gk.heatmap.third_shares is not None
        assert gk.heatmap.third_shares.defensive_pct > 80.0

        rb = by_id["rb_sub"]
        assert rb.heatmap is not None and rb.heatmap.available is True
        assert rb.heatmap.source == "role_profile"
        assert rb.heatmap.corridor_shares is not None
        assert rb.heatmap.corridor_shares.right_pct > rb.heatmap.corridor_shares.left_pct

        mystery = by_id["no_spatial"]
        assert mystery.heatmap is not None and mystery.heatmap.available is False
        assert mystery.heatmap.zones == []


class TestDeduplicationPressingForecastAndCalibration:
    def test_canonical_athlete_deduplication_merges_split_member_ids(
        self, tmp_path: Path
    ) -> None:
        c1, c2 = TWELVE_CLUBS[0], TWELVE_CLUBS[1]
        (tmp_path / "78937164.png").write_bytes(b"\x89PNG\r\n\x1a\n" + (b"\x00" * 150))

        r1 = RoundFile(
            round_number=1,
            matches=[
                _base_match(
                    "m_dedup_1",
                    1,
                    c1,
                    c2,
                    players=[
                        PlayerAppearance(
                            player_id="66399150",
                            athlete_id="184999",
                            name="Taher Afridi",
                            team_id=c1.id,
                            category=PlayerCategory.LOCAL,
                            birth_year=2003,
                            position_group="DEF",
                            minutes_played=105,
                            started=True,
                            rating=7.1,
                            tackles=4,
                            interceptions=3,
                        ),
                        PlayerAppearance(
                            player_id="def_peer",
                            athlete_id="200001",
                            name="Peer Defender",
                            team_id=c2.id,
                            category=PlayerCategory.FOREIGN,
                            birth_year=1998,
                            position_group="DEF",
                            minutes_played=90,
                            started=True,
                            rating=6.8,
                            tackles=2,
                            interceptions=1,
                        ),
                    ],
                    day=1,
                )
            ],
        )
        r2 = RoundFile(
            round_number=2,
            matches=[
                _base_match(
                    "m_dedup_2",
                    2,
                    c2,
                    c1,
                    players=[
                        PlayerAppearance(
                            player_id="78937164",
                            athlete_id="184999",
                            name="Taher Afridi",
                            team_id=c1.id,
                            category=PlayerCategory.LOCAL,
                            birth_year=2003,
                            position_group="DEF",
                            minutes_played=90,
                            started=True,
                            rating=7.3,
                            tackles=3,
                            interceptions=2,
                        ),
                        PlayerAppearance(
                            player_id="def_peer",
                            athlete_id="200001",
                            name="Peer Defender",
                            team_id=c2.id,
                            category=PlayerCategory.FOREIGN,
                            birth_year=1998,
                            position_group="DEF",
                            minutes_played=90,
                            started=True,
                            rating=6.9,
                            tackles=2,
                            interceptions=2,
                        ),
                    ],
                    day=8,
                )
            ],
        )

        players_out = build_players([r1, r2], generated_at=FIXED_TS, players_photo_dir=tmp_path)
        assert players_out.players_count == 2
        taher = next(p for p in players_out.players if p.name == "Taher Afridi")
        assert taher.player_id == "66399150"
        assert taher.alias_ids == ["78937164"]
        assert taher.minutes_played == 195  # Merged across both member IDs (>= 180!)
        assert taher.percentiles is not None
        assert len(taher.similar_all) == 1
        assert taher.photo_url == "/players/78937164.png"

        clubs_out = build_clubs([r1, r2], generated_at=FIXED_TS)
        c1_prof = next(c for c in clubs_out.clubs if c.club_id == c1.id)
        assert c1_prof.qfa_quota.by_category["local"].unique_players == 1
        assert c1_prof.youth_development is not None
        assert c1_prof.youth_development.u23_unique_players == 1

    def test_pressing_field_tilt_monte_carlo_forecast_and_brier_validation(self) -> None:
        c1, c2, c3, c4 = TWELVE_CLUBS[:4]
        r1 = RoundFile(
            round_number=1,
            matches=[
                MatchInput(
                    match_id="r1_m1",
                    round_number=1,
                    kickoff_utc=datetime(2026, 8, 10, 17, 0, tzinfo=timezone.utc),
                    status=MatchStatus.FINISHED,
                    home_team=c1,
                    away_team=c2,
                    home_goals=3,
                    away_goals=0,
                    xg_home=2.4,
                    xg_away=0.5,
                    total_passes_home=520,
                    total_passes_away=310,
                    passes_own_half_home=220,
                    passes_own_half_away=210,
                    passes_opp_half_home=300,
                    passes_opp_half_away=100,
                    final_third_recoveries_home=9,
                    final_third_recoveries_away=3,
                    long_passes_home=26,
                    long_passes_away=45,
                    crosses_completed_home=7,
                    crosses_completed_away=2,
                    tackles_home=18,
                    tackles_away=11,
                    interceptions_home=12,
                    interceptions_away=8,
                    fouls_home=10,
                    fouls_away=11,
                    yellow_cards_home=1,
                    yellow_cards_away=3,
                    red_cards_home=0,
                    red_cards_away=1,
                    errors_leading_to_goal_home=0,
                    errors_leading_to_goal_away=1,
                    first_sub_minute_home=62,
                    first_sub_minute_away=46,
                ),
                _base_match("r1_m2", 1, c3, c4, home_goals=1, away_goals=1, xg_home=1.1, xg_away=1.0, day=1),
            ],
        )
        r2 = RoundFile(
            round_number=2,
            matches=[
                _base_match("r2_m1", 2, c1, c3, home_goals=2, away_goals=0, xg_home=2.1, xg_away=0.7, day=8),
                _base_match("r2_m2", 2, c4, c2, home_goals=1, away_goals=0, xg_home=1.4, xg_away=0.8, day=8),
            ],
        )
        r3 = RoundFile(
            round_number=3,
            matches=[
                _base_match("r3_m1", 3, c4, c1, home_goals=0, away_goals=2, xg_home=0.6, xg_away=2.2, day=15),
                _base_match("r3_m2", 3, c2, c3, home_goals=0, away_goals=1, xg_home=0.7, xg_away=1.5, day=15),
            ],
        )
        r4_sched = RoundFile(
            round_number=4,
            matches=[
                _base_match(
                    "r4_m1",
                    4,
                    c2,
                    c1,
                    home_goals=None,
                    away_goals=None,
                    xg_home=None,
                    xg_away=None,
                    status=MatchStatus.SCHEDULED,
                    day=22,
                ),
                _base_match(
                    "r4_m2",
                    4,
                    c3,
                    c4,
                    home_goals=None,
                    away_goals=None,
                    xg_home=None,
                    xg_away=None,
                    status=MatchStatus.SCHEDULED,
                    day=22,
                ),
            ],
        )

        rounds = [r1, r2, r3, r4_sched]
        standings = build_standings(rounds, generated_at=FIXED_TS)
        clubs = build_clubs(rounds, standings=standings, generated_at=FIXED_TS)
        matches = build_matches(rounds, generated_at=FIXED_TS)

        assert standings.rounds_processed == 4
        assert standings.rounds_completed == 3
        assert standings.matches_finished == 6
        assert standings.matches_scheduled == 2

        # Monte Carlo Forecast checks
        assert standings.forecast is not None
        assert standings.forecast.simulations == 10000
        assert standings.forecast.remaining_matches == 2
        assert standings.forecast.next_round_number == 4
        fc_by_id = {r.club_id: r for r in standings.forecast.clubs}
        assert fc_by_id[c1.id].title_prob_pct > fc_by_id[c2.id].title_prob_pct
        assert fc_by_id[c1.id].projected_points_p10 <= fc_by_id[c1.id].projected_points_median <= fc_by_id[c1.id].projected_points_p90
        assert fc_by_id[c2.id].fdr_next_5 is not None
        assert len(fc_by_id[c2.id].upcoming) == 1

        # Empirical Model Calibration & Multiclass Brier Score checks
        mv = standings.model_validation
        assert mv is not None
        assert mv.matches_evaluated == 6
        assert mv.brier_score_1x2 is not None and 0.0 <= mv.brier_score_1x2 <= 1.0
        assert mv.log_loss_1x2 is not None and mv.log_loss_1x2 > 0.0
        assert len(mv.calibration_bins) == 3

        # Pressing & Field Tilt checks
        c1_club = next(c for c in clubs.clubs if c.club_id == c1.id)
        assert c1_club.field_tilt_pct == 75.0  # 300 / (300 + 100)
        assert c1_club.high_turnovers_per_match == 9.0
        assert c1_club.ppda_proxy == 6.5  # (210 + 0.5*100) / (18 + 12 + 10) = 260 / 40 = 6.5
        assert c1_club.tactical_summary.long_pass_share_pct == 5.0  # 26 / 520
        assert c1_club.tactical_summary.avg_first_sub_minute == 62.0

        # Pre-match prediction on scheduled match (while xg.available stays strictly False)
        sched_card = next(m for m in matches.matches if m.match_id == "r4_m1")
        assert sched_card.xg.available is False
        assert sched_card.pre_match_prediction is not None
        assert sched_card.pre_match_prediction.win_prob_away > sched_card.pre_match_prediction.win_prob_home

    def test_club_best_xi_formations_partnerships_and_player_match_logs(self) -> None:
        c1 = _club("al-sadd", "السد", "Al-Sadd", "Al-Sadd")
        c2 = _club("al-rayyan", "الريان", "Al-Rayyan", "Al-Rayyan")
        pos_groups: list[PositionGroup] = [
            "GK",
            "DEF",
            "DEF",
            "DEF",
            "DEF",
            "MID",
            "MID",
            "MID",
            "FWD",
            "FWD",
            "FWD",
        ]
        sides = [50, 12, 36, 64, 88, 25, 50, 75, 18, 50, 82]
        lines = [1, 2, 2, 2, 2, 3, 3, 3, 4, 4, 4]

        def _make_xi(team_id: str, prefix: str) -> list[PlayerAppearance]:
            out: list[PlayerAppearance] = []
            for idx in range(11):
                out.append(
                    PlayerAppearance(
                        player_id=f"{prefix}_{idx}",
                        athlete_id=f"{prefix}_{idx}",
                        name=f"{prefix.upper()} Player {idx}",
                        team_id=team_id,
                        category=PlayerCategory.LOCAL if idx < 6 else PlayerCategory.FOREIGN,
                        position_group=pos_groups[idx],
                        position_line=lines[idx],
                        field_side=sides[idx],
                        jersey_number=idx + 1,
                        minutes_played=95,
                        started=True,
                        goals=2 if idx == 9 else 0,
                        assists=2 if idx == 7 else 0,
                        key_passes=4 if idx == 7 else 1,
                        shots=5 if idx == 9 else 1,
                        tackles=3 if idx in (1, 5) else 0,
                        duels_won=5 if idx == 2 else 1,
                        saves=4 if idx == 0 else None,
                        goals_conceded=1 if idx == 0 else None,
                        rating=8.4 if idx in (7, 9) else 7.1,
                    )
                )
            return out

        rounds = [
            RoundFile(
                round_number=1,
                matches=[
                    MatchInput(
                        match_id="xi_r1",
                        round_number=1,
                        kickoff_utc=datetime(2026, 8, 10, 17, 0, tzinfo=timezone.utc),
                        status=MatchStatus.FINISHED,
                        home_team=c1,
                        away_team=c2,
                        home_goals=2,
                        away_goals=0,
                        xg_home=1.9,
                        xg_away=0.9,
                        formation_home="4-3-3",
                        formation_away="4-4-2",
                        goals=[
                            GoalEvent(
                                minute=24,
                                team_id=c1.id,
                                scorer_id="sad_9",
                                scorer_name="SAD Player 9",
                                assist_id="sad_7",
                                assist_name="SAD Player 7",
                            ),
                            GoalEvent(
                                minute=67,
                                team_id=c1.id,
                                scorer_id="sad_9",
                                scorer_name="SAD Player 9",
                                assist_id="sad_7",
                                assist_name="SAD Player 7",
                            ),
                        ],
                        players=[*_make_xi(c1.id, "sad"), *_make_xi(c2.id, "ray")],
                    )
                ],
            ),
            RoundFile(
                round_number=2,
                matches=[
                    MatchInput(
                        match_id="xi_r2",
                        round_number=2,
                        kickoff_utc=datetime(2026, 8, 17, 17, 0, tzinfo=timezone.utc),
                        status=MatchStatus.FINISHED,
                        home_team=c2,
                        away_team=c1,
                        home_goals=0,
                        away_goals=1,
                        xg_home=0.7,
                        xg_away=2.1,
                        formation_home="4-4-2",
                        formation_away="4-3-3",
                        goals=[
                            GoalEvent(
                                minute=51,
                                team_id=c1.id,
                                scorer_id="sad_9",
                                scorer_name="SAD Player 9",
                                assist_id="sad_7",
                                assist_name="SAD Player 7",
                            )
                        ],
                        players=[*_make_xi(c2.id, "ray"), *_make_xi(c1.id, "sad")],
                    )
                ],
            ),
        ]

        clubs_out = build_clubs(rounds, generated_at=FIXED_TS)
        players_out = build_players(rounds, generated_at=FIXED_TS)

        sad_club = next(c for c in clubs_out.clubs if c.club_id == c1.id)
        assert len(sad_club.formations_used) == 1
        assert sad_club.formations_used[0].formation == "4-3-3"
        assert sad_club.formations_used[0].matches == 2
        assert sad_club.formations_used[0].points_per_match == 3.0

        assert sad_club.best_xi is not None
        assert sad_club.best_xi.formation == "4-3-3"
        assert len(sad_club.best_xi.starters) == 11
        assert sad_club.best_xi.starters[0].formation_line == 1
        assert sad_club.best_xi.starters[0].position_group == "GK"

        assert len(sad_club.goal_partnerships) == 1
        assert sad_club.goal_partnerships[0].assister_id == "sad_7"
        assert sad_club.goal_partnerships[0].scorer_id == "sad_9"
        assert sad_club.goal_partnerships[0].goals == 3
        assert clubs_out.top_partnerships[0].goals == 3

        striker = next(p for p in players_out.players if p.player_id == "sad_9")
        assert striker.tactical_role is not None
        assert len(striker.match_log) == 2
        assert [e.result for e in striker.match_log] == ["W", "W"]
        assert striker.match_log[0].is_home is True
        assert striker.match_log[1].is_home is False
