"""Canonical registry of official Qatari competitions for the 2026-2027 season."""

from __future__ import annotations

import re
from dataclasses import dataclass
from pathlib import Path
from typing import Literal, Optional

from pipeline.schemas import LocalizedText

CompetitionFormat = Literal["league", "knockout", "group_and_knockout"]


@dataclass(frozen=True)
class CompetitionEntry:
    id: str
    name: LocalizedText
    short_name: LocalizedText
    format: CompetitionFormat
    scores365_query: str
    scores365_id: int
    scores365_match_keywords: tuple[str, ...]
    scores365_exclude_keywords: tuple[str, ...] = ()
    sofascore_tournament_id: Optional[str] = None
    raw_subdir: str = ""
    is_cup: bool = False
    active_v2: bool = True

    def resolve_raw_dir(self, base_raw_dir: Path) -> Path:
        if not self.raw_subdir:
            return base_raw_dir
        return base_raw_dir / self.raw_subdir


COMPETITIONS: dict[str, CompetitionEntry] = {
    "qsl": CompetitionEntry(
        id="qsl",
        name=LocalizedText(
            ar="دوري نجوم بنك الدوحة",
            en="Qatar Stars League",
            fr="Qatar Stars League",
        ),
        short_name=LocalizedText(
            ar="دوري نجوم قطر",
            en="QSL",
            fr="QSL",
        ),
        format="league",
        scores365_query="Stars League",
        scores365_id=408,
        scores365_match_keywords=("stars league",),
        scores365_exclude_keywords=("cup",),
        sofascore_tournament_id="825",
        raw_subdir="",
        is_cup=False,
        active_v2=True,
    ),
    "qatar-cup": CompetitionEntry(
        id="qatar-cup",
        name=LocalizedText(
            ar="كأس قطر",
            en="Qatar Cup",
            fr="Coupe du Qatar",
        ),
        short_name=LocalizedText(
            ar="كأس قطر",
            en="Qatar Cup",
            fr="Coupe du Qatar",
        ),
        format="knockout",
        scores365_query="Qatar Cup",
        scores365_id=5832,
        scores365_match_keywords=("qatar cup",),
        scores365_exclude_keywords=("amir", "emir", "qsl", "stars", "federation"),
        sofascore_tournament_id="10841",
        raw_subdir="cups/qatar-cup",
        is_cup=True,
        active_v2=True,
    ),
    "amir-cup": CompetitionEntry(
        id="amir-cup",
        name=LocalizedText(
            ar="كأس الأمير",
            en="Amir Cup",
            fr="Coupe de l'Émir",
        ),
        short_name=LocalizedText(
            ar="كأس الأمير",
            en="Amir Cup",
            fr="Coupe de l'Émir",
        ),
        format="knockout",
        scores365_query="Amir Cup",
        scores365_id=6242,
        scores365_match_keywords=("amir cup", "emir cup"),
        scores365_exclude_keywords=("qsl", "stars"),
        sofascore_tournament_id="10842",
        raw_subdir="cups/amir-cup",
        is_cup=True,
        active_v2=True,
    ),
    "qsl-cup": CompetitionEntry(
        id="qsl-cup",
        name=LocalizedText(
            ar="كأس دوري نجوم قطر",
            en="QSL Cup",
            fr="Coupe QSL",
        ),
        short_name=LocalizedText(
            ar="كأس QSL",
            en="QSL Cup",
            fr="Coupe QSL",
        ),
        format="group_and_knockout",
        scores365_query="QSL Cup",
        scores365_id=7653,
        scores365_match_keywords=("qsl cup", "ooredoo cup", "stars cup"),
        scores365_exclude_keywords=("amir", "emir"),
        sofascore_tournament_id="10840",
        raw_subdir="cups/qsl-cup",
        is_cup=True,
        active_v2=False,
    ),
    "qatar-second-division": CompetitionEntry(
        id="qatar-second-division",
        name=LocalizedText(
            ar="دوري الدرجة الثانية القطري",
            en="Qatar Second Division",
            fr="Deuxième division du Qatar",
        ),
        short_name=LocalizedText(
            ar="الدرجة الثانية",
            en="Q League",
            fr="D2 Qatar",
        ),
        format="league",
        scores365_query="Q League",
        scores365_id=5831,
        scores365_match_keywords=("q league", "second division"),
        scores365_exclude_keywords=("cup",),
        sofascore_tournament_id="10843",
        raw_subdir="cups/qatar-second-division",
        is_cup=False,
        active_v2=False,
    ),
}

ACTIVE_CUP_IDS: tuple[str, ...] = ("qatar-cup", "amir-cup")


