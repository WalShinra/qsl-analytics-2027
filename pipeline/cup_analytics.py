"""Cup analytics builder for official Qatari knockout and group-knockout competitions.

Strictly isolated from QSL league outputs: reads only ``data/raw/cups/<competition_id>/``
and emits ``web/public/data/competitions.json`` plus ``web/public/data/cups/<id>.json``.
"""

from __future__ import annotations

import json
from dataclasses import dataclass, field
from datetime import datetime, timezone
from pathlib import Path
from typing import Literal, Optional

from pydantic import BaseModel

from pipeline.analytics import (
    _aggregate_xg_source,
    _round2,
    _summarize_team_quota,
    build_match_lineups,
    compute_poisson_match_probabilities,
    format_display_minute,
    get_time_interval,
    resolve_match_xg,
)
from pipeline.ingestion.competition_registry import (
    ACTIVE_CUP_IDS,
    COMPETITIONS,
    CompetitionEntry,
    get_competition,
    get_stage_order,
    normalize_stage,
)
from pipeline.schemas import (
    ClubRef,
    CompetitionIndexEntry,
    CompetitionsIndexOutput,
    CupGroupRow,
    CupGroupTable,
    CupLeaderboards,
    CupOutput,
    CupPlayerStatRow,
    CupStageBlock,
    CupStatus,
    EnrichedGoalEvent,
    LocalizedText,
    MatchCard,
    MatchExpectedOutcome,
    MatchInput,
    MatchQuotaBlock,
    MatchScore,
    MatchStatus,
    MatchTeamStats,
    MatchXgSource,
    MatchXgStats,
    RoundFile,
)


def load_cup_stages(raw_dir: Path, competition_id: str) -> list[RoundFile]:
    """Load and validate all stage/round JSON files for a cup competition."""
    entry = get_competition(competition_id)
    comp_dir = entry.resolve_raw_dir(raw_dir)
    if not comp_dir.exists():
        return []

    paths = sorted(
        list(comp_dir.glob("stage_*.json")) + list(comp_dir.glob("round_*.json")),
        key=lambda p: p.name,
    )
    stages: list[RoundFile] = []
    seen_rounds: dict[int, Path] = {}
    seen_match_ids: dict[str, int] = {}

    for path in paths:
        round_data = RoundFile.model_validate_json(path.read_text(encoding="utf-8"))
        if round_data.round_number in seen_rounds:
            raise ValueError(
                f"Cup '{competition_id}': duplicate round_number={round_data.round_number} "
                f"in '{path.name}' and '{seen_rounds[round_data.round_number].name}'."
            )
        seen_rounds[round_data.round_number] = path

        for match in round_data.matches:
            if match.match_id in seen_match_ids:
                raise ValueError(
                    f"Cup '{competition_id}': duplicate match_id='{match.match_id}' "
                    f"in stage {round_data.round_number} (already seen in stage {seen_match_ids[match.match_id]})."
                )
            seen_match_ids[match.match_id] = round_data.round_number

        stages.append(round_data)

    return sorted(stages, key=lambda r: r.round_number)


def _resolve_match_winner(match: MatchInput) -> Optional[Literal["home", "away", "draw"]]:
    if match.status != MatchStatus.FINISHED:
        return None
    if match.home_goals is None or match.away_goals is None:
        return None
    if match.home_goals > match.away_goals:
        return "home"
    if match.home_goals < match.away_goals:
        return "away"
    return "draw"


def _resolve_qualified_team_id(match: MatchInput) -> Optional[str]:
    if match.qualified_team_id is not None:
        return match.qualified_team_id
    if match.status != MatchStatus.FINISHED or match.group_name:
        return None
    if match.penalties_home is not None and match.penalties_away is not None:
        if match.penalties_home > match.penalties_away:
            return match.home_team.id
        if match.penalties_away > match.penalties_home:
            return match.away_team.id
    if match.home_goals is not None and match.away_goals is not None:
        if match.home_goals > match.away_goals:
            return match.home_team.id
        if match.away_goals > match.home_goals:
            return match.away_team.id
    return None


