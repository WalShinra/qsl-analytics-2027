"""Idempotent CLI script to download official QSL 2026-2027 player portraits locally.

Resolves every QSL player from ``data/raw/round_*.json`` against their exact club's
official 365Scores squad roster (preventing cross-club or global homonym collisions)
and downloads verified transparent PNG headshots to ``web/public/players/<player_id>.png``.

When upstream has no official portrait for a player (HTTP 404 without default silhouette),
no placeholder file is written so the analytics engine emits ``photo_url: null`` and the
frontend renders a clean typographic monogram fallback.

Examples:
    python pipeline/fetch_player_photos.py
    python pipeline/fetch_player_photos.py --force
"""

from __future__ import annotations

import argparse
import sys
import time
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Optional, Sequence

if __package__ in (None, ""):
    sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from pipeline.fetch_logos import (  # noqa: E402
    BASE_URL,
    MIN_PNG_BYTES,
    QSL_COMPETITION_ID,
    _DEFAULT_HEADERS,
    _create_session,
    _discover_competitors,
    _parse_int,
    _write_bytes_atomic,
    is_valid_png,
    is_valid_png_file,
)
from pipeline.ingestion.club_registry import normalize_alias_key  # noqa: E402
from pipeline.ingestion.qsl_collector import _extract_birth_year  # noqa: E402
from pipeline.schemas import MatchStatus, RoundFile  # noqa: E402

REPO_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_RAW_DIR = REPO_ROOT / "data" / "raw"
DEFAULT_PLAYERS_PHOTO_DIR = REPO_ROOT / "web" / "public" / "players"


@dataclass(frozen=True)
class RawPlayerIdentity:
    player_id: str
    club_id: str
    name: str
    birth_year: Optional[int] = None


def build_player_photo_url(athlete_id: int, image_version: Optional[int] = None) -> str:
    """Build the 365Scores imagecache PNG URL without any dummy default fallback."""
    version_segment = (
        f"v{image_version}/" if image_version is not None and image_version > 0 else ""
    )
    return (
        "https://imagecache.365scores.com/image/upload/"
        "f_png,w_192,h_192,c_limit,q_auto:best/"
        f"{version_segment}Athletes/{athlete_id}"
    )


def collect_players_from_raw(raw_dir: Path = DEFAULT_RAW_DIR) -> list[RawPlayerIdentity]:
    """Collect unique players with ``minutes_played > 0`` across validated round files."""
    by_player_id: dict[str, RawPlayerIdentity] = {}
    for round_path in sorted(raw_dir.glob("round_*.json")):
        rf = RoundFile.model_validate_json(round_path.read_text(encoding="utf-8"))
        for match in rf.matches:
            if match.status != MatchStatus.FINISHED:
                continue
            for app in match.players:
                if app.minutes_played <= 0:
                    continue
                prev = by_player_id.get(app.player_id)
                by_player_id[app.player_id] = RawPlayerIdentity(
                    player_id=app.player_id,
                    club_id=app.team_id,
                    name=app.name,
                    birth_year=app.birth_year if app.birth_year is not None else (prev.birth_year if prev else None),
                )
    return sorted(by_player_id.values(), key=lambda p: (p.club_id, p.name.lower(), p.player_id))


def match_squad_athlete(
    player: RawPlayerIdentity,
    club_athletes: Sequence[dict[str, Any]],
) -> Optional[tuple[int, Optional[int]]]:
    """Match ``player`` strictly within their own club's 365Scores squad list.

    Returns ``(athlete_id, image_version)`` when uniquely verified, or ``None``.
    """
    for ath in club_athletes:
        aid = _parse_int(ath.get("id"))
        if aid is not None and str(aid) == player.player_id:
            return aid, _parse_int(ath.get("imageVersion"))

    target_norm = normalize_alias_key(player.name)
    if not target_norm:
        return None

    candidates: list[dict[str, Any]] = [
        ath
        for ath in club_athletes
        if normalize_alias_key(str(ath.get("name") or "")) == target_norm
        and _parse_int(ath.get("id")) is not None
    ]
    if not candidates:
        return None
    if len(candidates) == 1:
        chosen = candidates[0]
        return int(_parse_int(chosen["id"]) or 0), _parse_int(chosen.get("imageVersion"))

    if player.birth_year is not None:
        dob_matches = [
            ath
            for ath in candidates
            if _extract_birth_year(birthdate_iso=ath.get("birthdate")) == player.birth_year
        ]
        if len(dob_matches) == 1:
            chosen = dob_matches[0]
            return int(_parse_int(chosen["id"]) or 0), _parse_int(chosen.get("imageVersion"))

    return None