def get_competition(competition_id: str) -> CompetitionEntry:
    """Return a registered ``CompetitionEntry`` or raise ``KeyError``."""
    cleaned = competition_id.strip().lower()
    if cleaned not in COMPETITIONS:
        raise KeyError(
            f"Unknown competition_id '{competition_id}'. "
            f"Valid values: {', '.join(sorted(COMPETITIONS.keys()))}"
        )
    return COMPETITIONS[cleaned]


def list_cup_competitions(*, active_only: bool = True) -> list[CompetitionEntry]:
    """List registered cup competitions in display order."""
    entries = [c for c in COMPETITIONS.values() if c.is_cup]
    if active_only:
        entries = [c for c in entries if c.active_v2]
    return entries


# ---------------------------------------------------------------------------
# Knockout & cup stage normalization
# ---------------------------------------------------------------------------

STAGE_CATALOG: dict[str, tuple[int, LocalizedText]] = {
    "PRELIM": (
        10,
        LocalizedText(
            ar="الدور التمهيدي",
            en="Preliminary Round",
            fr="Tour préliminaire",
        ),
    ),
    "R32": (
        20,
        LocalizedText(
            ar="دور الـ32",
            en="Round of 32",
            fr="Seizièmes de finale",
        ),
    ),
    "R16": (
        30,
        LocalizedText(
            ar="دور الـ16",
            en="Round of 16",
            fr="Huitièmes de finale",
        ),
    ),
    "QF": (
        40,
        LocalizedText(
            ar="ربع النهائي",
            en="Quarter-Finals",
            fr="Quarts de finale",
        ),
    ),
    "SF": (
        50,
        LocalizedText(
            ar="نصف النهائي",
            en="Semi-Finals",
            fr="Demi-finales",
        ),
    ),
    "THIRD": (
        55,
        LocalizedText(
            ar="تحديد المركز الثالث",
            en="Third Place",
            fr="Match pour la 3e place",
        ),
    ),
    "F": (
        60,
        LocalizedText(
            ar="النهائي",
            en="Final",
            fr="Finale",
        ),
    ),
}

_GROUP_RE = re.compile(r"group\s+([a-z0-9]+)", re.IGNORECASE)


def normalize_stage(
    raw_stage_name: Optional[str],
    *,
    round_number: int = 1,
    group_name: Optional[str] = None,
) -> tuple[str, LocalizedText, int]:
    """Map an upstream cup stage name into ``(stage_code, LocalizedText, sort_order)``."""
    raw = (raw_stage_name or "").strip()
    low = re.sub(r"[\s_-]+", " ", raw).lower()

    if group_name:
        grp_clean = re.sub(r"[^a-zA-Z0-9]+", "", group_name).upper() or "A"
        code = f"GROUP_{grp_clean}"
        return (
            code,
            LocalizedText(
                ar=f"المجموعة {grp_clean}",
                en=f"Group {grp_clean}",
                fr=f"Groupe {grp_clean}",
            ),
            5,
        )

    grp_match = _GROUP_RE.search(raw)
    if grp_match:
        grp_clean = grp_match.group(1).upper()
        code = f"GROUP_{grp_clean}"
        return (
            code,
            LocalizedText(
                ar=f"المجموعة {grp_clean}",
                en=f"Group {grp_clean}",
                fr=f"Groupe {grp_clean}",
            ),
            5,
        )

    if any(tok in low for tok in ("qualif", "prelim", "play in", "first round", "round 1")):
        order, label = STAGE_CATALOG["PRELIM"]
        return "PRELIM", label, order
    if "32" in low or "1/16" in low:
        order, label = STAGE_CATALOG["R32"]
        return "R32", label, order
    if "16" in low or "1/8" in low:
        order, label = STAGE_CATALOG["R16"]
        return "R16", label, order
    if "quarter" in low or "1/4" in low or low == "qf":
        order, label = STAGE_CATALOG["QF"]
        return "QF", label, order
    if "semi" in low or "1/2" in low or low == "sf":
        order, label = STAGE_CATALOG["SF"]
        return "SF", label, order
    if "third" in low or "3rd" in low:
        order, label = STAGE_CATALOG["THIRD"]
        return "THIRD", label, order
    if "final" in low or low == "f":
        order, label = STAGE_CATALOG["F"]
        return "F", label, order

    code = f"STAGE_{round_number:02d}"
    fallback_en = raw if raw else f"Round {round_number}"
    return (
        code,
        LocalizedText(
            ar=f"الدور {round_number}",
            en=fallback_en,
            fr=f"Tour {round_number}",
        ),
        100 + round_number,
    )


def get_stage_order(stage_code: Optional[str], fallback_round: int = 1) -> int:
    """Return canonical chronological order for a normalized ``stage_code``."""
    if not stage_code:
        return 100 + fallback_round
    upper = stage_code.upper()
    if upper in STAGE_CATALOG:
        return STAGE_CATALOG[upper][0]
    if upper.startswith("GROUP_"):
        return 5
    return 100 + fallback_round
