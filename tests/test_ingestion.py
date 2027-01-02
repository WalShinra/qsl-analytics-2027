"""Unit and integration tests for the automated QSL ingestion pipeline (100% mocked, offline)."""

from __future__ import annotations

import json
import re
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Optional

import pytest

from pipeline.ingestion.base import (
    LeagueDataSource,
    RoundSyncResult,
    SeasonContext,
    SourceBlockedError,
)
from pipeline.ingestion.club_registry import (
    CANONICAL_CLUBS,
    make_match_id,
    resolve_club,
    resolve_stadium,
    slugify_club_id,
)
from pipeline.ingestion.qsl_collector import (
    Scores365QSLCollector,
    SofascoreQSLCollector,
    classify_qfa_category,
    load_qfa_overrides,
)
from pipeline.schemas import (
    ClubsOutput,
    MatchesOutput,
    MatchInput,
    MatchStatus,
    PlayerCategory,
    RoundFile,
    StandingsOutput,
)
from pipeline.sync_season import (
    _build_default_factories,
    is_finished_match_complete,
    load_existing_round,
    main as sync_main,
    preserve_complete_finished_matches,
    preserve_existing_xg,
    select_target_rounds,
    sync_with_source,
)


class FakeHttpClient:
    """Deterministic route-matching stub HTTP client for unit tests."""

    def __init__(self, routes: dict[str, Any]) -> None:
        self.routes = routes
        self.calls: list[tuple[str, Optional[dict[str, Any]]]] = []

    def get_json(self, url: str, params: Optional[dict[str, Any]] = None) -> Any:
        self.calls.append((url, params))
        if params and "gameId" in params:
            key = f"{url}?gameId={params['gameId']}"
            if key in self.routes:
                return self.routes[key]
        if params and "games" in params:
            key = f"{url}?games={params['games']}"
            if key in self.routes:
                return self.routes[key]
        if params and "competitions" in params:
            key = f"{url}?competitions={params['competitions']}"
            if key in self.routes:
                return self.routes[key]
        if params and "competitors" in params:
            if "langId" in params:
                lang_key = f"{url}?competitors={params['competitors']}&langId={params['langId']}"
                if lang_key in self.routes:
                    return self.routes[lang_key]
            key = f"{url}?competitors={params['competitors']}"
            if key in self.routes:
                return self.routes[key]
        if url in self.routes:
            return self.routes[url]
        raise AssertionError(f"Unexpected HTTP call: url={url!r} params={params!r}")

    def close(self) -> None:
        pass


# ---------------------------------------------------------------------------
# 1. Club & stadium registry tests
# ---------------------------------------------------------------------------


class TestClubAndStadiumRegistry:
    def test_has_all_twelve_canonical_clubs(self) -> None:
        expected = {
            "al-rayyan",
            "al-duhail",
            "al-sadd",
            "al-shamal",
            "lusail",
            "al-gharafa",
            "al-wakrah",
            "al-arabi",
            "al-ahli",
            "al-shahaniya",
            "qatar-sc",
            "al-sailiya",
        }
        assert set(CANONICAL_CLUBS.keys()) == expected

    def test_canonical_arabic_abbreviations_match_editorial_spec(self) -> None:
        expected_ar = {
            "al-rayyan": "ريان",
            "al-duhail": "دحيل",
            "al-sadd": "السد",
            "al-shamal": "شمال",
            "lusail": "لوسيل",
            "al-gharafa": "غرافة",
            "al-wakrah": "وكرة",
            "al-arabi": "عربي",
            "al-ahli": "أهلي",
            "al-shahaniya": "شحانية",
            "qatar-sc": "قطر",
            "al-sailiya": "سيلية",
        }
        actual = {cid: entry.short_ar for cid, entry in CANONICAL_CLUBS.items()}
        assert actual == expected_ar
        assert CANONICAL_CLUBS["al-gharafa"].name_ar == "الغرافة"

    @pytest.mark.parametrize(
        ("raw_name", "expected_id"),
        [
            ("Al-Duhail SC", "al-duhail"),
            ("Al Duhail", "al-duhail"),
            ("الدحيل", "al-duhail"),
            ("نادي الدحيل", "al-duhail"),
            ("Al-Sadd Sports Club", "al-sadd"),
            ("السد", "al-sadd"),
            ("Al Rayyan SC", "al-rayyan"),
            ("Lusail Sports Club", "lusail"),
            ("Shahaniya SC", "al-shahaniya"),
            ("Al-Shahania", "al-shahaniya"),
            ("Al-Ahli Doha", "al-ahli"),
            ("الاهلي", "al-ahli"),
            ("Al Arabi Doha", "al-arabi"),
            ("Al-Wakra", "al-wakrah"),
            ("Qatar Sports Club", "qatar-sc"),
            ("Al Sailiya", "al-sailiya"),
            ("Al Shamal SC", "al-shamal"),
            ("Al Gharafa SC", "al-gharafa"),
        ],
    )
    def test_alias_resolution(self, raw_name: str, expected_id: str) -> None:
        club = resolve_club(raw_name)
        assert club.id == expected_id
        assert club.name.ar and club.name.en and club.name.fr
        assert club.short_name is not None
        assert club.primary_color and re.fullmatch(r"#[0-9A-Fa-f]{6}", club.primary_color)

    def test_unknown_club_slug_generation(self) -> None:
        club = resolve_club("Al-Markhiya Sports Club (2027)!")
        assert club.id == "al-markhiya-sports-club-2027"
        assert re.fullmatch(r"^[a-z0-9_-]+$", club.id)

        ar_only_slug = slugify_club_id("نادي جديد")
        assert re.fullmatch(r"^[a-z0-9_-]+$", ar_only_slug)
        assert ar_only_slug.startswith("club-")

    def test_stadium_localization(self) -> None:
        st = resolve_stadium("Khalifa International Stadium")
        assert st is not None
        assert st.ar == "استاد خليفة الدولي"
        assert st.en == "Khalifa International Stadium"
        assert st.fr == "Stade international Khalifa"

        unknown = resolve_stadium("Doha Training Pitch 1", name_ar="ملعب تدريب 1")
        assert unknown is not None
        assert unknown.ar == "ملعب تدريب 1"
        paren = resolve_stadium("Thani Bin Jassim Stadium (Al-Gharafah Stadium)")
        assert paren is not None
        assert paren.ar == "استاد ثاني بن جاسم"
        assert paren.en == "Thani bin Jassim Stadium"
        assert resolve_stadium(None) is None

    def test_make_match_id_is_deterministic_and_url_safe(self) -> None:
        mid = make_match_id(12, "lusail", "al-rayyan", "2026-2027")
        assert mid == "qsl-2026-27-r12-lusail-al-rayyan"


# ---------------------------------------------------------------------------
# 2. QFA 2026-2027 classification & overrides tests
# ---------------------------------------------------------------------------