def fetch_player_photos(
    *,
    raw_dir: Path = DEFAULT_RAW_DIR,
    output_dir: Path = DEFAULT_PLAYERS_PHOTO_DIR,
    force: bool = False,
    competition_id: int = QSL_COMPETITION_ID,
    session: Optional[Any] = None,
    delay: float = 0.06,
) -> dict[str, str]:
    """Download official portraits for QSL players into ``output_dir/<player_id>.png``.

    Returns a mapping ``{player_id: "skipped" | "downloaded" | "missing" | "unmatched"}``.
    """
    output_dir.mkdir(parents=True, exist_ok=True)
    players = collect_players_from_raw(raw_dir)
    if not players:
        return {}

    if not force and all(
        is_valid_png_file(output_dir / f"{p.player_id}.png") for p in players
    ):
        return {p.player_id: "skipped" for p in players}

    owns_session = session is None
    active_session = session if session is not None else _create_session()
    results: dict[str, str] = {}

    try:
        competitors = _discover_competitors(active_session, competition_id)
        comp_ids = sorted({comp_id for comp_id, _ in competitors.values()})
        if not comp_ids:
            raise RuntimeError("No QSL competitors discovered from 365Scores.")

        squads_url = (
            f"{BASE_URL}/squads/?competitors={','.join(str(c) for c in comp_ids)}&langId=1"
        )
        sq_resp = active_session.get(squads_url, headers=_DEFAULT_HEADERS, timeout=25)
        if int(sq_resp.status_code) != 200:
            raise RuntimeError(
                f"HTTP {sq_resp.status_code} fetching squads from {squads_url}."
            )
        squads_payload = sq_resp.json()
        athletes_by_comp: dict[int, list[dict[str, Any]]] = {}
        for sq in squads_payload.get("squads") or []:
            if not isinstance(sq, dict):
                continue
            cid = _parse_int(sq.get("competitorId"))
            if cid is not None:
                athletes_by_comp[cid] = [
                    a for a in (sq.get("athletes") or []) if isinstance(a, dict)
                ]

        first_download = True
        for player in players:
            target = output_dir / f"{player.player_id}.png"
            if not force and is_valid_png_file(target):
                results[player.player_id] = "skipped"
                continue

            comp_entry = competitors.get(player.club_id)
            if comp_entry is None:
                results[player.player_id] = "unmatched"
                continue

            comp_id, _ = comp_entry
            resolved = match_squad_athlete(
                player, athletes_by_comp.get(comp_id, [])
            )
            if resolved is None:
                results[player.player_id] = "unmatched"
                continue

            athlete_id, img_ver = resolved
            if not first_download and delay > 0:
                time.sleep(delay)
            first_download = False

            urls_to_try = [build_player_photo_url(athlete_id, img_ver)]
            if img_ver is not None and img_ver > 0:
                urls_to_try.append(build_player_photo_url(athlete_id, None))

            downloaded = False
            for photo_url in urls_to_try:
                resp = active_session.get(
                    photo_url,
                    headers={"Accept": "image/png,image/*,*/*"},
                    timeout=20,
                )
                status = int(resp.status_code)
                content = bytes(resp.content or b"")
                if status == 200 and len(content) >= MIN_PNG_BYTES and is_valid_png(content):
                    _write_bytes_atomic(target, content)
                    results[player.player_id] = "downloaded"
                    downloaded = True
                    break
                if status == 404:
                    continue
            if not downloaded:
                results[player.player_id] = "missing"
    finally:
        if owns_session and hasattr(active_session, "close"):
            active_session.close()

    return results


def main(argv: Optional[Sequence[str]] = None) -> int:
    parser = argparse.ArgumentParser(
        description=(
            "Fetch official QSL 2026-2027 player headshots from 365Scores competition 408 "
            "and save verified portraits locally to web/public/players/<player_id>.png."
        )
    )
    parser.add_argument(
        "--raw-dir",
        type=Path,
        default=DEFAULT_RAW_DIR,
        help=f"Directory containing round_*.json files (default: {DEFAULT_RAW_DIR}).",
    )
    parser.add_argument(
        "--output-dir",
        type=Path,
        default=DEFAULT_PLAYERS_PHOTO_DIR,
        help=f"Directory where <player_id>.png files are saved (default: {DEFAULT_PLAYERS_PHOTO_DIR}).",
    )
    parser.add_argument(
        "--force",
        action="store_true",
        help="Re-download all player portraits even if valid local PNG files already exist.",
    )
    args = parser.parse_args(list(argv) if argv is not None else None)

    try:
        statuses = fetch_player_photos(
            raw_dir=args.raw_dir,
            output_dir=args.output_dir,
            force=args.force,
        )
    except Exception as exc:
        print(f"Error fetching player photos: {exc}", file=sys.stderr)
        return 1

    downloaded = sum(1 for v in statuses.values() if v == "downloaded")
    skipped = sum(1 for v in statuses.values() if v == "skipped")
    missing = sum(1 for v in statuses.values() if v == "missing")
    unmatched = sum(1 for v in statuses.values() if v == "unmatched")
    print(
        f"Player photos processed in '{args.output_dir}': "
        f"{len(statuses)} total ({downloaded} downloaded, {skipped} skipped, "
        f"{missing} without upstream portrait, {unmatched} unmatched)."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
