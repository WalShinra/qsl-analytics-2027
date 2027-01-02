"""Unit and integration tests for Lot 1 (Qatar Cup) and Lot 2 (Amir Cup) cup pipeline."""

from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Optional

import pytest

from pipeline.build_analytics import build_all
from pipeline.cup_analytics import build_cup_output, load_cup_stages
from pipeline.ingestion.club_registry import (
    CANONICAL_CLUBS,
    SECOND_DIVISION_CLUBS,
    make_match_id,
    resolve_club,
)
from pipeline.ingestion.competition_registry import (
    ACTIVE_CUP_IDS,
    get_competition,
    normalize_stage,
)
from pipeline.ingestion.qsl_collector import Scores365QSLCollector
from pipeline.schemas import (
    CompetitionsIndexOutput,
    CupOutput,
    GoalEvent,
    LocalizedText,
    MatchInput,
    MatchStatus,
    PlayerAppearance,
    PlayerCategory,
    RoundFile,
)
from pipeline.sync_season import sync_with_source

FIXED_TS = datetime(2026, 12, 20, 12, 0, 0, tzinfo=timezone.utc)


class FakeCupHttpClient:
    """Minimal route-matching fake HTTP client for offline cup collector tests."""

    def __init__(self, routes: dict[str, Any]) -> None:
        self.routes = routes

    def get_json(self, url: str, params: Optional[dict[str, Any]] = None) -> Any:
        if params:
            for key_name in ("gameId", "games", "competitions", "competitors", "query"):
                if key_name in params:
                    key = f"{url}?{key_name}={params[key_name]}"
                    if key in self.routes:
                        return self.routes[key]
        if url in self.routes:
            return self.routes[url]
        raise AssertionError(f"Unexpected HTTP call: url={url!r} params={params!r}")

    def close(self) -> None:
        pass


class TestCupRegistryAndD2Clubs:
    def test_canonical_qsl_clubs_unchanged_and_d2_clubs_resolved(self) -> None:
        assert len(CANONICAL_CLUBS) == 12
        assert "al-kharaitiyat" in SECOND_DIVISION_CLUBS
        assert "al-markhiya" in SECOND_DIVISION_CLUBS
        assert "muaither" in SECOND_DIVISION_CLUBS
        assert "mesaimeer" in SECOND_DIVISION_CLUBS
        assert "al-bidda" in SECOND_DIVISION_CLUBS
        assert "al-waab" in SECOND_DIVISION_CLUBS
        assert "al-khor" in SECOND_DIVISION_CLUBS
        assert "umm-salal" in SECOND_DIVISION_CLUBS

        kht = resolve_club("Al Kharitiyat")
        assert kht.id == "al-kharaitiyat"
        assert kht.name.ar == "الخريطيات"
        assert kht.logo_url == "/logos/al-kharaitiyat.png"

        mrk = resolve_club("Markhiya SC")
        assert mrk.id == "al-markhiya"
        assert mrk.name.ar == "المرخية"

        waab = resolve_club("Al Waab")
        assert waab.id == "al-waab"
        assert waab.name.ar == "الوعب"

    def test_competition_registry_and_stage_normalization(self) -> None:
        assert ACTIVE_CUP_IDS == ("qatar-cup", "amir-cup")
        qc = get_competition("qatar-cup")
        assert qc.format == "knockout"
        assert qc.scores365_id == 5832

        ac = get_competition("amir-cup")
        assert ac.format == "knockout"
        assert ac.scores365_id == 6242

        code, label, order = normalize_stage("Qualifications")
        assert code == "PRELIM"
        assert label.ar == "الدور التمهيدي"
        assert order < normalize_stage("Semi Finals")[2] < normalize_stage("Final")[2]

        mid = make_match_id(1, "al-sadd", "al-duhail", "2026-2027", competition_id="amir-cup", stage_code="QF")
        assert mid == "amir-cup-2026-27-qf-al-sadd-al-duhail"