class TestQfaClassification:
    def test_classification_rules(self) -> None:
        assert classify_qfa_category(nationality="QAT", birth_year=1998) == PlayerCategory.LOCAL
        assert classify_qfa_category(nationality="qa", birth_year=1990) == PlayerCategory.LOCAL
        assert classify_qfa_category(nationality="BRA", birth_year=2005) == PlayerCategory.TALENTED
        assert classify_qfa_category(nationality="MAR", birthdate_iso="2006-04-12T00:00:00+00:00") == PlayerCategory.TALENTED
        dob_2007 = int(datetime(2007, 1, 15, tzinfo=timezone.utc).timestamp())
        assert classify_qfa_category(nationality="ESP", dob_timestamp=dob_2007) == PlayerCategory.TALENTED
        assert classify_qfa_category(nationality="BRA", birth_year=2004) == PlayerCategory.FOREIGN
        assert classify_qfa_category(nationality="FRA", birth_year=None) == PlayerCategory.FOREIGN

    def test_overrides_file_missing_does_not_fail(self, tmp_path: Path) -> None:
        assert load_qfa_overrides(tmp_path / "does_not_exist.json") == {}

    def test_overrides_by_id_and_by_name(self, tmp_path: Path) -> None:
        ovr_path = tmp_path / "qfa_overrides.json"
        ovr_path.write_text(
            json.dumps(
                {
                    "by_id": {"999": "local"},
                    "by_name": {"Resident Player": "local"},
                }
            ),
            encoding="utf-8",
        )
        overrides = load_qfa_overrides(ovr_path)
        assert (
            classify_qfa_category(
                player_id="999",
                player_name="Other",
                nationality="BRA",
                birth_year=1995,
                overrides=overrides,
            )
            == PlayerCategory.LOCAL
        )
        assert (
            classify_qfa_category(
                player_id="123",
                player_name="Resident Player",
                nationality="ARG",
                birth_year=1996,
                overrides=overrides,
            )
            == PlayerCategory.LOCAL
        )


# ---------------------------------------------------------------------------
# 3. Sofascore collector parsing tests (xG, stats, goals, lineups, caching)
# ---------------------------------------------------------------------------


def _sofascore_routes(*, include_xg: bool = True, mismatch_goals: bool = False) -> dict[str, Any]:
    base = SofascoreQSLCollector.BASE_URL
    stat_items = [
        {"key": "ballPossession", "homeValue": 58, "awayValue": 42},
        {"key": "totalShotsOnGoal", "homeValue": 14, "awayValue": 8},
        {"key": "shotsOnGoal", "homeValue": 6, "awayValue": 3},
    ]
    if include_xg:
        stat_items.insert(0, {"key": "expectedGoals", "homeValue": "2.15", "awayValue": "0.84"})

    incidents = [
        {
            "incidentType": "goal",
            "incidentClass": "regular",
            "time": 45,
            "addedTime": 2,
            "isHome": True,
            "player": {"id": 101, "name": "Akram Afif"},
            "assist1": {"id": 102, "name": "Boualem Khoukhi"},
        },
        {
            "incidentType": "goal",
            "incidentClass": "ownGoal",
            "time": 67,
            "addedTime": 0,
            "isHome": True,
            "player": {"id": 201, "name": "Defender X"},
        },
        {
            "incidentType": "goal",
            "incidentClass": "penalty",
            "time": 90,
            "addedTime": 4,
            "isHome": False,
            "player": {"id": 202, "name": "Striker Y"},
        },
    ]
    if mismatch_goals:
        incidents = incidents[:1]

    return {
        f"{base}/unique-tournament/825/seasons": {
            "seasons": [{"id": 77001, "year": "26/27", "name": "Stars League 26/27"}]
        },
        f"{base}/unique-tournament/825/season/77001/rounds": {
            "currentRound": {"round": 12},
            "rounds": [{"round": 11}, {"round": 12}],
        },
        f"{base}/unique-tournament/825/season/77001/events/round/12": {
            "events": [
                {
                    "id": 5001,
                    "startTimestamp": int(datetime(2026, 12, 5, 16, 30, tzinfo=timezone.utc).timestamp()),
                    "status": {"type": "finished"},
                    "homeTeam": {"name": "Al Sadd SC"},
                    "awayTeam": {"name": "Al-Duhail SC"},
                    "homeScore": {"display": 2, "current": 2},
                    "awayScore": {"display": 1, "current": 1},
                    "venue": {"stadium": {"name": "Jassim bin Hamad Stadium"}},
                },
                {
                    "id": 5002,
                    "startTimestamp": int(datetime(2026, 12, 6, 16, 30, tzinfo=timezone.utc).timestamp()),
                    "status": {"type": "notstarted"},
                    "homeTeam": {"name": "Lusail Sports Club"},
                    "awayTeam": {"name": "Al Rayyan"},
                },
            ]
        },
        f"{base}/event/5001/statistics": {
            "statistics": [{"period": "ALL", "groups": [{"statisticsItems": stat_items}]}]
        },
        f"{base}/event/5001/incidents": {"incidents": incidents},
        f"{base}/event/5001/lineups": {
            "home": {
                "players": [
                    {
                        "player": {
                            "id": 101,
                            "name": "Akram Afif",
                            "country": {"alpha3": "QAT"},
                            "dateOfBirthTimestamp": int(datetime(1996, 11, 18, tzinfo=timezone.utc).timestamp()),
                        },
                        "substitute": False,
                        "statistics": {"minutesPlayed": 90, "goals": 1, "goalAssist": 0},
                    },
                    {
                        "player": {
                            "id": 103,
                            "name": "Young Talent",
                            "country": {"alpha3": "BRA"},
                            "dateOfBirthTimestamp": int(datetime(2005, 6, 10, tzinfo=timezone.utc).timestamp()),
                        },
                        "substitute": True,
                        "statistics": {"minutesPlayed": 25, "goals": 0, "goalAssist": 1},
                    },
                ]
            },
            "away": {
                "players": [
                    {
                        "player": {
                            "id": 202,
                            "name": "Striker Y",
                            "country": {"alpha3": "FRA"},
                            "dateOfBirthTimestamp": int(datetime(1995, 2, 1, tzinfo=timezone.utc).timestamp()),
                        },
                        "substitute": False,
                        "statistics": {"minutesPlayed": 90, "goals": 1, "goalAssist": 0},
                    },
                ]
            },
        },
    }