def build_cup_match_card(
    match: MatchInput,
    comp_entry: CompetitionEntry,
) -> tuple[MatchCard, Optional[MatchXgSource]]:
    """Transform a raw cup ``MatchInput`` into a UI-ready ``MatchCard`` without inventing missing stats."""
    winner = _resolve_match_winner(match)
    qualified_team_id = _resolve_qualified_team_id(match)

    stage_code = match.stage_code
    stage_name = match.stage_name
    if not stage_code or stage_name is None:
        norm_code, norm_name, _ = normalize_stage(
            stage_name.en if stage_name else None,
            round_number=match.round_number,
            group_name=match.group_name,
        )
        stage_code = stage_code or norm_code
        stage_name = stage_name or norm_name

    xg_home, xg_away, xg_source = resolve_match_xg(match)
    poisson = compute_poisson_match_probabilities(xg_home, xg_away)
    if poisson is not None and xg_home is not None and xg_away is not None and xg_source is not None:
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
        expected_outcome: Optional[MatchExpectedOutcome] = MatchExpectedOutcome(
            win_prob_home=round(poisson.win_prob_home, 4),
            draw_prob=round(poisson.draw_prob, 4),
            win_prob_away=round(poisson.win_prob_away, 4),
            xpts_home=round(poisson.xpts_home, 2),
            xpts_away=round(poisson.xpts_away, 2),
        )
    else:
        xg_source = None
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

    ft_home_pct: Optional[float] = None
    ft_away_pct: Optional[float] = None
    if (
        match.passes_opp_half_home is not None
        and match.passes_opp_half_away is not None
        and (match.passes_opp_half_home + match.passes_opp_half_away) > 0
    ):
        opp_tot = match.passes_opp_half_home + match.passes_opp_half_away
        ft_home_pct = round(100.0 * match.passes_opp_half_home / opp_tot, 1)
        ft_away_pct = round(100.0 - ft_home_pct, 1)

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

    card = MatchCard(
        match_id=match.match_id,
        competition_id=comp_entry.id,
        competition_name=comp_entry.name,
        competition_format=comp_entry.format,
        round_number=match.round_number,
        stage_code=stage_code,
        stage_name=stage_name,
        group_name=match.group_name,
        kickoff_utc=match.kickoff_utc,
        status=match.status,
        stadium=match.stadium,
        home_team=match.home_team,
        away_team=match.away_team,
        score=MatchScore(
            home=match.home_goals,
            away=match.away_goals,
            winner=winner,
            went_to_extra_time=match.went_to_extra_time,
            penalties_home=match.penalties_home,
            penalties_away=match.penalties_away,
            qualified_team_id=qualified_team_id,
        ),
        xg=xg_block,
        expected_outcome=expected_outcome,
        pre_match_prediction=None,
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
            passes_opp_half_home=match.passes_opp_half_home,
            passes_opp_half_away=match.passes_opp_half_away,
            final_third_recoveries_home=match.final_third_recoveries_home,
            final_third_recoveries_away=match.final_third_recoveries_away,
            field_tilt_home_pct=ft_home_pct,
            field_tilt_away_pct=ft_away_pct,
            corners_home=match.corners_home,
            corners_away=match.corners_away,
            fouls_home=match.fouls_home,
            fouls_away=match.fouls_away,
            yellow_cards_home=match.yellow_cards_home,
            yellow_cards_away=match.yellow_cards_away,
            red_cards_home=match.red_cards_home,
            red_cards_away=match.red_cards_away,
            first_sub_minute_home=match.first_sub_minute_home,
            first_sub_minute_away=match.first_sub_minute_away,
        ),
        goals=enriched_goals,
        qfa_quota_match=quota_block,
        lineups=build_match_lineups(match),
    )
    return card, xg_source


@dataclass
class _CupPlayerAcc:
    player_id: str
    name: str
    name_ar: Optional[str]
    club: ClubRef
    matches_played: int = 0
    minutes_played: int = 0
    goals: int = 0
    assists: int = 0
    rating_sum: float = 0.0
    rating_count: int = 0


@dataclass
class _GroupTeamAcc:
    club: ClubRef
    played: int = 0
    won: int = 0
    drawn: int = 0
    lost: int = 0
    goals_for: int = 0
    goals_against: int = 0
    points: int = 0


