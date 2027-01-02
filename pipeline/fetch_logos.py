"""Idempotent CLI script to download official QSL 2026-2027 club crests locally.

Downloads PNG crests for the 12 canonical clubs from 365Scores competition 408
into ``web/public/logos/<club_id>.png`` so static PNG exports never hit CORS issues.

Examples:
    python pipeline/fetch_logos.py
    python pipeline/fetch_logos.py --force
    python pipeline/fetch_logos.py --output-dir web/public/logos
"""

from __future__ import annotations

import argparse
import os
import sys
import tempfile
import time
from pathlib import Path
from typing import Any, Optional, Sequence

if __package__ in (None, ""):
    sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from pipeline.ingestion.club_registry import (  # noqa: E402
    ALL_CLUBS,
    CANONICAL_CLUBS,
    SECOND_DIVISION_CLUBS,
    resolve_club,
)

REPO_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_LOGOS_DIR = REPO_ROOT / "web" / "public" / "logos"
QSL_COMPETITION_ID = 408
CUP_AND_D2_COMPETITION_IDS: tuple[int, ...] = (6242, 7653, 5831, 5832)
BASE_URL = "https://webws.365scores.com/web"
PNG_SIGNATURE = b"\x89PNG\r\n\x1a\n"
MIN_PNG_BYTES = 101

_DEFAULT_HEADERS = {
    "Accept": "application/json, text/plain, */*",
    "Accept-Language": "en-US,en;q=0.9,ar;q=0.8",
}


def _parse_int(value: Any) -> Optional[int]:
    if value is None or isinstance(value, bool):
        return None
    if isinstance(value, int):
        return value
    if isinstance(value, float):
        return int(round(value))
    if isinstance(value, str):
        cleaned = value.strip()
        if cleaned.isdigit():
            return int(cleaned)
    return None


def build_logo_url(competitor_id: int, image_version: Optional[int] = None) -> str:
    """Build the 365Scores imagecache PNG URL for a competitor crest."""
    version_segment = f"v{image_version}/" if image_version is not None else ""
    return (
        "https://imagecache.365scores.com/image/upload/"
        "f_png,w_256,h_256,c_limit,q_auto:best,d_Competitors:default1.png/"
        f"{version_segment}Competitors/{competitor_id}"
    )


def is_valid_png(data: bytes) -> bool:
    """Verify bytes begin with the PNG signature and are non-trivial in size."""
    return len(data) >= MIN_PNG_BYTES and data.startswith(PNG_SIGNATURE)


def is_valid_png_file(path: Path) -> bool:
    """Check whether ``path`` exists on disk and contains a valid PNG file."""
    if not path.is_file():
        return False
    try:
        size = path.stat().st_size
        if size < MIN_PNG_BYTES:
            return False
        with path.open("rb") as fh:
            header = fh.read(len(PNG_SIGNATURE))
        return header == PNG_SIGNATURE
    except OSError:
        return False


def _register_competitor(
    mapping: dict[str, tuple[int, Optional[int]]],
    comp: Any,
    allowed_ids: Optional[set[str]] = None,
) -> None:
    if not isinstance(comp, dict):
        return
    comp_id = _parse_int(comp.get("id"))
    raw_name = str(comp.get("name") or "").strip()
    if comp_id is None or not raw_name:
        return
    club = resolve_club(raw_name)
    valid_pool = allowed_ids if allowed_ids is not None else set(CANONICAL_CLUBS.keys())
    if club.id in valid_pool and club.id not in mapping:
        mapping[club.id] = (comp_id, _parse_int(comp.get("imageVersion")))


def extract_qsl_competitors(
    standings_payload: dict[str, Any],
    *,
    allowed_ids: Optional[set[str]] = None,
) -> dict[str, tuple[int, Optional[int]]]:
    """Extract canonical ``club_id -> (competitor_id, image_version)`` from 365Scores standings."""
    mapping: dict[str, tuple[int, Optional[int]]] = {}
    for standing in standings_payload.get("standings") or []:
        if not isinstance(standing, dict):
            continue
        for row in standing.get("rows") or []:
            if isinstance(row, dict):
                _register_competitor(mapping, row.get("competitor"), allowed_ids=allowed_ids)
    return mapping


