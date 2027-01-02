"""End-to-end automated sync CLI for Qatar Stars League 2026-2027.

Examples:
    python pipeline/sync_season.py
    python pipeline/sync_season.py --round 12
    python pipeline/sync_season.py --latest
    python pipeline/sync_season.py --round 12 --force
    python pipeline/sync_season.py --source 365scores --all
"""

from __future__ import annotations

import argparse
import inspect
import json
import logging
import os
import sys
import tempfile
from dataclasses import dataclass, field
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Callable, Optional, Sequence

# Allow running both as `python pipeline/sync_season.py` and `python -m pipeline.sync_season`.
if __package__ in (None, ""):
    sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from pipeline.analytics import resolve_match_xg  # noqa: E402
from pipeline.build_analytics import DEFAULT_OUTPUT_DIR, DEFAULT_RAW_DIR, build_all  # noqa: E402
from pipeline.ingestion.base import (  # noqa: E402
    IngestionError,
    LeagueDataSource,
    SeasonContext,
    SourceBlockedError,
)
from pipeline.ingestion.competition_registry import (  # noqa: E402
    ACTIVE_CUP_IDS,
    get_competition,
)
from pipeline.ingestion.qsl_collector import (  # noqa: E402
    DEFAULT_QFA_OVERRIDES_PATH,
    Scores365QSLCollector,
    SofascoreQSLCollector,
    load_qfa_overrides,
)
from pipeline.schemas import MatchInput, MatchStatus, RoundFile  # noqa: E402

logger = logging.getLogger(__name__)


@dataclass
class SyncReport:
    source_used: str
    competition_id: str = "qsl"
    rounds_synced: list[int] = field(default_factory=list)
    total_matches: int = 0
    finished_matches: int = 0
    fetched_matches: int = 0
    cached_matches: int = 0
    matches_with_xg: int = 0
    matches_with_provider_xg: int = 0
    matches_with_modeled_xg: int = 0
    matches_with_lineups: int = 0
    matches_with_formations: int = 0
    matches_with_ratings: int = 0
    xg_preserved_count: int = 0
    warnings: list[str] = field(default_factory=list)
    errors: list[str] = field(default_factory=list)
    written_raw_files: list[Path] = field(default_factory=list)
    analytics_outputs: dict[str, Path] = field(default_factory=dict)


def _round_path(raw_dir: Path, round_number: int, *, competition_id: str = "qsl") -> Path:
    prefix = "round" if competition_id == "qsl" else "stage"
    return raw_dir / f"{prefix}_{round_number:02d}.json"


def is_finished_match_complete(match: MatchInput) -> bool:
    """Return True when a finished match has lineups and core match stats populated.

    Prevents unattended scheduled runs right after full-time from permanently caching
    a match whose final score arrived before stats or lineups were published.
    """
    if match.status != MatchStatus.FINISHED:
        return False
    if match.home_goals is None or match.away_goals is None:
        return False
    if not match.players:
        return False
    return (
        (match.shots_home is not None and match.shots_away is not None)
        or (match.possession_home is not None and match.possession_away is not None)
    )


def load_existing_round(
    raw_dir: Path,
    round_number: int,
    *,
    competition_id: str = "qsl",
    refresh_recent_hours: float = 0.0,
    now: Optional[datetime] = None,
) -> tuple[dict[str, MatchInput], dict[str, MatchInput]]:
    """Load an existing round/stage file and split into all matches vs cache-ready finished matches.

    A finished match is excluded from the cache (and therefore re-fetched) when:
    - its lineups or core team stats are missing (late provider publication), or
    - ``refresh_recent_hours > 0`` and ``kickoff_utc`` falls within the recent window.
    """
    path = _round_path(raw_dir, round_number, competition_id=competition_id)
    if not path.exists():
        return {}, {}
    round_file = RoundFile.model_validate_json(path.read_text(encoding="utf-8"))
    by_id = {m.match_id: m for m in round_file.matches}

    cutoff: Optional[datetime] = None
    if refresh_recent_hours > 0:
        ref_now = now if now is not None else datetime.now(timezone.utc)
        if ref_now.tzinfo is None:
            ref_now = ref_now.replace(tzinfo=timezone.utc)
        cutoff = ref_now - timedelta(hours=refresh_recent_hours)

    finished: dict[str, MatchInput] = {}
    for m in round_file.matches:
        if not is_finished_match_complete(m):
            continue
        if cutoff is not None:
            kickoff = (
                m.kickoff_utc.replace(tzinfo=timezone.utc)
                if m.kickoff_utc.tzinfo is None
                else m.kickoff_utc.astimezone(timezone.utc)
            )
            if kickoff >= cutoff:
                continue
        finished[m.match_id] = m
    return by_id, finished