class TestExtraTimeAndPenaltiesParsing:
    def test_parses_120min_extra_time_and_penalty_shootout_excluding_shootout_kicks(self) -> None:
        base = Scores365QSLCollector.BASE_URL
        routes: dict[str, Any] = {
            f"{base}/search/?query=Qatar Cup": {
                "countries": [{"id": 107, "name": "Qatar", "code": "QA"}],
                "competitions": [{"id": 5832, "name": "Qatar Cup", "countryId": 107}],
            },
            f"{base}/competitions/?competitions=5832": {
                "competitions": [{"id": 5832, "seasons": [{"num": 36, "name": "2026"}]}]
            },
            f"{base}/games/results/?competitions=5832&langId=1&timezoneName=UTC": {
                "games": [
                    {
                        "id": 9001,
                        "seasonNum": 36,
                        "stageNum": 1,
                        "roundNum": None,
                        "stageName": "Semi Finals",
                        "statusGroup": 4,
                        "statusText": "After Penalties",
                        "shortStatusText": "After Penalties",
                        "startTime": "2026-09-01T16:30:00Z",
                        "homeCompetitor": {"id": 7081, "name": "Al Shamal", "score": 2.0, "isQualified": False},
                        "awayCompetitor": {"id": 7077, "name": "Al Rayyan", "score": 2.0, "isQualified": True},
                    }
                ]
            },
            f"{base}/games/fixtures/?competitions=5832": {"games": []},
            f"{base}/squads/?competitors=7077,7081": {"squads": [], "countries": []},
            f"{base}/game/?gameId=9001": {
                "game": {
                    "id": 9001,
                    "statusText": "After Penalties",
                    "venue": {"name": "Jassim bin Hamad Stadium"},
                    "homeCompetitor": {"id": 7081, "isQualified": False, "lineups": {"members": []}},
                    "awayCompetitor": {"id": 7077, "isQualified": True, "lineups": {"members": []}},
                    "stages": [
                        {"id": 7, "name": "Halftime", "homeCompetitorScore": 1.0, "awayCompetitorScore": 0.0},
                        {"id": 9, "name": "End of 90 Minutes", "homeCompetitorScore": 1.0, "awayCompetitorScore": 1.0},
                        {"id": 10, "name": "Extra Time", "homeCompetitorScore": 2.0, "awayCompetitorScore": 2.0},
                        {"id": 11, "name": "Penalties", "homeCompetitorScore": 4.0, "awayCompetitorScore": 5.0},
                    ],
                    "members": [
                        {"id": 101, "name": "Shamal Forward", "competitorId": 7081},
                        {"id": 202, "name": "Rayyan Striker", "competitorId": 7077},
                    ],
                    "events": [
                        {"gameTime": 35, "addedTime": 0, "stageId": 7, "competitorId": 7081, "playerId": 101, "eventType": {"id": 1, "subTypeId": 1, "subTypeName": "Field Goal"}},
                        {"gameTime": 78, "addedTime": 0, "stageId": 9, "competitorId": 7077, "playerId": 202, "eventType": {"id": 1, "subTypeId": 1, "subTypeName": "Field Goal"}},
                        {"gameTime": 102, "addedTime": 0, "stageId": 10, "competitorId": 7081, "playerId": 101, "eventType": {"id": 1, "subTypeId": 1, "subTypeName": "Field Goal"}},
                        {"gameTime": 118, "addedTime": 2, "stageId": 10, "competitorId": 7077, "playerId": 202, "eventType": {"id": 1, "subTypeId": 1, "subTypeName": "Field Goal"}},
                        # Penalty shootout kicks (stageId=11, gameTime>120) must be excluded from goals
                        {"gameTime": 121, "addedTime": 0, "stageId": 11, "competitorId": 7081, "playerId": 101, "eventType": {"id": 1, "subTypeId": 3, "subTypeName": "Penalty"}},
                        {"gameTime": 122, "addedTime": 0, "stageId": 11, "competitorId": 7077, "playerId": 202, "eventType": {"id": 1, "subTypeId": 3, "subTypeName": "Penalty"}},
                    ],
                }
            },
            f"{base}/game/stats/?games=9001": {"statistics": []},
        }

        collector = Scores365QSLCollector(http_client=FakeCupHttpClient(routes), overrides={})
        season = collector.discover_season(season_label="2026-2027", competition_id="qatar-cup")
        assert season.competition_id == "qatar-cup"
        assert season.competition_format == "knockout"

        res = collector.fetch_round(season, 1)
        assert len(res.matches) == 1
        m = res.matches[0]
        assert m.match_id == "qatar-cup-2026-27-sf-al-shamal-al-rayyan"
        assert m.stage_code == "SF"
        assert m.went_to_extra_time is True
        assert m.penalties_home == 4
        assert m.penalties_away == 5
        assert m.qualified_team_id == "al-rayyan"
        # Only the 4 open-play / ET goals remain; shootout kicks are excluded
        assert len(m.goals) == 4
        assert [g.minute for g in m.goals] == [35, 78, 102, 118]
        assert [g.half for g in m.goals] == [1, 2, 3, 4]
        assert m.goals[3].extra_minute == 2


