"""CLI ETL script: validates data/raw/round_*.json with Pydantic and emits web/public/data/*.json."""

from __future__ import annotations

import argparse
import json
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional

from pydantic import BaseModel

# Allow running both as `python pipeline/build_analytics.py` and `python -m pipeline.build_analytics`.
if __package__ in (None, ""):
    sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from pipeline.analytics import build_clubs, build_matches, build_players, build_standings  # noqa: E402
from pipeline.cup_analytics import build_all_cups  # noqa: E402
from pipeline.schemas import RoundFile  # noqa: E402

REPO_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_RAW_DIR = REPO_ROOT / "data" / "raw"
DEFAULT_OUTPUT_DIR = REPO_ROOT / "web" / "public" / "data"
DEFAULT_PLAYERS_PHOTO_DIR = REPO_ROOT / "web" / "public" / "players"


def load_rounds(raw_dir: Path) -> list[RoundFile]:
    """Load, validate, and numerically sort all round_*.json files in raw_dir."""
    if not raw_dir.exists():
        return []

    round_paths = sorted(raw_dir.glob("round_*.json"))
    rounds: list[RoundFile] = []
    seen_rounds: dict[int, Path] = {}
    seen_match_ids: dict[str, int] = {}

    for path in round_paths:
        raw_text = path.read_text(encoding="utf-8")
        round_data = RoundFile.model_validate_json(raw_text)

        if round_data.round_number in seen_rounds:
            raise ValueError(
                f"Duplicate round_number={round_data.round_number} in '{path.name}' "
                f"and '{seen_rounds[round_data.round_number].name}'."
            )
        seen_rounds[round_data.round_number] = path

        for match in round_data.matches:
            if match.match_id in seen_match_ids:
                raise ValueError(
                    f"Duplicate match_id='{match.match_id}' found in round "
                    f"{round_data.round_number} (already seen in round {seen_match_ids[match.match_id]})."
                )
            seen_match_ids[match.match_id] = round_data.round_number

        rounds.append(round_data)

    return sorted(rounds, key=lambda r: r.round_number)


def _write_json(path: Path, model: BaseModel) -> None:
    payload = json.dumps(model.model_dump(mode="json"), indent=2, ensure_ascii=False) + "\n"
    path.write_text(payload, encoding="utf-8")


def build_all(
    raw_dir: Path = DEFAULT_RAW_DIR,
    output_dir: Path = DEFAULT_OUTPUT_DIR,
    generated_at: Optional[datetime] = None,
    players_photo_dir: Optional[Path] = DEFAULT_PLAYERS_PHOTO_DIR,
) -> dict[str, Path]:
    """Run the full ETL pipeline and write QSL JSONs plus isolated cup JSONs."""
    rounds = load_rounds(raw_dir)
    timestamp = generated_at if generated_at is not None else datetime.now(timezone.utc)

    standings = build_standings(rounds, generated_at=timestamp)
    clubs = build_clubs(
        rounds,
        standings=standings,
        generated_at=timestamp,
        players_photo_dir=players_photo_dir,
    )
    matches = build_matches(rounds, generated_at=timestamp)
    players = build_players(
        rounds,
        generated_at=timestamp,
        players_photo_dir=players_photo_dir,
    )

    output_dir.mkdir(parents=True, exist_ok=True)
    written: dict[str, Path] = {
        "standings": output_dir / "standings.json",
        "clubs": output_dir / "clubs.json",
        "matches": output_dir / "matches.json",
        "players": output_dir / "players.json",
    }
    _write_json(written["standings"], standings)
    _write_json(written["clubs"], clubs)
    _write_json(written["matches"], matches)
    _write_json(written["players"], players)

    cup_written = build_all_cups(
        raw_dir=raw_dir,
        output_dir=output_dir,
        generated_at=timestamp,
        players_photo_dir=players_photo_dir,
    )
    written.update(cup_written)
    return written


def main(argv: Optional[list[str]] = None) -> int:
    parser = argparse.ArgumentParser(
        description="Validate QSL 2026-2027 round JSON files and build static analytics JSON outputs."
    )
    parser.add_argument(
        "--raw-dir",
        type=Path,
        default=DEFAULT_RAW_DIR,
        help=f"Directory containing round_*.json files (default: {DEFAULT_RAW_DIR})",
    )
    parser.add_argument(
        "--output-dir",
        type=Path,
        default=DEFAULT_OUTPUT_DIR,
        help=f"Directory to write generated JSON files (default: {DEFAULT_OUTPUT_DIR})",
    )
    args = parser.parse_args(argv)

    rounds = load_rounds(args.raw_dir)
    if not rounds:
        print(
            f"Warning: no round_*.json files found in '{args.raw_dir}'. "
            "Writing empty analytics JSON outputs without fabricated data.",
            file=sys.stderr,
        )

    written = build_all(raw_dir=args.raw_dir, output_dir=args.output_dir)
    print(
        f"Processed {len(rounds)} round file(s). Generated: "
        + ", ".join(str(path) for path in written.values())
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