def preserve_complete_finished_matches(
    matches: list[MatchInput],
    existing_by_id: dict[str, MatchInput],
) -> tuple[list[MatchInput], list[str]]:
    """Guard against downgrading a previously complete finished match on transient API gaps."""
    updated: list[MatchInput] = []
    notes: list[str] = []

    for match in matches:
        prev = existing_by_id.get(match.match_id)
        if (
            prev is not None
            and match.status == MatchStatus.FINISHED
            and is_finished_match_complete(prev)
            and not is_finished_match_complete(match)
        ):
            updated.append(prev)
            notes.append(
                f"{match.match_id}: newly fetched payload missing stats/lineups; "
                "keeping previously complete finished match."
            )
        else:
            updated.append(match)

    return updated, notes


def preserve_existing_xg(
    matches: list[MatchInput],
    existing_by_id: dict[str, MatchInput],
) -> tuple[list[MatchInput], int, list[str]]:
    """Preserve previously recorded non-null ``xg_home``/``xg_away`` values.

    Guards ``--force`` re-syncs and provider fallbacks (such as 365Scores, which
    omits QSL xG) from overwriting valid existing xG with ``None``.
    """
    updated: list[MatchInput] = []
    preserved_count = 0
    notes: list[str] = []

    for match in matches:
        prev = existing_by_id.get(match.match_id)
        if (
            prev is not None
            and match.status == MatchStatus.FINISHED
            and prev.xg_home is not None
            and prev.xg_away is not None
            and (match.xg_home is None or match.xg_away is None)
        ):
            updated.append(
                match.model_copy(
                    update={"xg_home": prev.xg_home, "xg_away": prev.xg_away}
                )
            )
            preserved_count += 1
            notes.append(
                f"{match.match_id}: preserved existing xG ({prev.xg_home}, {prev.xg_away}) "
                "instead of overwriting with None."
            )
        else:
            updated.append(match)

    return updated, preserved_count, notes


def write_round_atomic(
    raw_dir: Path,
    round_file: RoundFile,
    *,
    competition_id: Optional[str] = None,
) -> Path:
    """Validate and atomically write ``round_XX.json`` or ``stage_XX.json`` in UTF-8."""
    comp_id = competition_id or round_file.competition_id or "qsl"
    raw_dir.mkdir(parents=True, exist_ok=True)
    target = _round_path(raw_dir, round_file.round_number, competition_id=comp_id)
    payload = json.dumps(round_file.model_dump(mode="json"), indent=2, ensure_ascii=False) + "\n"

    prefix = "round" if comp_id == "qsl" else "stage"
    fd, tmp_name = tempfile.mkstemp(
        prefix=f".{prefix}_{round_file.round_number:02d}_",
        suffix=".tmp",
        dir=str(raw_dir),
    )
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as fh:
            fh.write(payload)
        os.replace(tmp_name, target)
    except Exception:
        try:
            os.unlink(tmp_name)
        except OSError:
            pass
        raise
    return target


def select_target_rounds(
    season: SeasonContext,
    *,
    round_number: Optional[int] = None,
    latest: bool = False,
    include_upcoming: bool = False,
) -> list[int]:
    """Determine which round numbers to synchronize."""
    if round_number is not None:
        return [round_number]
    if latest:
        if season.current_round is not None:
            if include_upcoming:
                upcoming = [r for r in season.available_rounds if r >= season.current_round]
                return upcoming or [season.current_round]
            return [season.current_round]
        return [season.available_rounds[-1]] if season.available_rounds else []
    if not season.available_rounds:
        return []
    if include_upcoming:
        return list(season.available_rounds)
    if season.current_round is not None:
        return [r for r in season.available_rounds if r <= season.current_round]
    return list(season.available_rounds)