class TestSofascoreCollector:
    def test_discovers_and_parses_xg_goals_stoppage_and_qfa_lineups(self) -> None:
        http = FakeHttpClient(_sofascore_routes(include_xg=True))
        collector = SofascoreQSLCollector(http_client=http, overrides={})

        season = collector.discover_season("2026-2027")
        assert season.tournament_id == "825"
        assert season.season_id == "77001"
        assert season.current_round == 12
        assert all("/search/unique-tournaments" not in u for u, _ in http.calls)
        assert any(u.endswith("/unique-tournament/825/seasons") for u, _ in http.calls)

        res = collector.fetch_round(season, 12)
        assert res.fetched_matches == 2
        assert res.cached_matches == 0
        assert res.warnings == []

        by_id = {m.match_id: m for m in res.matches}
        finished = by_id["qsl-2026-27-r12-al-sadd-al-duhail"]
        assert finished.status == MatchStatus.FINISHED
        assert finished.home_goals == 2
        assert finished.away_goals == 1
        assert finished.xg_home == 2.15
        assert finished.xg_away == 0.84
        assert finished.shots_home == 14
        assert finished.shots_away == 8
        assert finished.shots_on_target_home == 6
        assert finished.shots_on_target_away == 3
        assert finished.possession_home == 58.0
        assert finished.possession_away == 42.0
        assert finished.stadium is not None and finished.stadium.ar == "استاد جاسم بن حمد"

        assert len(finished.goals) == 3
        g1, g2, g3 = finished.goals
        assert (g1.minute, g1.extra_minute, g1.half, g1.team_id) == (45, 2, 1, "al-sadd")
        assert g1.assist_name == "Boualem Khoukhi"
        assert g2.is_own_goal is True and g2.team_id == "al-sadd"
        assert (g3.minute, g3.extra_minute, g3.half, g3.is_penalty) == (90, 4, 2, True)

        cats = {p.player_id: p.category for p in finished.players}
        assert cats == {
            "101": PlayerCategory.LOCAL,
            "103": PlayerCategory.TALENTED,
            "202": PlayerCategory.FOREIGN,
        }

        scheduled = by_id["qsl-2026-27-r12-lusail-al-rayyan"]
        assert scheduled.status == MatchStatus.SCHEDULED
        assert scheduled.home_goals is None and scheduled.away_goals is None
        assert scheduled.xg_home is None and scheduled.xg_away is None

    def test_missing_xg_stays_none_never_zero(self) -> None:
        http = FakeHttpClient(_sofascore_routes(include_xg=False))
        collector = SofascoreQSLCollector(http_client=http, overrides={})
        season = collector.discover_season("2026-2027")
        res = collector.fetch_round(season, 12)
        m = next(x for x in res.matches if x.status == MatchStatus.FINISHED)
        assert m.xg_home is None
        assert m.xg_away is None

    def test_goal_count_mismatch_drops_goals_with_warning(self) -> None:
        http = FakeHttpClient(_sofascore_routes(include_xg=True, mismatch_goals=True))
        collector = SofascoreQSLCollector(http_client=http, overrides={})
        season = collector.discover_season("2026-2027")
        res = collector.fetch_round(season, 12)
        m = next(x for x in res.matches if x.status == MatchStatus.FINISHED)
        assert m.goals == []
        assert any("goal events" in w for w in res.warnings)
        # RoundFile must still validate cleanly.
        RoundFile(round_number=12, matches=res.matches)

    def test_headed_flag_configures_non_headless_playwright(self) -> None:
        collector = SofascoreQSLCollector(overrides={}, headed=True)
        try:
            assert collector.http.headless is False
            assert collector.BASE_URL == "https://www.sofascore.com/api/v1"
        finally:
            collector.close()

    def test_playwright_fetch_typeerror_falls_back_to_goto(
        self, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        import sys
        import types
        from pipeline.ingestion.qsl_collector import PoliteHttpClient

        launch_kwargs: dict[str, Any] = {}
        navigated: list[str] = []

        class _FakeResp:
            def __init__(self, status: int, body: str) -> None:
                self.status = status
                self._body = body

            def text(self) -> str:
                return self._body

        class _FakePage:
            def __init__(self, is_api: bool = False) -> None:
                self.is_api = is_api

            def goto(self, url: str, wait_until: str = "domcontentloaded", timeout: int = 20000) -> _FakeResp:
                navigated.append(url)
                if self.is_api:
                    return _FakeResp(200, '{"seasons": [{"id": 98742}]}')
                return _FakeResp(200, "<html><title>Sofascore</title></html>")

            def content(self) -> str:
                return "<html><title>Sofascore</title></html>"

            def evaluate(self, script: str, arg: str) -> dict[str, Any]:
                return {"ok": False, "status": 0, "text": "", "error": "TypeError: Failed to fetch"}

            def close(self) -> None:
                pass

        class _FakeContext:
            def __init__(self) -> None:
                self._count = 0

            def new_page(self) -> _FakePage:
                self._count += 1
                return _FakePage(is_api=self._count > 1)

            def close(self) -> None:
                pass

        class _FakeBrowser:
            def new_context(self, **kwargs: Any) -> _FakeContext:
                return _FakeContext()

            def close(self) -> None:
                pass

        class _FakeChromium:
            def launch(self, **kwargs: Any) -> _FakeBrowser:
                launch_kwargs.update(kwargs)
                return _FakeBrowser()

        class _FakePlaywright:
            chromium = _FakeChromium()

            def stop(self) -> None:
                pass

        class _FakeSyncPlaywrightCM:
            def start(self) -> _FakePlaywright:
                return _FakePlaywright()

        fake_mod = types.ModuleType("playwright.sync_api")
        fake_mod.sync_playwright = lambda: _FakeSyncPlaywrightCM()  # type: ignore[attr-defined]
        monkeypatch.setitem(sys.modules, "playwright.sync_api", fake_mod)

        client = PoliteHttpClient(
            min_delay=0.0,
            max_delay=0.0,
            headless=False,
            browser_origin="https://www.sofascore.com",
        )
        try:
            data = client._fetch_via_playwright(
                "https://www.sofascore.com/api/v1/unique-tournament/825/seasons"
            )
            assert data == {"seasons": [{"id": 98742}]}
            assert launch_kwargs == {"headless": False}
            assert navigated == [
                "https://www.sofascore.com",
                "https://www.sofascore.com/api/v1/unique-tournament/825/seasons",
            ]
        finally:
            client.close()

    def test_cli_accepts_headed_flag(self, tmp_path: Path) -> None:
        raw_dir = tmp_path / "raw"
        out_dir = tmp_path / "out"
        factories = [
            ("sofascore", lambda: SofascoreQSLCollector(http_client=FakeHttpClient(_sofascore_routes()), overrides={})),
        ]
        rc = sync_main(
            ["--round", "12", "--headed", "--raw-dir", str(raw_dir), "--output-dir", str(out_dir)],
            source_factories=factories,
        )
        assert rc == 0


# ---------------------------------------------------------------------------
# 4. 365Scores collector parsing tests
# ---------------------------------------------------------------------------


def _scores365_routes() -> dict[str, Any]:
    base = Scores365QSLCollector.BASE_URL
    return {
        f"{base}/search/": {
            "countries": [{"id": 115, "code": "qa"}],
            "competitions": [{"id": 408, "countryId": 115, "name": "Doha Bank Stars League"}],
        },
        f"{base}/competitions/?competitions=408": {
            "competitions": [{"id": 408, "seasons": [{"num": 55, "name": "2026/2027"}]}]
        },
        f"{base}/games/results/?competitions=408&langId=1&timezoneName=UTC": {
            "games": [
                {
                    "id": 4894478,
                    "seasonNum": 55,
                    "roundNum": 12,
                    "statusGroup": 4,
                    "statusText": "Ended",
                    "startTime": "2026-12-05T15:30:00+00:00",
                    "homeCompetitor": {"id": 57190, "name": "Lusail Sports Club", "score": 1.0},
                    "awayCompetitor": {"id": 7077, "name": "Al Rayyan", "score": 1.0},
                }
            ],
            "paging": {},
        },
        f"{base}/games/fixtures/": {"games": []},
        f"{base}/squads/?competitors=7077,57190": {
            "countries": [{"id": 115, "code": "qa"}, {"id": 2, "code": "ES"}],
            "squads": [
                {
                    "competitorId": 57190,
                    "athletes": [
                        {"id": 6794, "name": "Rodrigo Moreno", "nationalityId": 2, "birthdate": "1991-03-06T00:00:00+00:00"}
                    ],
                },
                {
                    "competitorId": 7077,
                    "athletes": [
                        {"id": 9001, "name": "Young Pro", "nationalityId": 2, "birthdate": "2006-05-01T00:00:00+00:00"}
                    ],
                },
            ],
        },
        f"{base}/game/?gameId=4894478": {
            "game": {
                "venue": {"name": "Khalifa International Stadium"},
                "members": [
                    {"id": 72994, "athleteId": 6794, "name": "Rodrigo Moreno"},
                    {"id": 317938, "athleteId": 9001, "name": "Young Pro"},
                ],
                "events": [
                    {
                        "competitorId": 57190,
                        "stageId": 7,
                        "gameTime": 45.0,
                        "addedTime": 3,
                        "playerId": 72994,
                        "eventType": {"id": 1, "subTypeId": 1, "subTypeName": "Field Goal"},
                    },
                    {
                        "competitorId": 7077,
                        "stageId": 9,
                        "gameTime": 88.0,
                        "addedTime": 0,
                        "playerId": 317938,
                        "eventType": {"id": 1, "subTypeId": 3, "subTypeName": "Penalty"},
                    },
                ],
                "homeCompetitor": {
                    "lineups": {
                        "members": [
                            {
                                "id": 72994,
                                "status": 1,
                                "nationalId": 2,
                                "stats": [
                                    {"type": 30, "value": "90'"},
                                    {"type": 27, "value": "1"},
                                    {"type": 26, "value": "0"},
                                ],
                            }
                        ]
                    }
                },
                "awayCompetitor": {
                    "lineups": {
                        "members": [
                            {
                                "id": 317938,
                                "status": 1,
                                "nationalId": 2,
                                "stats": [
                                    {"type": 30, "value": "90'"},
                                    {"type": 27, "value": "1"},
                                    {"type": 26, "value": "0"},
                                ],
                            }
                        ]
                    }
                },
            }
        },
        f"{base}/game/stats/?games=4894478": {
            "statistics": [
                {"id": 10, "competitorId": 57190, "value": "55%"},
                {"id": 10, "competitorId": 7077, "value": "45%"},
                {"id": 3, "competitorId": 57190, "value": "6"},
                {"id": 3, "competitorId": 7077, "value": "14"},
                {"id": 4, "competitorId": 57190, "value": "3"},
                {"id": 4, "competitorId": 7077, "value": "5"},
            ]
        },
    }


class TestScores365Collector:
    def test_parses_match_without_inventing_xg(self) -> None:
        http = FakeHttpClient(_scores365_routes())
        collector = Scores365QSLCollector(http_client=http, overrides={})
        season = collector.discover_season("2026-2027")
        assert season.tournament_id == "408"
        assert season.season_id == "55"

        res = collector.fetch_round(season, 12)
        assert len(res.matches) == 1
        m = res.matches[0]
        assert m.match_id == "qsl-2026-27-r12-lusail-al-rayyan"
        assert m.xg_home is None
        assert m.xg_away is None
        assert m.possession_home == 55.0 and m.possession_away == 45.0
        assert m.shots_home == 6 and m.shots_away == 14
        assert m.shots_on_target_home == 3 and m.shots_on_target_away == 5
        assert len(m.goals) == 2
        assert m.goals[0].extra_minute == 3 and m.goals[0].half == 1
        assert m.goals[1].is_penalty is True and m.goals[1].half == 2
        cats = {p.name: p.category for p in m.players}
        assert cats == {"Rodrigo Moreno": PlayerCategory.FOREIGN, "Young Pro": PlayerCategory.TALENTED}

    def test_missing_country_code_in_squads_preserves_qatar_local(self) -> None:
        routes = _scores365_routes()
        base = Scores365QSLCollector.BASE_URL
        # Simulate 365Scores omitting 'code' for country 115 in /squads/.
        routes[f"{base}/squads/?competitors=7077,57190"]["countries"] = [
            {"id": 115, "name": "Qatar"},
            {"id": 2, "code": "ES"},
        ]
        routes[f"{base}/game/?gameId=4894478"]["game"]["awayCompetitor"]["lineups"]["members"][0]["nationalId"] = 115
        http = FakeHttpClient(routes)
        collector = Scores365QSLCollector(http_client=http, overrides={})
        season = collector.discover_season("2026-2027")
        res = collector.fetch_round(season, 12)
        cats = {p.name: p.category for p in res.matches[0].players}
        assert cats["Young Pro"] == PlayerCategory.LOCAL

    def test_auto_source_prefers_365scores_then_sofascore(self) -> None:
        factories = _build_default_factories("auto", None)
        assert [name for name, _ in factories] == ["365scores", "sofascore"]

    def test_extracts_advanced_team_stats_formations_and_player_enrichment(self) -> None:
        routes = _scores365_routes()
        base = Scores365QSLCollector.BASE_URL
        game = routes[f"{base}/game/?gameId=4894478"]["game"]
        game["members"][0]["jerseyNumber"] = 19
        game["members"][1]["jerseyNumber"] = 7
        game["homeCompetitor"]["lineups"]["formation"] = "4-2-3-1"
        game["awayCompetitor"]["lineups"]["formation"] = "4-3-3"

        # Home starter: valid rating, full yardFormation, key passes, tackles, ground+aerial duels
        home_member = game["homeCompetitor"]["lineups"]["members"][0]
        home_member["ranking"] = 7.8
        home_member["jerseyNumber"] = None  # must fall back to top-level members[0].jerseyNumber
        home_member["yardFormation"] = {"line": 4, "fieldPosition": 9, "fieldLine": 75, "fieldSide": 20}
        home_member["stats"].extend(
            [
                {"type": 46, "name": "Key Passes", "value": "3"},
                {"type": 39, "name": "Tackles Won", "value": "1/1 (100%)"},
                {"type": 55, "name": "Ground Duels Won", "value": "0/1 (0%)"},
                {"type": 56, "name": "Aerial Duels Won", "value": "5/6 (83%)"},
            ]
        )

        # Away player: -1.0 sentinel rating (must become None), sub yardFormation without fieldSide, direct duels won
        away_member = game["awayCompetitor"]["lineups"]["members"][0]
        away_member["ranking"] = -1.0
        away_member["yardFormation"] = {"line": 5, "fieldPosition": 13}
        away_member["stats"].extend(
            [
                {"type": 150, "name": "Duels Won", "value": "6"},
                {"type": 55, "name": "Ground Duels Won", "value": "2/4 (50%)"},
            ]
        )

        # Add all 6 advanced team stats pairs
        routes[f"{base}/game/stats/?games=4894478"]["statistics"].extend(
            [
                {"id": 24, "name": "Big Chances Created", "competitorId": 57190, "value": "2"},
                {"id": 24, "name": "Big Chances Created", "competitorId": 7077, "value": "4"},
                {"id": 36, "name": "Big Chances Missed", "competitorId": 57190, "value": "1"},
                {"id": 36, "name": "Big Chances Missed", "competitorId": 7077, "value": "2"},
                {"id": 146, "name": "Shots Inside The Box", "competitorId": 57190, "value": "3"},
                {"id": 146, "name": "Shots Inside The Box", "competitorId": 7077, "value": "10"},
                {"id": 147, "name": "Shots Outside The Box", "competitorId": 57190, "value": "3"},
                {"id": 147, "name": "Shots Outside The Box", "competitorId": 7077, "value": "4"},
                {"id": 80, "name": "Passes Into Final Third", "competitorId": 57190, "value": "74"},
                {"id": 80, "name": "Passes Into Final Third", "competitorId": 7077, "value": "52"},
                {"id": 46, "name": "Key Passes", "competitorId": 57190, "value": "5"},
                {"id": 46, "name": "Key Passes", "competitorId": 7077, "value": "11"},
            ]
        )

        http = FakeHttpClient(routes)
        collector = Scores365QSLCollector(http_client=http, overrides={})
        season = collector.discover_season("2026-2027")
        res = collector.fetch_round(season, 12)
        m = res.matches[0]

        assert m.formation_home == "4-2-3-1"
        assert m.formation_away == "4-3-3"
        assert m.big_chances_home == 2 and m.big_chances_away == 4
        assert m.big_chances_missed_home == 1 and m.big_chances_missed_away == 2
        assert m.shots_inside_box_home == 3 and m.shots_inside_box_away == 10
        assert m.shots_outside_box_home == 3 and m.shots_outside_box_away == 4
        assert m.passes_final_third_home == 74 and m.passes_final_third_away == 52
        assert m.key_passes_home == 5 and m.key_passes_away == 11

        by_name = {p.name: p for p in m.players}
        rodrigo = by_name["Rodrigo Moreno"]
        assert rodrigo.rating == 7.8
        assert rodrigo.jersey_number == 19
        assert rodrigo.position_line == 4
        assert rodrigo.field_position == 9
        assert rodrigo.field_side == 20
        assert rodrigo.key_passes == 3
        assert rodrigo.tackles == 1
        assert rodrigo.duels_won == 5

        young = by_name["Young Pro"]
        assert young.rating is None
        assert young.jersey_number == 7
        assert young.position_line == 5
        assert young.field_position == 13
        assert young.field_side is None
        assert young.key_passes == 0
        assert young.tackles == 0
        assert young.duels_won == 6

    def test_omitted_key_passes_and_tackles_zero_only_when_individual_stats_exist(self) -> None:
        routes = _scores365_routes()
        base = Scores365QSLCollector.BASE_URL
        game = routes[f"{base}/game/?gameId=4894478"]["game"]

        # Home player has ONLY basic stats (30, 27, 26) and no rating -> keep None.
        home_member = game["homeCompetitor"]["lineups"]["members"][0]
        home_member["ranking"] = -1.0
        home_member["stats"] = [
            {"type": 30, "value": "90'"},
            {"type": 27, "value": "1"},
            {"type": 26, "value": "0"},
        ]

        # Away player has a rating (7.2) with omitted key passes & tackles -> default to 0.
        away_member = game["awayCompetitor"]["lineups"]["members"][0]
        away_member["ranking"] = 7.2
        away_member["stats"] = [
            {"type": 30, "value": "90'"},
            {"type": 27, "value": "1"},
            {"type": 26, "value": "0"},
        ]

        http = FakeHttpClient(routes)
        collector = Scores365QSLCollector(http_client=http, overrides={})
        season = collector.discover_season("2026-2027")
        res = collector.fetch_round(season, 12)
        by_name = {p.name: p for p in res.matches[0].players}

        assert by_name["Rodrigo Moreno"].key_passes is None
        assert by_name["Rodrigo Moreno"].tackles is None
        assert by_name["Rodrigo Moreno"].shots is None
        assert by_name["Rodrigo Moreno"].passes_completed is None
        assert by_name["Rodrigo Moreno"].dribbles_won is None
        assert by_name["Rodrigo Moreno"].interceptions is None
        assert by_name["Young Pro"].key_passes == 0
        assert by_name["Young Pro"].tackles == 0
        assert by_name["Young Pro"].shots == 0
        assert by_name["Young Pro"].passes_completed == 0
        assert by_name["Young Pro"].dribbles_won == 0
        assert by_name["Young Pro"].interceptions == 0

    def test_extracts_position_group_and_scouting_stats_without_sub_misclassification(self) -> None:
        routes = _scores365_routes()
        base = Scores365QSLCollector.BASE_URL
        game = routes[f"{base}/game/?gameId=4894478"]["game"]

        # Home starter: explicit position dict + full scouting stats including fraction formats.
        home_member = game["homeCompetitor"]["lineups"]["members"][0]
        home_member["position"] = {"id": 4, "name": "Attacker"}
        home_member["yardFormation"] = {"line": 4, "fieldPosition": 11, "fieldSide": 50}
        home_member["stats"].extend(
            [
                {"type": 3, "name": "Total Shots", "value": "5"},
                {"type": 19, "name": "Passes Completed", "value": "12/15 (80%)"},
                {"type": 54, "name": "Successful Dribbles", "value": "2/3 (67%)"},
                {"type": 41, "name": "Interceptions", "value": "1"},
            ]
        )

        # Away substitute: NO position object, yardFormation.line=5 (must NOT become FWD).
        away_member = game["awayCompetitor"]["lineups"]["members"][0]
        away_member["status"] = 2
        away_member["position"] = None
        away_member["yardFormation"] = {"line": 5, "fieldPosition": 13}

        # Add a home starter defender without position object -> fallback to yardFormation.line=2 -> DEF.
        game["members"].append({"id": 90010, "name": "Line Defender"})
        game["homeCompetitor"]["lineups"]["members"].append(
            {
                "id": 90010,
                "status": 1,
                "nationalId": 2,
                "ranking": 6.9,
                "yardFormation": {"line": 2, "fieldPosition": 3, "fieldSide": 33},
                "stats": [{"type": 30, "value": "90'"}],
            }
        )

        http = FakeHttpClient(routes)
        collector = Scores365QSLCollector(http_client=http, overrides={})
        season = collector.discover_season("2026-2027")
        res = collector.fetch_round(season, 12)
        by_name = {p.name: p for p in res.matches[0].players}

        rodrigo = by_name["Rodrigo Moreno"]
        assert rodrigo.position_group == "FWD"
        assert rodrigo.shots == 5
        assert rodrigo.passes_completed == 12
        assert rodrigo.pass_accuracy == 80.0
        assert rodrigo.dribbles_won == 2
        assert rodrigo.interceptions == 1

        # Sub with line=5 and no position metadata must stay None.
        assert by_name["Young Pro"].position_group is None

        # Starter with line=2 and no position metadata falls back cleanly to DEF.
        defender = by_name["Line Defender"]
        assert defender.position_group == "DEF"
        assert defender.shots == 0
        assert defender.passes_completed == 0
        assert defender.pass_accuracy is None
        assert defender.dribbles_won == 0
        assert defender.interceptions == 0

    def test_extracts_pass_accuracy_formats_and_zero_attempts_edge_case(self) -> None:
        routes = _scores365_routes()
        base = Scores365QSLCollector.BASE_URL
        game = routes[f"{base}/game/?gameId=4894478"]["game"]

        # Home player: fraction without percentage ("3/4") -> computed 75.0%
        game["homeCompetitor"]["lineups"]["members"][0]["stats"].append(
            {"type": 19, "name": "Passes Completed", "value": "3/4"}
        )
        # Away player: 0/0 passes -> must remain None (never 0.0)
        game["awayCompetitor"]["lineups"]["members"][0]["stats"].append(
            {"type": 19, "name": "Passes Completed", "value": "0/0 (0%)"}
        )
        # Extra player with dedicated Pass Accuracy stat
        game["members"].append({"id": 90011, "name": "Dedicated Acc"})
        game["homeCompetitor"]["lineups"]["members"].append(
            {
                "id": 90011,
                "status": 1,
                "nationalId": 2,
                "ranking": 7.1,
                "stats": [
                    {"type": 30, "value": "90'"},
                    {"type": 19, "name": "Passes Completed", "value": "20"},
                    {"type": 999, "name": "Pass Accuracy", "value": "88.5%"},
                ],
            }
        )

        http = FakeHttpClient(routes)
        collector = Scores365QSLCollector(http_client=http, overrides={})
        season = collector.discover_season("2026-2027")
        res = collector.fetch_round(season, 12)
        by_name = {p.name: p for p in res.matches[0].players}

        assert by_name["Rodrigo Moreno"].passes_completed == 3
        assert by_name["Rodrigo Moreno"].pass_accuracy == 75.0
        assert by_name["Young Pro"].passes_completed == 0
        assert by_name["Young Pro"].pass_accuracy is None
        assert by_name["Dedicated Acc"].passes_completed == 20
        assert by_name["Dedicated Acc"].pass_accuracy == 88.5

    def test_extracts_arabic_names_birth_year_gk_stats_and_squad_qat_priority(self) -> None:
        routes = _scores365_routes()
        base = Scores365QSLCollector.BASE_URL
        routes[f"{base}/squads/?competitors=7077,57190&langId=27"] = {
            "squads": [
                {
                    "competitorId": 57190,
                    "athletes": [{"id": 6794, "name": "رودريغو مورينو"}],
                },
                {
                    "competitorId": 7077,
                    "athletes": [
                        {"id": 9001, "name": "لاعب شاب"},
                        {"id": 9002, "name": "محمد البكري"},
                    ],
                },
            ]
        }
        # Add dual-nationality / squad-QAT goalkeeper on away side
        routes[f"{base}/squads/?competitors=7077,57190"]["squads"][1]["athletes"].append(
            {
                "id": 9002,
                "name": "Mohammed Al Bakri",
                "nationalityId": 115,
                "birthdate": "1997-03-28T00:00:00+00:00",
            }
        )
        game = routes[f"{base}/game/?gameId=4894478"]["game"]
        game["members"].append({"id": 4644826, "athleteId": 9002, "name": "Mohammed Al Bakri"})
        game["events"][0]["extraPlayers"] = [4644826]
        game["awayCompetitor"]["lineups"]["members"].append(
            {
                "id": 4644826,
                "status": 1,
                "nationalId": -1,  # sentinel missing nationalId -> must resolve QAT from squad
                "ranking": 7.4,
                "yardFormation": {"line": 1, "fieldPosition": 1, "fieldSide": 50},
                "stats": [
                    {"type": 30, "value": "90'"},
                    {"type": 23, "name": "Goalkeeper Saves", "value": "5"},
                    {"type": 35, "name": "Goals Conceded", "value": "1"},
                ],
            }
        )

        http = FakeHttpClient(routes)
        collector = Scores365QSLCollector(http_client=http, overrides={})
        season = collector.discover_season("2026-2027")
        res = collector.fetch_round(season, 12)
        match = res.matches[0]
        by_name = {p.name: p for p in match.players}

        rodrigo = by_name["Rodrigo Moreno"]
        assert rodrigo.name_ar == "رودريغو مورينو"
        assert rodrigo.birth_year == 1991
        assert rodrigo.nationality == "ES"

        young = by_name["Young Pro"]
        assert young.name_ar == "لاعب شاب"
        assert young.birth_year == 2006

        gk = by_name["Mohammed Al Bakri"]
        assert gk.name_ar == "محمد البكري"
        assert gk.birth_year == 1997
        assert gk.nationality == "QAT"
        assert gk.category == PlayerCategory.LOCAL
        assert gk.position_group == "GK"
        assert gk.saves == 5
        assert gk.goals_conceded == 1

        assert match.goals[0].scorer_name_ar == "رودريغو مورينو"
        assert match.goals[0].assist_name_ar == "محمد البكري"
        assert match.goals[1].scorer_name_ar == "لاعب شاب"


class TestLocalLogosAndFetcher:
    def test_canonical_clubs_default_to_local_logo_path(self) -> None:
        for cid in CANONICAL_CLUBS:
            club = resolve_club(cid)
            assert club.logo_url == f"/logos/{cid}.png"

        d2_club = resolve_club("Al-Markhiya Sports Club")
        assert d2_club.id == "al-markhiya"
        assert d2_club.logo_url == "/logos/al-markhiya.png"

        unknown = resolve_club("Unregistered Club FC")
        assert unknown.logo_url is None

    def test_fetch_logos_downloads_once_and_skips_on_rerun(self, tmp_path: Path) -> None:
        from pipeline.fetch_logos import PNG_SIGNATURE, fetch_club_logos

        fake_png = PNG_SIGNATURE + (b"\x00" * 200)
        standings_rows = [
            {
                "competitor": {
                    "id": 1000 + idx,
                    "name": entry.name_en,
                    "imageVersion": idx + 1,
                }
            }
            for idx, entry in enumerate(CANONICAL_CLUBS.values())
        ]

        class _FakeResp:
            def __init__(self, status_code: int, payload: Any = None, content: bytes = b"") -> None:
                self.status_code = status_code
                self._payload = payload
                self.content = content

            def json(self) -> Any:
                return self._payload

        class _FakeSession:
            def __init__(self) -> None:
                self.urls: list[str] = []

            def get(self, url: str, headers: Any = None, timeout: int = 20) -> _FakeResp:
                self.urls.append(url)
                if "/standings/" in url:
                    return _FakeResp(200, payload={"standings": [{"rows": standings_rows}]})
                if "imagecache.365scores.com" in url:
                    return _FakeResp(200, content=fake_png)
                return _FakeResp(404)

            def close(self) -> None:
                pass

        # 1st run: downloads all 12 PNGs.
        s1 = _FakeSession()
        res1 = fetch_club_logos(output_dir=tmp_path, session=s1, delay=0.0)
        assert len(res1) == 12
        assert all(v == "downloaded" for v in res1.values())
        for cid in CANONICAL_CLUBS:
            path = tmp_path / f"{cid}.png"
            assert path.is_file()
            assert path.read_bytes().startswith(PNG_SIGNATURE)

        # 2nd run without force: ZERO HTTP calls (idempotent).
        s2 = _FakeSession()
        res2 = fetch_club_logos(output_dir=tmp_path, session=s2, delay=0.0)
        assert len(res2) == 12
        assert all(v == "skipped" for v in res2.values())
        assert s2.urls == []

        # 3rd run with force=True: re-downloads all 12.
        s3 = _FakeSession()
        res3 = fetch_club_logos(output_dir=tmp_path, session=s3, delay=0.0, force=True)
        assert all(v == "downloaded" for v in res3.values())
        assert sum(1 for u in s3.urls if "imagecache.365scores.com" in u) == 12

    def test_fetch_player_photos_matches_club_squad_and_skips_missing_404(
        self, tmp_path: Path
    ) -> None:
        from pipeline.fetch_logos import PNG_SIGNATURE
        from pipeline.fetch_player_photos import (
            build_player_photo_url,
            fetch_player_photos,
        )

        raw_dir = tmp_path / "raw"
        raw_dir.mkdir()
        out_dir = tmp_path / "players"

        al_sadd = resolve_club("al-sadd")
        al_rayyan = resolve_club("al-rayyan")
        rf = RoundFile(
            round_number=1,
            matches=[
                MatchInput(
                    match_id="qsl-2026-27-r01-al-sadd-al-rayyan",
                    round_number=1,
                    kickoff_utc=datetime(2026, 8, 15, 17, 0, tzinfo=timezone.utc),
                    status=MatchStatus.FINISHED,
                    home_team=al_sadd,
                    away_team=al_rayyan,
                    home_goals=1,
                    away_goals=0,
                    players=[
                        {
                            "player_id": "613844",
                            "name": "Akram Afif",
                            "team_id": "al-sadd",
                            "category": "local",
                            "birth_year": 1996,
                            "minutes_played": 90,
                            "started": True,
                        },
                        {
                            "player_id": "999999",
                            "name": "Youth Debutant",
                            "team_id": "al-rayyan",
                            "category": "local",
                            "birth_year": 2007,
                            "minutes_played": 12,
                            "started": False,
                        },
                    ],
                )
            ],
        )
        (raw_dir / "round_01.json").write_text(rf.model_dump_json(), encoding="utf-8")

        fake_png = PNG_SIGNATURE + (b"\x00" * 200)
        standings_rows = [
            {"competitor": {"id": 6992, "name": "Al-Sadd", "imageVersion": 1}},
            {"competitor": {"id": 7077, "name": "Al-Rayyan", "imageVersion": 1}},
        ]
        squads_payload = {
            "squads": [
                {
                    "competitorId": 6992,
                    "athletes": [
                        {
                            "id": 44951,
                            "name": "Akram Afif",
                            "birthdate": "1996-11-18T00:00:00+00:00",
                            "imageVersion": 14,
                        }
                    ],
                },
                {
                    "competitorId": 7077,
                    "athletes": [
                        {
                            "id": 44951999,
                            "name": "Akram Afif",  # homonym at different club must NOT match al-sadd!
                            "birthdate": "2001-01-01T00:00:00+00:00",
                            "imageVersion": 1,
                        },
                        {
                            "id": 888111,
                            "name": "Youth Debutant",
                            "birthdate": "2007-05-01T00:00:00+00:00",
                            "imageVersion": 0,
                        },
                    ],
                },
            ]
        }

        class _FakeResp:
            def __init__(self, status_code: int, payload: Any = None, content: bytes = b"") -> None:
                self.status_code = status_code
                self._payload = payload
                self.content = content

            def json(self) -> Any:
                return self._payload

        class _FakeSession:
            def __init__(self) -> None:
                self.urls: list[str] = []

            def get(self, url: str, headers: Any = None, timeout: int = 20) -> _FakeResp:
                self.urls.append(url)
                if "/standings/" in url:
                    return _FakeResp(200, payload={"standings": [{"rows": standings_rows}]})
                if "/games/" in url:
                    return _FakeResp(200, payload={"games": []})
                if "/squads/" in url:
                    return _FakeResp(200, payload=squads_payload)
                if url == build_player_photo_url(44951, 14):
                    return _FakeResp(200, content=fake_png)
                return _FakeResp(404)

            def close(self) -> None:
                pass

        sess = _FakeSession()
        res = fetch_player_photos(raw_dir=raw_dir, output_dir=out_dir, session=sess, delay=0.0)
        assert res == {"613844": "downloaded", "999999": "missing"}
        assert (out_dir / "613844.png").is_file()
        assert not (out_dir / "999999.png").exists()


# ---------------------------------------------------------------------------
# 5. Incremental sync, xG preservation safeguard, and end-to-end CLI tests
# ---------------------------------------------------------------------------


class _BlockedSource(LeagueDataSource):
    @property
    def source_name(self) -> str:
        return "sofascore"

    def discover_season(self, season_label: str = "2026-2027") -> SeasonContext:
        raise SourceBlockedError("403 Forbidden")

    def fetch_round(
        self,
        season: SeasonContext,
        round_number: int,
        existing_finished: Optional[dict[str, MatchInput]] = None,
        force: bool = False,
    ) -> RoundSyncResult:
        raise AssertionError("Should not be called")


class TestSyncAndSafeguards:
    def test_incremental_sync_skips_finished_match_details_unless_forced(self, tmp_path: Path) -> None:
        raw_dir = tmp_path / "raw"
        out_dir = tmp_path / "out"

        http1 = FakeHttpClient(_sofascore_routes(include_xg=True))
        c1 = SofascoreQSLCollector(http_client=http1, overrides={})
        sync_with_source(c1, raw_dir=raw_dir, output_dir=out_dir, round_number=12, force=False)
        detail_calls_first = [u for u, _ in http1.calls if "/event/5001/" in u]
        assert len(detail_calls_first) == 3

        # Second sync without --force: ZERO detail calls on finished match 5001.
        http2 = FakeHttpClient(_sofascore_routes(include_xg=True))
        c2 = SofascoreQSLCollector(http_client=http2, overrides={})
        rep2 = sync_with_source(c2, raw_dir=raw_dir, output_dir=out_dir, round_number=12, force=False)
        detail_calls_second = [u for u, _ in http2.calls if "/event/5001/" in u]
        assert detail_calls_second == []
        assert rep2.cached_matches == 1
        assert rep2.fetched_matches == 1

        # Third sync WITH --force: re-fetches finished match 5001.
        http3 = FakeHttpClient(_sofascore_routes(include_xg=True))
        c3 = SofascoreQSLCollector(http_client=http3, overrides={})
        rep3 = sync_with_source(c3, raw_dir=raw_dir, output_dir=out_dir, round_number=12, force=True)
        detail_calls_third = [u for u, _ in http3.calls if "/event/5001/" in u]
        assert len(detail_calls_third) == 3
        assert rep3.cached_matches == 0
        assert rep3.fetched_matches == 2

    def test_preserve_existing_xg_on_force_or_fallback(self, tmp_path: Path) -> None:
        raw_dir = tmp_path / "raw"
        out_dir = tmp_path / "out"

        # Seed round_12.json with real xG values (e.g., from an earlier Sofascore sync).
        http_xg = FakeHttpClient(_sofascore_routes(include_xg=True))
        c_xg = SofascoreQSLCollector(http_client=http_xg, overrides={})
        sync_with_source(c_xg, raw_dir=raw_dir, output_dir=out_dir, round_number=12, force=False)

        # Force re-sync with a payload where xG is None (simulating fallback or transient omission).
        http_no_xg = FakeHttpClient(_sofascore_routes(include_xg=False))
        c_no_xg = SofascoreQSLCollector(http_client=http_no_xg, overrides={})
        rep = sync_with_source(c_no_xg, raw_dir=raw_dir, output_dir=out_dir, round_number=12, force=True)
        assert rep.xg_preserved_count == 1
        assert any("preserved existing xG" in w for w in rep.warnings)

        reloaded = RoundFile.model_validate_json((raw_dir / "round_12.json").read_text(encoding="utf-8"))
        finished = next(m for m in reloaded.matches if m.status == MatchStatus.FINISHED)
        assert finished.xg_home == 2.15
        assert finished.xg_away == 0.84

    def test_cli_auto_fallback_and_full_analytics_build(
        self, tmp_path: Path, capsys: pytest.CaptureFixture[str]
    ) -> None:
        raw_dir = tmp_path / "raw"
        out_dir = tmp_path / "out"

        factories = [
            ("sofascore", lambda: _BlockedSource()),
            ("365scores", lambda: Scores365QSLCollector(http_client=FakeHttpClient(_scores365_routes()), overrides={})),
        ]
        rc = sync_main(
            [
                "--round",
                "12",
                "--raw-dir",
                str(raw_dir),
                "--output-dir",
                str(out_dir),
            ],
            source_factories=factories,
        )
        assert rc == 0

        stdout = capsys.readouterr().out
        assert "Source used          : 365scores" in stdout
        assert "Rounds synchronized  : 1 (12)" in stdout

        round_data = RoundFile.model_validate_json((raw_dir / "round_12.json").read_text(encoding="utf-8"))
        standings = StandingsOutput.model_validate_json((out_dir / "standings.json").read_text(encoding="utf-8"))
        clubs = ClubsOutput.model_validate_json((out_dir / "clubs.json").read_text(encoding="utf-8"))
        matches = MatchesOutput.model_validate_json((out_dir / "matches.json").read_text(encoding="utf-8"))

        assert round_data.round_number == 12
        assert standings.matches_finished == 1
        assert standings.matches_with_xg == 0
        assert clubs.clubs_count == 2
        assert matches.matches_count == 1
        assert matches.matches[0].xg.available is False

    def test_preserve_existing_xg_direct_helper(self) -> None:
        http = FakeHttpClient(_sofascore_routes(include_xg=True))
        c = SofascoreQSLCollector(http_client=http, overrides={})
        season = c.discover_season("2026-2027")
        m_with_xg = next(m for m in c.fetch_round(season, 12).matches if m.status == MatchStatus.FINISHED)
        m_without_xg = m_with_xg.model_copy(update={"xg_home": None, "xg_away": None})

        merged, count, notes = preserve_existing_xg([m_without_xg], {m_with_xg.match_id: m_with_xg})
        assert count == 1
        assert len(notes) == 1
        assert merged[0].xg_home == m_with_xg.xg_home
        assert merged[0].xg_away == m_with_xg.xg_away

    def test_fixtures_pagination_follows_next_page(self) -> None:
        routes = _scores365_routes()
        base = Scores365QSLCollector.BASE_URL
        routes[f"{base}/games/fixtures/"] = {
            "games": [
                {
                    "id": 4900001,
                    "seasonNum": 55,
                    "roundNum": 20,
                    "statusGroup": 2,
                    "statusText": "Scheduled",
                    "startTime": "2027-03-06T15:30:00+00:00",
                    "homeCompetitor": {"id": 57190, "name": "Lusail Sports Club"},
                    "awayCompetitor": {"id": 7077, "name": "Al Rayyan"},
                }
            ],
            "paging": {"nextPage": "/web/games/fixtures/?competitions=408&page=2"},
        }
        routes["https://webws.365scores.com/web/games/fixtures/?competitions=408&page=2"] = {
            "games": [
                {
                    "id": 4900002,
                    "seasonNum": 55,
                    "roundNum": 21,
                    "statusGroup": 2,
                    "statusText": "Scheduled",
                    "startTime": "2027-03-13T15:30:00+00:00",
                    "homeCompetitor": {"id": 7077, "name": "Al Rayyan"},
                    "awayCompetitor": {"id": 57190, "name": "Lusail Sports Club"},
                }
            ],
            "paging": {},
        }

        http = FakeHttpClient(routes)
        collector = Scores365QSLCollector(http_client=http, overrides={})
        season = collector.discover_season("2026-2027")
        assert 20 in season.available_rounds
        assert 21 in season.available_rounds
        res_r21 = collector.fetch_round(season, 21)
        assert len(res_r21.matches) == 1
        assert res_r21.matches[0].status == MatchStatus.SCHEDULED

    def test_incomplete_finished_match_is_not_cached_and_gets_refetched(self, tmp_path: Path) -> None:
        raw_dir = tmp_path / "raw"
        out_dir = tmp_path / "out"

        # Seed round_12.json with a finished match missing stats and lineups (just after full-time).
        al_sadd = resolve_club("al-sadd")
        al_duhail = resolve_club("al-duhail")
        incomplete_match = MatchInput(
            match_id="qsl-2026-27-r12-al-sadd-al-duhail",
            round_number=12,
            kickoff_utc=datetime(2026, 12, 5, 16, 30, tzinfo=timezone.utc),
            status=MatchStatus.FINISHED,
            home_team=al_sadd,
            away_team=al_duhail,
            home_goals=2,
            away_goals=1,
            players=[],
        )
        assert is_finished_match_complete(incomplete_match) is False
        raw_dir.mkdir(parents=True, exist_ok=True)
        (raw_dir / "round_12.json").write_text(
            RoundFile(round_number=12, matches=[incomplete_match]).model_dump_json(indent=2),
            encoding="utf-8",
        )

        # Incremental sync without --force MUST re-fetch the incomplete finished match.
        http = FakeHttpClient(_sofascore_routes(include_xg=True))
        collector = SofascoreQSLCollector(http_client=http, overrides={})
        rep = sync_with_source(collector, raw_dir=raw_dir, output_dir=out_dir, round_number=12, force=False)
        assert rep.cached_matches == 0
        assert rep.fetched_matches == 2
        reloaded = RoundFile.model_validate_json((raw_dir / "round_12.json").read_text(encoding="utf-8"))
        finished = next(m for m in reloaded.matches if m.status == MatchStatus.FINISHED)
        assert is_finished_match_complete(finished) is True
        assert len(finished.players) == 3

    def test_refresh_recent_hours_refetches_recent_and_caches_older(self, tmp_path: Path) -> None:
        raw_dir = tmp_path / "raw"
        out_dir = tmp_path / "out"

        http1 = FakeHttpClient(_sofascore_routes(include_xg=True))
        c1 = SofascoreQSLCollector(http_client=http1, overrides={})
        sync_with_source(c1, raw_dir=raw_dir, output_dir=out_dir, round_number=12, force=False)

        # Kickoff in fixture is 2026-12-05T16:30:00Z.
        # 12 hours later with refresh_recent_hours=48 -> NOT cached (re-fetched).
        within_window = datetime(2026, 12, 6, 4, 30, tzinfo=timezone.utc)
        _, cached_within = load_existing_round(raw_dir, 12, refresh_recent_hours=48.0, now=within_window)
        assert cached_within == {}

        http2 = FakeHttpClient(_sofascore_routes(include_xg=True))
        c2 = SofascoreQSLCollector(http_client=http2, overrides={})
        rep2 = sync_with_source(
            c2,
            raw_dir=raw_dir,
            output_dir=out_dir,
            round_number=12,
            refresh_recent_hours=48.0,
            now=within_window,
        )
        assert rep2.cached_matches == 0
        assert any("/event/5001/" in u for u, _ in http2.calls)

        # 72 hours later with refresh_recent_hours=48 -> cached (zero detail calls).
        outside_window = datetime(2026, 12, 8, 16, 30, tzinfo=timezone.utc)
        http3 = FakeHttpClient(_sofascore_routes(include_xg=True))
        c3 = SofascoreQSLCollector(http_client=http3, overrides={})
        rep3 = sync_with_source(
            c3,
            raw_dir=raw_dir,
            output_dir=out_dir,
            round_number=12,
            refresh_recent_hours=48.0,
            now=outside_window,
        )
        assert rep3.cached_matches == 1
        assert not any("/event/5001/" in u for u, _ in http3.calls)

    def test_preserve_complete_finished_match_on_transient_outage(self) -> None:
        http = FakeHttpClient(_sofascore_routes(include_xg=True))
        c = SofascoreQSLCollector(http_client=http, overrides={})
        season = c.discover_season("2026-2027")
        complete = next(m for m in c.fetch_round(season, 12).matches if m.status == MatchStatus.FINISHED)
        degraded = complete.model_copy(
            update={
                "players": [],
                "shots_home": None,
                "shots_away": None,
                "possession_home": None,
                "possession_away": None,
            }
        )

        merged, notes = preserve_complete_finished_matches([degraded], {complete.match_id: complete})
        assert len(notes) == 1
        assert merged[0] == complete

    def test_empty_round_response_does_not_overwrite_existing_file(self, tmp_path: Path) -> None:
        raw_dir = tmp_path / "raw"
        out_dir = tmp_path / "out"

        http1 = FakeHttpClient(_sofascore_routes(include_xg=True))
        c1 = SofascoreQSLCollector(http_client=http1, overrides={})
        sync_with_source(c1, raw_dir=raw_dir, output_dir=out_dir, round_number=12, force=False)
        before_text = (raw_dir / "round_12.json").read_text(encoding="utf-8")

        empty_routes = _sofascore_routes(include_xg=True)
        empty_routes[f"{SofascoreQSLCollector.BASE_URL}/unique-tournament/825/season/77001/events/round/12"] = {
            "events": []
        }
        http2 = FakeHttpClient(empty_routes)
        c2 = SofascoreQSLCollector(http_client=http2, overrides={})
        rep = sync_with_source(c2, raw_dir=raw_dir, output_dir=out_dir, round_number=12, force=False)
        assert any("provider returned 0 matches" in w for w in rep.warnings)
        assert (raw_dir / "round_12.json").read_text(encoding="utf-8") == before_text

    def test_select_target_rounds_latest_and_upcoming_modes(self) -> None:
        season = SeasonContext(
            tournament_id="408",
            season_id="55",
            season_label="2026-2027",
            league_name="Qatar Stars League",
            available_rounds=[11, 12, 13, 14, 15],
            current_round=12,
        )
        assert select_target_rounds(season, latest=True, include_upcoming=False) == [12]
        assert select_target_rounds(season, latest=True, include_upcoming=True) == [12, 13, 14, 15]
        assert select_target_rounds(season, latest=False, include_upcoming=False) == [11, 12]
        assert select_target_rounds(season, latest=False, include_upcoming=True) == [11, 12, 13, 14, 15]