def _build_group_tables(matches: list[MatchInput]) -> list[CupGroupTable]:
    groups_map: dict[str, dict[str, _GroupTeamAcc]] = {}
    for m in matches:
        if not m.group_name:
            continue
        grp = groups_map.setdefault(m.group_name, {})
        for c in (m.home_team, m.away_team):
            if c.id not in grp:
                grp[c.id] = _GroupTeamAcc(club=c)
        if m.status != MatchStatus.FINISHED or m.home_goals is None or m.away_goals is None:
            continue
        h = grp[m.home_team.id]
        a = grp[m.away_team.id]
        h.played += 1
        a.played += 1
        h.goals_for += m.home_goals
        h.goals_against += m.away_goals
        a.goals_for += m.away_goals
        a.goals_against += m.home_goals
        if m.home_goals > m.away_goals:
            h.won += 1
            h.points += 3
            a.lost += 1
        elif m.home_goals < m.away_goals:
            a.won += 1
            a.points += 3
            h.lost += 1
        else:
            h.drawn += 1
            a.drawn += 1
            h.points += 1
            a.points += 1

    tables: list[CupGroupTable] = []
    for gname in sorted(groups_map.keys()):
        accs = list(groups_map[gname].values())
        accs.sort(
            key=lambda x: (
                -x.points,
                -(x.goals_for - x.goals_against),
                -x.goals_for,
                x.club.name.en.lower(),
            )
        )
        rows = [
            CupGroupRow(
                rank=idx,
                club=acc.club,
                played=acc.played,
                won=acc.won,
                drawn=acc.drawn,
                lost=acc.lost,
                goals_for=acc.goals_for,
                goals_against=acc.goals_against,
                goal_difference=acc.goals_for - acc.goals_against,
                points=acc.points,
            )
            for idx, acc in enumerate(accs, start=1)
        ]
        tables.append(CupGroupTable(group_name=gname, rows=rows))
    return tables


def _build_leaderboards(
    matches: list[MatchInput],
    *,
    players_photo_dir: Optional[Path] = None,
) -> CupLeaderboards:
    by_key: dict[tuple[str, str], _CupPlayerAcc] = {}
    for m in matches:
        if m.status != MatchStatus.FINISHED:
            continue
        clubs_map = {m.home_team.id: m.home_team, m.away_team.id: m.away_team}

        # Index per-match goal and assist counts from GoalEvent records.
        event_goals: dict[tuple[str, str], int] = {}
        event_assists: dict[tuple[str, str], int] = {}
        event_names: dict[tuple[str, str], tuple[str, Optional[str]]] = {}
        for g in m.goals:
            if g.is_own_goal:
                continue
            if g.scorer_id and g.scorer_name:
                sk = (g.team_id, g.scorer_id)
                event_goals[sk] = event_goals.get(sk, 0) + 1
                event_names.setdefault(sk, (g.scorer_name, g.scorer_name_ar))
            if g.assist_id and g.assist_name:
                ak = (g.team_id, g.assist_id)
                event_assists[ak] = event_assists.get(ak, 0) + 1
                event_names.setdefault(ak, (g.assist_name, g.assist_name_ar))

        seen_in_lineups: set[tuple[str, str]] = set()
        for p in m.players:
            if p.minutes_played <= 0 and not p.started:
                continue
            club = clubs_map.get(p.team_id)
            if club is None:
                continue
            key = (p.team_id, p.player_id)
            seen_in_lineups.add(key)
            acc = by_key.get(key)
            if acc is None:
                acc = _CupPlayerAcc(
                    player_id=p.player_id,
                    name=p.name,
                    name_ar=p.name_ar,
                    club=club,
                )
                by_key[key] = acc
            elif p.name_ar and not acc.name_ar:
                acc.name_ar = p.name_ar
            acc.matches_played += 1
            acc.minutes_played += p.minutes_played
            acc.goals += max(p.goals, event_goals.get(key, 0))
            acc.assists += max(p.assists, event_assists.get(key, 0))
            if p.rating is not None:
                acc.rating_sum += p.rating
                acc.rating_count += 1

        # Include scorers/assisters from GoalEvents not present in lineups (e.g., D2 or missing stat rows).
        for key in set(event_goals.keys()) | set(event_assists.keys()):
            if key in seen_in_lineups:
                continue
            team_id, pid = key
            club = clubs_map.get(team_id)
            if club is None:
                continue
            nm, nm_ar = event_names[key]
            acc = by_key.get(key)
            if acc is None:
                acc = _CupPlayerAcc(
                    player_id=pid,
                    name=nm,
                    name_ar=nm_ar,
                    club=club,
                )
                by_key[key] = acc
            acc.matches_played += 1
            acc.goals += event_goals.get(key, 0)
            acc.assists += event_assists.get(key, 0)

    def to_row(acc: _CupPlayerAcc) -> CupPlayerStatRow:
        photo_url: Optional[str] = None
        if players_photo_dir is not None and (players_photo_dir / f"{acc.player_id}.png").is_file():
            photo_url = f"/players/{acc.player_id}.png"
        avg_r = round(acc.rating_sum / acc.rating_count, 2) if acc.rating_count > 0 else None
        return CupPlayerStatRow(
            player_id=acc.player_id,
            name=acc.name,
            name_ar=acc.name_ar,
            photo_url=photo_url,
            club_id=acc.club.id,
            club_name=acc.club.name,
            club_short_name=acc.club.short_name,
            matches_played=acc.matches_played,
            minutes_played=acc.minutes_played,
            goals=acc.goals,
            assists=acc.assists,
            avg_rating=avg_r,
        )

    rows = [to_row(acc) for acc in by_key.values()]
    top_scorers = sorted(
        [r for r in rows if r.goals > 0],
        key=lambda r: (-r.goals, -r.assists, r.minutes_played, r.name.lower()),
    )[:10]
    top_assisters = sorted(
        [r for r in rows if r.assists > 0],
        key=lambda r: (-r.assists, -r.goals, r.minutes_played, r.name.lower()),
    )[:10]
    top_rated = sorted(
        [r for r in rows if r.avg_rating is not None],
        key=lambda r: (-(r.avg_rating or 0.0), -r.minutes_played, r.name.lower()),
    )[:10]
    return CupLeaderboards(
        top_scorers=top_scorers,
        top_assisters=top_assisters,
        top_rated=top_rated,
    )