def _call_discover_season(
    source: LeagueDataSource,
    *,
    season_label: str,
    competition_id: str,
) -> SeasonContext:
    sig = inspect.signature(source.discover_season)
    if "competition_id" in sig.parameters:
        return source.discover_season(
            season_label=season_label,
            competition_id=competition_id,
        )
    return source.discover_season(season_label=season_label)


def sync_with_source(
    source: LeagueDataSource,
    *,
    raw_dir: Path = DEFAULT_RAW_DIR,
    output_dir: Path = DEFAULT_OUTPUT_DIR,
    season_label: str = "2026-2027",
    competition_id: str = "qsl",
    round_number: Optional[int] = None,
    latest: bool = False,
    include_upcoming: bool = False,
    force: bool = False,
    refresh_recent_hours: float = 0.0,
    now: Optional[datetime] = None,
    run_build: bool = True,
    season: Optional[SeasonContext] = None,
) -> SyncReport:
    """Run synchronization for the selected rounds/stages using a concrete ``LeagueDataSource``."""
    comp_entry = get_competition(competition_id)
    target_raw_dir = comp_entry.resolve_raw_dir(raw_dir)
    resolved_season = season or _call_discover_season(
        source,
        season_label=season_label,
        competition_id=competition_id,
    )
    target_rounds = select_target_rounds(
        resolved_season,
        round_number=round_number,
        latest=latest,
        include_upcoming=include_upcoming,
    )

    report = SyncReport(source_used=source.source_name, competition_id=competition_id)
    for rnd in target_rounds:
        existing_by_id, existing_finished = load_existing_round(
            target_raw_dir,
            rnd,
            competition_id=competition_id,
            refresh_recent_hours=refresh_recent_hours,
            now=now,
        )
        result = source.fetch_round(
            resolved_season,
            rnd,
            existing_finished=existing_finished,
            force=force,
        )
        report.warnings.extend(result.warnings)

        safe_matches, completeness_notes = preserve_complete_finished_matches(
            result.matches,
            existing_by_id,
        )
        report.warnings.extend(completeness_notes)

        merged_matches, preserved, xg_notes = preserve_existing_xg(
            safe_matches,
            existing_by_id,
        )
        report.xg_preserved_count += preserved
        report.warnings.extend(xg_notes)

        if existing_by_id and not merged_matches:
            file_label = _round_path(target_raw_dir, rnd, competition_id=competition_id).name
            report.warnings.append(
                f"Round {rnd}: provider returned 0 matches while local {file_label} "
                f"has {len(existing_by_id)} match(es); keeping existing file untouched."
            )
            continue

        merged_matches.sort(key=lambda m: (m.kickoff_utc, m.match_id))

        round_file = RoundFile.model_validate(
            {
                "season": resolved_season.season_label,
                "league": resolved_season.league_name,
                "competition_id": resolved_season.competition_id,
                "competition_format": resolved_season.competition_format,
                "round_number": rnd,
                "matches": [m.model_dump(mode="python") for m in merged_matches],
            }
        )
        written_path = write_round_atomic(
            target_raw_dir,
            round_file,
            competition_id=competition_id,
        )
        report.written_raw_files.append(written_path)
        report.rounds_synced.append(rnd)
        report.fetched_matches += result.fetched_matches
        report.cached_matches += result.cached_matches
        report.total_matches += len(round_file.matches)
        for m in round_file.matches:
            if m.status == MatchStatus.FINISHED:
                report.finished_matches += 1
            xg_h, xg_a, xg_src = resolve_match_xg(m)
            if xg_h is not None and xg_a is not None:
                report.matches_with_xg += 1
                if xg_src == "provider":
                    report.matches_with_provider_xg += 1
                elif xg_src == "model":
                    report.matches_with_modeled_xg += 1
            if m.players:
                report.matches_with_lineups += 1
            if m.formation_home and m.formation_away:
                report.matches_with_formations += 1
            if any(p.rating is not None for p in m.players):
                report.matches_with_ratings += 1

    if run_build:
        report.analytics_outputs = build_all(raw_dir=raw_dir, output_dir=output_dir)

    return report