def _extract_competitors_from_games(
    mapping: dict[str, tuple[int, Optional[int]]],
    games_payload: dict[str, Any],
    *,
    allowed_ids: Optional[set[str]] = None,
) -> None:
    for game in games_payload.get("games") or []:
        if not isinstance(game, dict):
            continue
        _register_competitor(mapping, game.get("homeCompetitor"), allowed_ids=allowed_ids)
        _register_competitor(mapping, game.get("awayCompetitor"), allowed_ids=allowed_ids)


def _create_session() -> Any:
    try:
        from curl_cffi import requests as curl_requests

        return curl_requests.Session(impersonate="chrome")
    except ImportError:
        import requests

        return requests.Session()


def _write_bytes_atomic(target: Path, data: bytes) -> None:
    target.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp_name = tempfile.mkstemp(
        prefix=f".{target.stem}_",
        suffix=".tmp",
        dir=str(target.parent),
    )
    try:
        with os.fdopen(fd, "wb") as fh:
            fh.write(data)
        os.replace(tmp_name, target)
    except Exception:
        try:
            os.unlink(tmp_name)
        except OSError:
            pass
        raise


def _discover_competitors(
    session: Any,
    competition_id: int,
    *,
    extra_competition_ids: Sequence[int] = (),
    allowed_ids: Optional[set[str]] = None,
) -> dict[str, tuple[int, Optional[int]]]:
    target_pool = allowed_ids if allowed_ids is not None else set(CANONICAL_CLUBS.keys())
    standings_url = f"{BASE_URL}/standings/?competitions={competition_id}&langId=1"
    resp = session.get(standings_url, headers=_DEFAULT_HEADERS, timeout=20)
    if int(resp.status_code) != 200:
        raise RuntimeError(f"HTTP {resp.status_code} fetching standings from {standings_url}.")
    mapping = extract_qsl_competitors(resp.json(), allowed_ids=target_pool)

    if len(mapping) < len(target_pool):
        for endpoint in ("results", "fixtures"):
            games_url = (
                f"{BASE_URL}/games/{endpoint}/"
                f"?competitions={competition_id}&langId=1&timezoneName=UTC"
            )
            g_resp = session.get(games_url, headers=_DEFAULT_HEADERS, timeout=20)
            if int(g_resp.status_code) == 200:
                _extract_competitors_from_games(mapping, g_resp.json(), allowed_ids=target_pool)
            if len(mapping) >= len(target_pool):
                break

    for extra_cid in extra_competition_ids:
        if len(mapping) >= len(target_pool):
            break
        try:
            st_resp = session.get(
                f"{BASE_URL}/standings/?competitions={extra_cid}&langId=1",
                headers=_DEFAULT_HEADERS,
                timeout=20,
            )
            if int(st_resp.status_code) == 200:
                found = extract_qsl_competitors(st_resp.json(), allowed_ids=target_pool)
                for cid, pair in found.items():
                    mapping.setdefault(cid, pair)
        except Exception:
            pass
        if len(mapping) >= len(target_pool):
            break
        for endpoint in ("results", "fixtures"):
            try:
                g_resp = session.get(
                    f"{BASE_URL}/games/{endpoint}/?competitions={extra_cid}&langId=1&timezoneName=UTC",
                    headers=_DEFAULT_HEADERS,
                    timeout=20,
                )
                if int(g_resp.status_code) == 200:
                    _extract_competitors_from_games(mapping, g_resp.json(), allowed_ids=target_pool)
            except Exception:
                pass
            if len(mapping) >= len(target_pool):
                break

    return mapping