def build_cup_output(
    competition_id: str,
    stage_files: list[RoundFile],
    *,
    season: str = "2026-2027",
    generated_at: Optional[datetime] = None,
    players_photo_dir: Optional[Path] = None,
) -> CupOutput:
    """Build complete ``CupOutput`` for a single QFA cup competition."""
    comp_entry = get_competition(competition_id)
    timestamp = generated_at if generated_at is not None else datetime.now(timezone.utc)
    resolved_season = stage_files[0].season if stage_files else season

    raw_matches: list[MatchInput] = []
    for rf in stage_files:
        raw_matches.extend(rf.matches)

    cards: list[MatchCard] = []
    xg_sources: set[MatchXgSource] = set()
    clubs_seen: set[str] = set()
    matches_finished = 0
    matches_scheduled = 0
    matches_with_xg = 0

    for m in raw_matches:
        clubs_seen.add(m.home_team.id)
        clubs_seen.add(m.away_team.id)
        card, xg_src = build_cup_match_card(m, comp_entry)
        cards.append(card)
        if m.status == MatchStatus.FINISHED:
            matches_finished += 1
            if xg_src is not None:
                matches_with_xg += 1
                xg_sources.add(xg_src)
        else:
            matches_scheduled += 1

    cards.sort(
        key=lambda c: (
            get_stage_order(c.stage_code, c.round_number),
            c.kickoff_utc,
            c.match_id,
        )
    )

    stage_buckets: dict[str, CupStageBlock] = {}
    for card in cards:
        code = card.stage_code or f"STAGE_{card.round_number:02d}"
        order = get_stage_order(code, card.round_number)
        if code not in stage_buckets:
            stage_label = card.stage_name or normalize_stage(None, round_number=card.round_number)[1]
            stage_buckets[code] = CupStageBlock(
                stage_code=code,
                stage_name=stage_label,
                stage_order=order,
                matches=[],
            )
        stage_buckets[code].matches.append(card)

    ordered_stages = sorted(stage_buckets.values(), key=lambda s: (s.stage_order, s.stage_code))

    winner: Optional[ClubRef] = None
    runner_up: Optional[ClubRef] = None
    final_stage = next((s for s in ordered_stages if s.stage_code == "F"), None)
    if final_stage is not None:
        finished_finals = [m for m in final_stage.matches if m.status == MatchStatus.FINISHED]
        if finished_finals:
            final_match = finished_finals[-1]
            q_id = final_match.score.qualified_team_id
            if q_id == final_match.home_team.id:
                winner = final_match.home_team
                runner_up = final_match.away_team
            elif q_id == final_match.away_team.id:
                winner = final_match.away_team
                runner_up = final_match.home_team

    if winner is not None:
        status: CupStatus = "completed"
    elif matches_finished > 0:
        status = "in_progress"
    else:
        status = "upcoming"

    groups = _build_group_tables(raw_matches) if comp_entry.format == "group_and_knockout" else []
    leaderboards = _build_leaderboards(raw_matches, players_photo_dir=players_photo_dir)

    return CupOutput(
        competition_id=comp_entry.id,
        name=comp_entry.name,
        short_name=comp_entry.short_name,
        format=comp_entry.format,
        season=resolved_season,
        generated_at=timestamp,
        status=status,
        matches_total=len(cards),
        matches_finished=matches_finished,
        matches_scheduled=matches_scheduled,
        matches_with_xg=matches_with_xg,
        xg_source=_aggregate_xg_source(xg_sources),
        clubs_count=len(clubs_seen),
        winner=winner,
        runner_up=runner_up,
        stages=ordered_stages,
        groups=groups,
        matches=cards,
        leaderboards=leaderboards,
    )


