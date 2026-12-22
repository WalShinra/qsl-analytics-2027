"""Unit and integration tests for pipeline/build_analytics.py (isolated fixtures only)."""

from __future__ import annotations

import json
import math
from datetime import datetime, timezone
from pathlib import Path

import pytest
from pydantic import ValidationError

from pipeline.analytics import (
    TIME_INTERVALS,
    build_clubs,
    build_matches,
    build_players,
    build_standings,
    compute_poisson_match_probabilities,
    format_display_minute,
    get_time_interval,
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

        # Opponent had no lineup entries -> shares must be None (no division by zero).
        q2 = by_id[c2.id].qfa_quota
        assert q2.matches_with_lineups == 0
        assert q2.by_category["local"].minutes_share_pct is None
        assert q2.by_category["local"].goal_involvements_share_pct is None
        assert q2.quota_usage.max_foreign_in_match is None
        assert q2.quota_usage.max_talented_in_match is None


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