def _build_default_factories(
    source_choice: str,
    overrides_path: Optional[Path],
    *,
    headed: bool = False,
) -> list[tuple[str, Callable[[], LeagueDataSource]]]:
    overrides = load_qfa_overrides(overrides_path)
    sofascore_factory = lambda: SofascoreQSLCollector(overrides=overrides, headed=headed)  # noqa: E731
    scores365_factory = lambda: Scores365QSLCollector(overrides=overrides)  # noqa: E731

    if source_choice == "sofascore":
        return [("sofascore", sofascore_factory)]
    if source_choice == "365scores":
        return [("365scores", scores365_factory)]
    return [("365scores", scores365_factory), ("sofascore", sofascore_factory)]


def _print_summary(report: SyncReport) -> None:
    rounds_str = ", ".join(str(r) for r in report.rounds_synced) if report.rounds_synced else "none"
    print(f"=== {report.competition_id.upper()} 2026-2027 Ingestion Summary ===")
    print(f"Source used          : {report.source_used}")
    print(f"Rounds synchronized  : {len(report.rounds_synced)} ({rounds_str})")
    print(
        f"Matches processed    : {report.total_matches} "
        f"(finished={report.finished_matches}, fetched={report.fetched_matches}, cached={report.cached_matches})"
    )
    print(
        f"Matches with xG      : {report.matches_with_xg}/{report.finished_matches} "
        f"(provider={report.matches_with_provider_xg}, model={report.matches_with_modeled_xg})"
    )
    print(f"Matches with QFA     : {report.matches_with_lineups}/{report.finished_matches}")
    print(f"Matches w/ formations: {report.matches_with_formations}/{report.finished_matches}")
    print(f"Matches w/ ratings   : {report.matches_with_ratings}/{report.finished_matches}")
    if report.xg_preserved_count:
        print(f"Existing xG preserved: {report.xg_preserved_count}")
    if report.analytics_outputs:
        print("Analytics JSON built : " + ", ".join(str(p) for p in report.analytics_outputs.values()))
    if report.warnings:
        print(f"Warnings ({len(report.warnings)}):")
        for w in report.warnings[:20]:
            print(f"  - {w}")
        if len(report.warnings) > 20:
            print(f"  ... and {len(report.warnings) - 20} more warning(s)")
    if report.errors:
        print(f"Errors ({len(report.errors)}):")
        for err in report.errors:
            print(f"  - {err}")


def _sync_single_competition(
    competition_id: str,
    *,
    factories: list[tuple[str, Callable[[], LeagueDataSource]]],
    raw_dir: Path,
    output_dir: Path,
    season_label: str,
    round_number: Optional[int],
    latest: bool,
    include_upcoming: bool,
    force: bool,
    refresh_recent_hours: float,
    run_build: bool,
) -> tuple[Optional[SyncReport], Optional[Exception]]:
    fallback_warnings: list[str] = []
    last_error: Optional[Exception] = None

    for idx, (name, factory) in enumerate(factories):
        is_last = idx == len(factories) - 1
        try:
            with factory() as collector:
                report = sync_with_source(
                    collector,
                    raw_dir=raw_dir,
                    output_dir=output_dir,
                    season_label=season_label,
                    competition_id=competition_id,
                    round_number=round_number,
                    latest=latest,
                    include_upcoming=include_upcoming,
                    force=force,
                    refresh_recent_hours=refresh_recent_hours,
                    run_build=run_build,
                )
            if fallback_warnings:
                report.warnings = fallback_warnings + report.warnings
            return report, None
        except (SourceBlockedError, IngestionError) as exc:
            last_error = exc
            if not is_last:
                msg = (
                    f"[{competition_id}] Provider '{name}' unavailable ({exc}); "
                    f"falling back to '{factories[idx + 1][0]}'."
                )
                logger.warning(msg)
                fallback_warnings.append(msg)
                continue
            return None, exc

    return None, last_error