def build_competitions_index(
    cups: list[CupOutput],
    *,
    season: str = "2026-2027",
    generated_at: Optional[datetime] = None,
) -> CompetitionsIndexOutput:
    """Build the overview index ``web/public/data/competitions.json`` across all built cups."""
    timestamp = generated_at if generated_at is not None else datetime.now(timezone.utc)
    entries: list[CompetitionIndexEntry] = []

    for cup in cups:
        current_stage_code: Optional[str] = None
        current_stage_name: Optional[LocalizedText] = None
        if cup.stages:
            # Prefer earliest stage with scheduled matches; otherwise latest stage overall.
            active_stage = next(
                (s for s in cup.stages if any(m.status != MatchStatus.FINISHED for m in s.matches)),
                cup.stages[-1],
            )
            current_stage_code = active_stage.stage_code
            current_stage_name = active_stage.stage_name

        upcoming_kickoffs = [
            m.kickoff_utc for m in cup.matches if m.status != MatchStatus.FINISHED
        ]
        next_kickoff = min(upcoming_kickoffs) if upcoming_kickoffs else None

        entries.append(
            CompetitionIndexEntry(
                id=cup.competition_id,
                name=cup.name,
                short_name=cup.short_name,
                format=cup.format,
                season=cup.season,
                status=cup.status,
                matches_total=cup.matches_total,
                matches_finished=cup.matches_finished,
                matches_scheduled=cup.matches_scheduled,
                clubs_count=cup.clubs_count,
                current_stage_code=current_stage_code,
                current_stage_name=current_stage_name,
                next_kickoff_utc=next_kickoff,
                winner=cup.winner,
                runner_up=cup.runner_up,
                data_path=f"/data/cups/{cup.competition_id}.json",
            )
        )

    return CompetitionsIndexOutput(
        season=season,
        generated_at=timestamp,
        competitions=entries,
    )


def _write_json(path: Path, model: BaseModel) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    payload = json.dumps(model.model_dump(mode="json"), indent=2, ensure_ascii=False) + "\n"
    path.write_text(payload, encoding="utf-8")


def build_all_cups(
    *,
    raw_dir: Path,
    output_dir: Path,
    generated_at: Optional[datetime] = None,
    players_photo_dir: Optional[Path] = None,
) -> dict[str, Path]:
    """Build ``competitions.json`` and ``cups/<id>.json`` for active cups and any cup dirs on disk."""
    timestamp = generated_at if generated_at is not None else datetime.now(timezone.utc)
    cup_ids: list[str] = list(ACTIVE_CUP_IDS)
    cups_raw_root = raw_dir / "cups"
    if cups_raw_root.is_dir():
        for subdir in sorted(cups_raw_root.iterdir()):
            if subdir.is_dir() and subdir.name in COMPETITIONS and subdir.name not in cup_ids:
                if COMPETITIONS[subdir.name].is_cup:
                    cup_ids.append(subdir.name)

    built_cups: list[CupOutput] = []
    written: dict[str, Path] = {}
    cups_out_dir = output_dir / "cups"
    cups_out_dir.mkdir(parents=True, exist_ok=True)

    for cid in cup_ids:
        stages = load_cup_stages(raw_dir, cid)
        cup_out = build_cup_output(
            cid,
            stages,
            generated_at=timestamp,
            players_photo_dir=players_photo_dir,
        )
        built_cups.append(cup_out)
        target = cups_out_dir / f"{cid}.json"
        _write_json(target, cup_out)
        written[f"cup:{cid}"] = target

    index_out = build_competitions_index(built_cups, generated_at=timestamp)
    index_path = output_dir / "competitions.json"
    _write_json(index_path, index_out)
    written["competitions"] = index_path
    return written