def fetch_club_logos(
    *,
    output_dir: Path = DEFAULT_LOGOS_DIR,
    force: bool = False,
    competition_id: int = QSL_COMPETITION_ID,
    include_second_division: bool = False,
    session: Optional[Any] = None,
    delay: float = 0.25,
) -> dict[str, str]:
    """Download official crests for QSL clubs (and optionally D2 cup clubs) into ``output_dir/<club_id>.png``.

    Returns a mapping ``{club_id: "skipped" | "downloaded"}``.
    """
    output_dir.mkdir(parents=True, exist_ok=True)
    club_pool = ALL_CLUBS if include_second_division else CANONICAL_CLUBS
    club_ids = sorted(club_pool.keys())

    if not force and all(is_valid_png_file(output_dir / f"{cid}.png") for cid in club_ids):
        return {cid: "skipped" for cid in club_ids}

    owns_session = session is None
    active_session = session if session is not None else _create_session()
    results: dict[str, str] = {}

    try:
        extra_cids = CUP_AND_D2_COMPETITION_IDS if include_second_division else ()
        competitors = _discover_competitors(
            active_session,
            competition_id,
            extra_competition_ids=extra_cids,
            allowed_ids=set(club_ids),
        )
        missing_qsl = [cid for cid in sorted(CANONICAL_CLUBS.keys()) if cid not in competitors]
        if missing_qsl:
            raise RuntimeError(
                f"Could not resolve 365Scores competitor IDs for club(s): {', '.join(missing_qsl)}"
            )

        first_download = True
        for cid in club_ids:
            target = output_dir / f"{cid}.png"
            if not force and is_valid_png_file(target):
                results[cid] = "skipped"
                continue
            if cid not in competitors:
                if cid in SECOND_DIVISION_CLUBS:
                    results[cid] = "missing"
                    continue
                raise RuntimeError(f"Could not resolve 365Scores competitor ID for club '{cid}'.")

            if not first_download and delay > 0:
                time.sleep(delay)
            first_download = False

            comp_id, img_ver = competitors[cid]
            logo_url = build_logo_url(comp_id, img_ver)
            resp = active_session.get(
                logo_url,
                headers={"Accept": "image/png,image/*,*/*"},
                timeout=20,
            )
            status = int(resp.status_code)
            content = bytes(resp.content or b"")
            if status != 200:
                raise RuntimeError(
                    f"Failed to download logo for '{cid}' from {logo_url} (HTTP {status})."
                )
            if not is_valid_png(content):
                raise RuntimeError(
                    f"Downloaded logo for '{cid}' from {logo_url} is not a valid PNG "
                    f"({len(content)} bytes)."
                )
            _write_bytes_atomic(target, content)
            results[cid] = "downloaded"
    finally:
        if owns_session and hasattr(active_session, "close"):
            active_session.close()

    return results


def main(argv: Optional[Sequence[str]] = None) -> int:
    parser = argparse.ArgumentParser(
        description=(
            "Fetch official QSL 2026-2027 (and optional Second Division cup) club logos from 365Scores "
            "and save them locally to web/public/logos/<club_id>.png."
        )
    )
    parser.add_argument(
        "--output-dir",
        type=Path,
        default=DEFAULT_LOGOS_DIR,
        help=f"Directory where <club_id>.png files are saved (default: {DEFAULT_LOGOS_DIR}).",
    )
    parser.add_argument(
        "--include-cups",
        action="store_true",
        help="Also fetch crests for Second Division clubs participating in QFA cups.",
    )
    parser.add_argument(
        "--force",
        action="store_true",
        help="Re-download all logos even if valid local PNG files already exist.",
    )
    args = parser.parse_args(list(argv) if argv is not None else None)

    try:
        statuses = fetch_club_logos(
            output_dir=args.output_dir,
            force=args.force,
            include_second_division=args.include_cups,
        )
    except Exception as exc:
        print(f"Error fetching club logos: {exc}", file=sys.stderr)
        return 1

    downloaded = sum(1 for v in statuses.values() if v == "downloaded")
    skipped = sum(1 for v in statuses.values() if v == "skipped")
    missing = sum(1 for v in statuses.values() if v == "missing")
    print(
        f"Club logos ready in '{args.output_dir}': "
        f"{len(statuses)} total ({downloaded} downloaded, {skipped} skipped, {missing} missing)."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