class TestCupMissingStatsAndQslIsolation:
    def test_cup_match_without_stats_preserves_none_everywhere(self) -> None:
        home = resolve_club("Al Kharitiyat")
        away = resolve_club("Al Waab")
        m = MatchInput(
            match_id="amir-cup-2026-27-prelim-al-kharaitiyat-al-waab",
            competition_id="amir-cup",
            competition_format="knockout",
            round_number=1,
            stage_code="PRELIM",
            stage_name=LocalizedText(ar="الدور التمهيدي", en="Preliminary Round", fr="Tour préliminaire"),
            kickoff_utc=FIXED_TS,
            status=MatchStatus.FINISHED,
            home_team=home,
            away_team=away,
            home_goals=2,
            away_goals=1,
        )
        stage_file = RoundFile(
            season="2026-2027",
            league="Amir Cup",
            competition_id="amir-cup",
            competition_format="knockout",
            round_number=1,
            matches=[m],
        )
        cup = build_cup_output("amir-cup", [stage_file], generated_at=FIXED_TS)
        assert cup.matches_finished == 1
        assert cup.matches_with_xg == 0
        card = cup.matches[0]
        assert card.xg.available is False
        assert card.xg.home is None
        assert card.xg.away is None
        assert card.expected_outcome is None
        assert card.stats.shots_home is None
        assert card.stats.possession_home is None
        assert card.lineups is not None and card.lineups.available is False
        assert card.qfa_quota_match.available is False
        assert card.score.qualified_team_id == "al-kharaitiyat"

    def test_cup_data_never_contaminates_qsl_outputs(self, tmp_path: Path) -> None:
        raw_base = tmp_path / "raw"
        out_without = tmp_path / "out_without_cups"
        out_with = tmp_path / "out_with_cups"

        # 1. Create a minimal QSL round
        sadd = resolve_club("Al-Sadd")
        rayyan = resolve_club("Al-Rayyan")
        qsl_match = MatchInput(
            match_id="qsl-2026-27-r01-al-sadd-al-rayyan",
            round_number=1,
            kickoff_utc=FIXED_TS,
            status=MatchStatus.FINISHED,
            home_team=sadd,
            away_team=rayyan,
            home_goals=2,
            away_goals=1,
            xg_home=1.8,
            xg_away=0.9,
            goals=[
                GoalEvent(minute=15, half=1, team_id=sadd.id, scorer_id="p1", scorer_name="Striker A"),
                GoalEvent(minute=55, half=2, team_id=sadd.id, scorer_id="p1", scorer_name="Striker A"),
                GoalEvent(minute=80, half=2, team_id=rayyan.id, scorer_id="p2", scorer_name="Striker B"),
            ],
            players=[
                PlayerAppearance(
                    player_id="p1",
                    name="Striker A",
                    team_id=sadd.id,
                    category=PlayerCategory.LOCAL,
                    minutes_played=90,
                    started=True,
                    goals=2,
                    rating=8.2,
                ),
                PlayerAppearance(
                    player_id="p2",
                    name="Striker B",
                    team_id=rayyan.id,
                    category=PlayerCategory.FOREIGN,
                    minutes_played=90,
                    started=True,
                    goals=1,
                    rating=7.1,
                ),
            ],
        )
        raw_base.mkdir(parents=True, exist_ok=True)
        (raw_base / "round_01.json").write_text(
            json.dumps(RoundFile(round_number=1, matches=[qsl_match]).model_dump(mode="json")),
            encoding="utf-8",
        )

        # Build WITHOUT cups
        build_all(raw_dir=raw_base, output_dir=out_without, generated_at=FIXED_TS)

        # 2. Add Qatar Cup and Amir Cup raw stage files with high-scoring matches involving the SAME QSL clubs + D2 clubs
        qatar_cup_dir = raw_base / "cups" / "qatar-cup"
        qatar_cup_dir.mkdir(parents=True, exist_ok=True)
        cup_match = MatchInput(
            match_id="qatar-cup-2026-27-f-al-sadd-al-rayyan",
            competition_id="qatar-cup",
            competition_format="knockout",
            round_number=1,
            stage_code="F",
            stage_name=LocalizedText(ar="النهائي", en="Final", fr="Finale"),
            kickoff_utc=FIXED_TS,
            status=MatchStatus.FINISHED,
            home_team=sadd,
            away_team=rayyan,
            home_goals=5,
            away_goals=4,
            went_to_extra_time=True,
            qualified_team_id=sadd.id,
            xg_home=3.5,
            xg_away=3.1,
            players=[
                PlayerAppearance(
                    player_id="p1",
                    name="Striker A",
                    team_id=sadd.id,
                    category=PlayerCategory.LOCAL,
                    minutes_played=120,
                    started=True,
                    goals=5,
                    rating=9.9,
                )
            ],
        )
        (qatar_cup_dir / "stage_01.json").write_text(
            json.dumps(
                RoundFile(
                    league="Qatar Cup",
                    competition_id="qatar-cup",
                    competition_format="knockout",
                    round_number=1,
                    matches=[cup_match],
                ).model_dump(mode="json")
            ),
            encoding="utf-8",
        )

        # Build WITH cups
        build_all(raw_dir=raw_base, output_dir=out_with, generated_at=FIXED_TS)

        # 3. Verify ALL four QSL files are 100% byte-for-byte identical!
        for fname in ("standings.json", "clubs.json", "matches.json", "players.json"):
            assert (out_without / fname).read_text(encoding="utf-8") == (
                out_with / fname
            ).read_text(encoding="utf-8"), f"QSL output {fname} was contaminated by cup data!"

        # 4. Verify cup outputs were generated and validated properly
        index = CompetitionsIndexOutput.model_validate_json(
            (out_with / "competitions.json").read_text(encoding="utf-8")
        )
        assert [c.id for c in index.competitions] == ["qatar-cup", "amir-cup"]
        qc_out = CupOutput.model_validate_json(
            (out_with / "cups" / "qatar-cup.json").read_text(encoding="utf-8")
        )
        assert qc_out.winner is not None and qc_out.winner.id == "al-sadd"
        assert qc_out.leaderboards.top_scorers[0].goals == 5
        assert len(load_cup_stages(raw_base, "qatar-cup")) == 1