def main(
    argv: Optional[Sequence[str]] = None,
    *,
    source_factories: Optional[list[tuple[str, Callable[[], LeagueDataSource]]]] = None,
) -> int:
    parser = argparse.ArgumentParser(
        description=(
            "Automatically fetch Qatar Stars League and QFA cup 2026-2027 matches, "
            "validate with Pydantic, write raw JSONs, and rebuild web/public/data/*.json."
        )
    )
    mode_group = parser.add_mutually_exclusive_group()
    mode_group.add_argument(
        "--all",
        action="store_true",
        help="Sync all available rounds/stages up to the latest finished/active stage (default).",
    )
    mode_group.add_argument(
        "--round",
        type=int,
        dest="round_number",
        help="Sync only the specified matchweek round or stage number.",
    )
    mode_group.add_argument(
        "--latest",
        action="store_true",
        help="Sync only the latest finished/current round or stage.",
    )
    parser.add_argument(
        "--competition",
        choices=("qsl", "qatar-cup", "amir-cup", "qsl-cup", "all"),
        default="qsl",
        help="Target competition to sync (default: qsl). Use 'all' for QSL + active QFA cups.",
    )
    parser.add_argument(
        "--force",
        action="store_true",
        help="Re-fetch matches even if already saved with status='finished' (existing non-null xG is never overwritten with None).",
    )
    parser.add_argument(
        "--source",
        choices=("auto", "sofascore", "365scores"),
        default="auto",
        help="Data provider selection (default: auto = 365Scores primary with Sofascore fallback).",
    )
    parser.add_argument(
        "--season",
        default="2026-2027",
        help="Season label to discover and record (default: 2026-2027).",
    )
    parser.add_argument(
        "--raw-dir",
        type=Path,
        default=DEFAULT_RAW_DIR,
        help=f"Base destination directory for raw JSON files (default: {DEFAULT_RAW_DIR}).",
    )
    parser.add_argument(
        "--output-dir",
        type=Path,
        default=DEFAULT_OUTPUT_DIR,
        help=f"Destination directory for analytics JSON outputs (default: {DEFAULT_OUTPUT_DIR}).",
    )
    parser.add_argument(
        "--overrides",
        type=Path,
        default=DEFAULT_QFA_OVERRIDES_PATH,
        help=f"Optional QFA category override JSON path (default: {DEFAULT_QFA_OVERRIDES_PATH}).",
    )
    parser.add_argument(
        "--include-upcoming",
        action="store_true",
        help="Also synchronize scheduled future rounds/stages for pre-match previews and brackets.",
    )
    parser.add_argument(
        "--refresh-recent-hours",
        type=float,
        default=0.0,
        help=(
            "Re-fetch finished matches whose kickoff is within the last N hours even without --force "
            "(useful in scheduled CI runs to pick up late provider stats and ratings)."
        ),
    )
    parser.add_argument(
        "--headed",
        action="store_true",
        help="Launch Chromium in visible (non-headless) mode if Playwright fallback is triggered.",
    )
    parser.add_argument(
        "--no-build",
        action="store_true",
        help="Skip running build_analytics.build_all() after syncing.",
    )
    parser.add_argument(
        "--verbose",
        action="store_true",
        help="Enable verbose debug logging.",
    )
    args = parser.parse_args(list(argv) if argv is not None else None)

    logging.basicConfig(
        level=logging.DEBUG if args.verbose else logging.INFO,
        format="%(levelname)s: %(message)s",
    )

    factories = (
        source_factories
        if source_factories is not None
        else _build_default_factories(args.source, args.overrides, headed=args.headed)
    )

    target_competitions = (
        ["qsl", *ACTIVE_CUP_IDS] if args.competition == "all" else [args.competition]
    )
    is_multi = len(target_competitions) > 1

    for comp_id in target_competitions:
        report, err = _sync_single_competition(
            comp_id,
            factories=factories,
            raw_dir=args.raw_dir,
            output_dir=args.output_dir,
            season_label=args.season,
            round_number=args.round_number,
            latest=args.latest,
            include_upcoming=args.include_upcoming,
            force=args.force,
            refresh_recent_hours=max(0.0, args.refresh_recent_hours),
            run_build=(not args.no_build and not is_multi),
        )
        if err is not None or report is None:
            if is_multi and comp_id != "qsl":
                logger.warning(
                    "Cup '%s' sync skipped due to provider error: %s", comp_id, err
                )
                continue
            print(f"Error syncing '{comp_id}': {err}", file=sys.stderr)
            return 1
        _print_summary(report)

    if is_multi and not args.no_build:
        outputs = build_all(raw_dir=args.raw_dir, output_dir=args.output_dir)
        print("Analytics JSON built : " + ", ".join(str(p) for p in outputs.values()))

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
