"""Canonical registry of the 12 QSL 2026-2027 clubs, aliases, and stadiums."""

from __future__ import annotations

import hashlib
import re
import unicodedata
from dataclasses import dataclass
from typing import Optional

from pipeline.schemas import ClubRef, LocalizedText

_CLUB_ID_RE = re.compile(r"^[a-z0-9_-]+$")
_ARABIC_DIACRITICS_RE = re.compile(r"[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]")
_NON_ALNUM_AR_RE = re.compile(r"[^\w\u0600-\u06FF]+")
_MULTI_SPACE_RE = re.compile(r"\s+")
_LEADING_CLUB_PREFIX_RE = re.compile(r"^(?:نادي|فريق)\s+")


@dataclass(frozen=True)
class ClubEntry:
    id: str
    name_ar: str
    name_en: str
    name_fr: str
    short_ar: str
    short_en: str
    short_fr: str
    primary_color: str
    secondary_color: str
    aliases: tuple[str, ...] = ()

    def to_club_ref(
        self,
        *,
        primary_color: Optional[str] = None,
        secondary_color: Optional[str] = None,
        logo_url: Optional[str] = None,
    ) -> ClubRef:
        return ClubRef(
            id=self.id,
            name=LocalizedText(ar=self.name_ar, en=self.name_en, fr=self.name_fr),
            short_name=LocalizedText(ar=self.short_ar, en=self.short_en, fr=self.short_fr),
            primary_color=primary_color or self.primary_color,
            secondary_color=secondary_color or self.secondary_color,
            logo_url=logo_url if logo_url is not None else f"/logos/{self.id}.png",
        )


CANONICAL_CLUBS: dict[str, ClubEntry] = {
    "al-rayyan": ClubEntry(
        id="al-rayyan",
        name_ar="الريان",
        name_en="Al-Rayyan",
        name_fr="Al-Rayyan",
        short_ar="ريان",
        short_en="RAY",
        short_fr="RAY",
        primary_color="#DC2626",
        secondary_color="#0A0A0A",
        aliases=(
            "Al Rayyan",
            "Al-Rayyan",
            "Al Rayyan SC",
            "Al-Rayyan SC",
            "Al Rayyan Sports Club",
            "Rayyan",
            "الريان",
            "نادي الريان",
        ),
    ),
    "al-duhail": ClubEntry(
        id="al-duhail",
        name_ar="الدحيل",
        name_en="Al-Duhail",
        name_fr="Al-Duhail",
        short_ar="دحيل",
        short_en="DUH",
        short_fr="DUH",
        primary_color="#B91C1C",
        secondary_color="#1E293B",
        aliases=(
            "Al Duhail",
            "Al-Duhail",
            "Al Duhail SC",
            "Al-Duhail SC",
            "Al Duhail Sports Club",
            "Al-Duhail Doha",
            "Duhail",
            "الدحيل",
            "نادي الدحيل",
        ),
    ),
    "al-sadd": ClubEntry(
        id="al-sadd",
        name_ar="السد",
        name_en="Al-Sadd",
        name_fr="Al-Sadd",
        short_ar="السد",
        short_en="SAD",
        short_fr="SAD",
        primary_color="#F8FAFC",
        secondary_color="#18181B",
        aliases=(
            "Al Sadd",
            "Al-Sadd",
            "Al Sadd SC",
            "Al-Sadd SC",
            "Al Sadd Sports Club",
            "Al-Sadd Doha",
            "Sadd",
            "السد",
            "نادي السد",
        ),
    ),
    "al-shamal": ClubEntry(
        id="al-shamal",
        name_ar="الشمال",
        name_en="Al-Shamal",
        name_fr="Al-Shamal",
        short_ar="شمال",
        short_en="SHM",
        short_fr="SHM",
        primary_color="#9F1239",
        secondary_color="#FFFFFF",
        aliases=(
            "Al Shamal",
            "Al-Shamal",
            "Al Shamal SC",
            "Al-Shamal SC",
            "Al Shamal Sports Club",
            "Shamal",
            "الشمال",
            "نادي الشمال",
        ),
    ),
    "lusail": ClubEntry(
        id="lusail",
        name_ar="لوسيل",
        name_en="Lusail SC",
        name_fr="Lusail SC",
        short_ar="لوسيل",
        short_en="LUS",
        short_fr="LUS",
        primary_color="#1E3A5F",
        secondary_color="#B8935A",
        aliases=(
            "Lusail",
            "Lusail SC",
            "Lusail Sports Club",
            "Lusail City",
            "Lusail City FC",
            "Al Lusail",
            "لوسيل",
            "نادي لوسيل",
        ),
    ),
    "al-gharafa": ClubEntry(
        id="al-gharafa",
        name_ar="الغرافة",
        name_en="Al-Gharafa",
        name_fr="Al-Gharafa",
        short_ar="غرافة",
        short_en="GHA",
        short_fr="GHA",
        primary_color="#FACC15",
        secondary_color="#1D4ED8",
        aliases=(
            "Al Gharafa",
            "Al-Gharafa",
            "Al Gharafa SC",
            "Al-Gharafa SC",
            "Al Gharafa Sports Club",
            "Al-Gharrafa",
            "Gharafa",
            "الغرافة",
            "نادي الغرافة",
        ),
    ),
    "al-wakrah": ClubEntry(
        id="al-wakrah",
        name_ar="الوكرة",
        name_en="Al-Wakrah",
        name_fr="Al-Wakrah",
        short_ar="وكرة",
        short_en="WAK",
        short_fr="WAK",
        primary_color="#0284C7",
        secondary_color="#FFFFFF",
        aliases=(
            "Al Wakrah",
            "Al-Wakrah",
            "Al Wakrah SC",
            "Al-Wakrah SC",
            "Al Wakrah Sports Club",
            "Al-Wakra",
            "Al Wakra",
            "Al Wakra SC",
            "Wakrah",
            "الوكرة",
            "نادي الوكرة",
        ),
    ),
    "al-arabi": ClubEntry(
        id="al-arabi",
        name_ar="العربي",
        name_en="Al-Arabi",
        name_fr="Al-Arabi",
        short_ar="عربي",
        short_en="ARA",
        short_fr="ARA",
        primary_color="#991B1B",
        secondary_color="#FFFFFF",
        aliases=(
            "Al Arabi",
            "Al-Arabi",
            "Al Arabi SC",
            "Al-Arabi SC",
            "Al Arabi Doha",
            "Al-Arabi Doha",
            "Al Arabi Sports Club",
            "Al-Arabi SC Doha",
            "العربي",
            "نادي العربي",
        ),
    ),
    "al-ahli": ClubEntry(
        id="al-ahli",
        name_ar="الأهلي",
        name_en="Al-Ahli",
        name_fr="Al-Ahli",
        short_ar="أهلي",
        short_en="AHL",
        short_fr="AHL",
        primary_color="#059669",
        secondary_color="#FFFFFF",
        aliases=(
            "Al Ahli",
            "Al-Ahli",
            "Al Ahli SC",
            "Al-Ahli SC",
            "Al Ahli Doha",
            "Al-Ahli Doha",
            "Al Ahli SC Doha",
            "Al Ahli Sports Club",
            "الأهلي",
            "الاهلي",
            "نادي الأهلي",
            "النادي الأهلي",
        ),
    ),
    "al-shahaniya": ClubEntry(
        id="al-shahaniya",
        name_ar="الشحانية",
        name_en="Al-Shahaniya",
        name_fr="Al-Shahaniya",
        short_ar="شحانية",
        short_en="SHH",
        short_fr="SHH",
        primary_color="#1D4ED8",
        secondary_color="#FFFFFF",
        aliases=(
            "Al Shahaniya",
            "Al-Shahaniya",
            "Al Shahaniya SC",
            "Al-Shahaniya SC",
            "Al Shahania",
            "Al-Shahania",
            "Al-Shahania SC",
            "Shahaniya SC",
            "Shahania SC",
            "Al-Shahaneya",
            "Al Shahaniya Sports Club",
            "الشحانية",
            "نادي الشحانية",
        ),
    ),
    "qatar-sc": ClubEntry(
        id="qatar-sc",
        name_ar="قطر",
        name_en="Qatar SC",
        name_fr="Qatar SC",
        short_ar="قطر",
        short_en="QSC",
        short_fr="QSC",
        primary_color="#EAB308",
        secondary_color="#111827",
        aliases=(
            "Qatar SC",
            "Qatar Sports Club",
            "Qatar Club",
            "Al Qatar",
            "Qatar",
            "قطر",
            "نادي قطر",
        ),
    ),
    "al-sailiya": ClubEntry(
        id="al-sailiya",
        name_ar="السيلية",
        name_en="Al-Sailiya",
        name_fr="Al-Sailiya",
        short_ar="سيلية",
        short_en="SAI",
        short_fr="SAI",
        primary_color="#0EA5E9",
        secondary_color="#0F172A",
        aliases=(
            "Al Sailiya",
            "Al-Sailiya",
            "Al Sailiya SC",
            "Al-Sailiya SC",
            "Al Sailiya Sports Club",
            "Al-Sailiyah",
            "Sailiya",
            "السيلية",
            "نادي السيلية",
        ),
    ),
}


SECOND_DIVISION_CLUBS: dict[str, ClubEntry] = {
    "al-khor": ClubEntry(
        id="al-khor",
        name_ar="الخور",
        name_en="Al-Khor",
        name_fr="Al-Khor",
        short_ar="خور",
        short_en="KHR",
        short_fr="KHR",
        primary_color="#0369A1",
        secondary_color="#F8FAFC",
        aliases=(
            "Al Khor",
            "Al-Khor",
            "Al Khor SC",
            "Al-Khor SC",
            "Al Khor Sports Club",
            "Khor",
            "الخور",
            "نادي الخور",
        ),
    ),
    "al-markhiya": ClubEntry(
        id="al-markhiya",
        name_ar="المرخية",
        name_en="Al-Markhiya",
        name_fr="Al-Markhiya",
        short_ar="مرخية",
        short_en="MRK",
        short_fr="MRK",
        primary_color="#7F1D1D",
        secondary_color="#F8FAFC",
        aliases=(
            "Al Markhiya",
            "Al-Markhiya",
            "Al Markhiya SC",
            "Al-Markhiya SC",
            "Markhiya",
            "Markhiya SC",
            "Al-Markhiya Sports Club",
            "المرخية",
            "نادي المرخية",
        ),
    ),
    "muaither": ClubEntry(
        id="muaither",
        name_ar="معيذر",
        name_en="Muaither",
        name_fr="Muaither",
        short_ar="معيذر",
        short_en="MUA",
        short_fr="MUA",
        primary_color="#4F46E5",
        secondary_color="#FFFFFF",
        aliases=(
            "Muaither",
            "Muaither SC",
            "Muaither Sports Club",
            "Al Muaither",
            "معيذر",
            "نادي معيذر",
        ),
    ),
    "al-kharaitiyat": ClubEntry(
        id="al-kharaitiyat",
        name_ar="الخريطيات",
        name_en="Al-Kharaitiyat",
        name_fr="Al-Kharaitiyat",
        short_ar="خريطيات",
        short_en="KHT",
        short_fr="KHT",
        primary_color="#1D4ED8",
        secondary_color="#FFFFFF",
        aliases=(
            "Al Kharaitiyat",
            "Al-Kharaitiyat",
            "Al Kharaitiyat SC",
            "Al-Kharaitiyat SC",
            "Al Kharitiyat",
            "Al-Kharitiyat",
            "Al Kharitiyat SC",
            "Al-Kharitiyath",
            "Kharaitiyat",
            "Kharitiyat",
            "الخريطيات",
            "نادي الخريطيات",
        ),
    ),
    "mesaimeer": ClubEntry(
        id="mesaimeer",
        name_ar="مسيمير",
        name_en="Mesaimeer",
        name_fr="Mesaimeer",
        short_ar="مسيمير",
        short_en="MES",
        short_fr="MES",
        primary_color="#B45309",
        secondary_color="#FFFFFF",
        aliases=(
            "Mesaimeer",
            "Mesaimeer SC",
            "Mesaimeer Sports Club",
            "Al Mesaimeer",
            "Al-Mesaimeer",
            "مسيمير",
            "نادي مسيمير",
        ),
    ),
    "al-bidda": ClubEntry(
        id="al-bidda",
        name_ar="البدع",
        name_en="Al-Bidda",
        name_fr="Al-Bidda",
        short_ar="البدع",
        short_en="BID",
        short_fr="BID",
        primary_color="#334155",
        secondary_color="#F8FAFC",
        aliases=(
            "Al Bidda",
            "Al-Bidda",
            "Al Bidda SC",
            "Al-Bidda SC",
            "Bidda",
            "Bidda SC",
            "البدع",
            "نادي البدع",
        ),
    ),
    "al-waab": ClubEntry(
        id="al-waab",
        name_ar="الوعب",
        name_en="Al-Waab",
        name_fr="Al-Waab",
        short_ar="الوعب",
        short_en="WAB",
        short_fr="WAB",
        primary_color="#0F766E",
        secondary_color="#FFFFFF",
        aliases=(
            "Al Waab",
            "Al-Waab",
            "Al Waab SC",
            "Al-Waab SC",
            "Waab",
            "الوعب",
            "نادي الوعب",
        ),
    ),
    "umm-salal": ClubEntry(
        id="umm-salal",
        name_ar="أم صلال",
        name_en="Umm Salal",
        name_fr="Umm Salal",
        short_ar="صلال",
        short_en="UMS",
        short_fr="UMS",
        primary_color="#EA580C",
        secondary_color="#FFFFFF",
        aliases=(
            "Umm Salal",
            "Umm-Salal",
            "Umm Salal SC",
            "Umm-Salal SC",
            "Umm Salal Sports Club",
            "أم صلال",
            "ام صلال",
            "نادي أم صلال",
        ),
    ),
}

ALL_CLUBS: dict[str, ClubEntry] = {**CANONICAL_CLUBS, **SECOND_DIVISION_CLUBS}


def normalize_alias_key(text: str) -> str:
    """Normalize a club or stadium name for case/punctuation/diacritic-insensitive matching."""
    cleaned = _ARABIC_DIACRITICS_RE.sub("", text.strip())
    # Normalize common Arabic alef variants (أ / إ / آ -> ا)
    cleaned = cleaned.replace("أ", "ا").replace("إ", "ا").replace("آ", "ا")
    cleaned = _NON_ALNUM_AR_RE.sub(" ", cleaned)
    cleaned = _MULTI_SPACE_RE.sub(" ", cleaned).strip().lower()
    cleaned = _LEADING_CLUB_PREFIX_RE.sub("", cleaned).strip()
    return cleaned


def _build_alias_index() -> dict[str, str]:
    index: dict[str, str] = {}
    for cid, entry in ALL_CLUBS.items():
        candidates = (
            cid,
            entry.name_en,
            entry.name_fr,
            entry.name_ar,
            *entry.aliases,
        )
        for alias in candidates:
            key = normalize_alias_key(alias)
            if key:
                index[key] = cid
    return index


_ALIAS_INDEX: dict[str, str] = _build_alias_index()


def slugify_club_id(raw_name: str) -> str:
    """Generate a deterministic slug strictly matching ``^[a-z0-9_-]+$``."""
    normalized = unicodedata.normalize("NFKD", raw_name or "")
    ascii_text = normalized.encode("ascii", "ignore").decode("ascii").lower()
    slug = re.sub(r"[^a-z0-9]+", "-", ascii_text).strip("-")
    if slug and _CLUB_ID_RE.match(slug):
        return slug
    digest = hashlib.sha1((raw_name or "unknown").encode("utf-8")).hexdigest()[:8]
    return f"club-{digest}"


def resolve_club(
    raw_name: str,
    *,
    ar_name: Optional[str] = None,
    fr_name: Optional[str] = None,
    primary_color: Optional[str] = None,
    secondary_color: Optional[str] = None,
    logo_url: Optional[str] = None,
) -> ClubRef:
    """Resolve an upstream club name to a canonical ``ClubRef`` (or safe fallback slug)."""
    keys_to_try = [normalize_alias_key(raw_name)]
    if ar_name:
        keys_to_try.append(normalize_alias_key(ar_name))
    if fr_name:
        keys_to_try.append(normalize_alias_key(fr_name))

    # Secondary check stripping trailing SC / Sports Club / Doha tokens.
    stripped_variants: list[str] = []
    for key in keys_to_try:
        reduced = re.sub(r"\b(?:sc|fc|sports club|club|doha)\b", "", key)
        reduced = _MULTI_SPACE_RE.sub(" ", reduced).strip()
        if reduced and reduced != key:
            stripped_variants.append(reduced)

    for key in (*keys_to_try, *stripped_variants):
        canonical_id = _ALIAS_INDEX.get(key)
        if canonical_id is not None:
            return ALL_CLUBS[canonical_id].to_club_ref(
                primary_color=primary_color if _is_hex_color(primary_color) else None,
                secondary_color=secondary_color if _is_hex_color(secondary_color) else None,
                logo_url=logo_url,
            )

    display_en = (raw_name or "Unknown Club").strip()
    fallback_slug = slugify_club_id(display_en)
    return ClubRef(
        id=fallback_slug,
        name=LocalizedText(
            ar=(ar_name or display_en).strip(),
            en=display_en,
            fr=(fr_name or display_en).strip(),
        ),
        primary_color=primary_color if _is_hex_color(primary_color) else None,
        secondary_color=secondary_color if _is_hex_color(secondary_color) else None,
        logo_url=logo_url,
    )


def _is_hex_color(value: Optional[str]) -> bool:
    return bool(value and re.fullmatch(r"#[0-9A-Fa-f]{6}", value))


STADIUM_REGISTRY: dict[str, LocalizedText] = {
    "khalifa international stadium": LocalizedText(
        ar="استاد خليفة الدولي",
        en="Khalifa International Stadium",
        fr="Stade international Khalifa",
    ),
    "jassim bin hamad stadium": LocalizedText(
        ar="استاد جاسم بن حمد",
        en="Jassim bin Hamad Stadium",
        fr="Stade Jassim bin Hamad",
    ),
    "ahmad bin ali stadium": LocalizedText(
        ar="استاد أحمد بن علي",
        en="Ahmad bin Ali Stadium",
        fr="Stade Ahmad bin Ali",
    ),
    "ahmed bin ali stadium": LocalizedText(
        ar="استاد أحمد بن علي",
        en="Ahmad bin Ali Stadium",
        fr="Stade Ahmad bin Ali",
    ),
    "al janoub stadium": LocalizedText(
        ar="استاد الجنوب",
        en="Al Janoub Stadium",
        fr="Stade Al Janoub",
    ),
    "al thumama stadium": LocalizedText(
        ar="استاد الثمامة",
        en="Al Thumama Stadium",
        fr="Stade Al Thumama",
    ),
    "al bayt stadium": LocalizedText(
        ar="استاد البيت",
        en="Al Bayt Stadium",
        fr="Stade Al Bayt",
    ),
    "abdullah bin khalifa stadium": LocalizedText(
        ar="استاد عبد الله بن خليفة",
        en="Abdullah bin Khalifa Stadium",
        fr="Stade Abdullah bin Khalifa",
    ),
    "thani bin jassim stadium": LocalizedText(
        ar="استاد ثاني بن جاسم",
        en="Thani bin Jassim Stadium",
        fr="Stade Thani bin Jassim",
    ),
    "suheim bin hamad stadium": LocalizedText(
        ar="استاد سحيم بن حمد",
        en="Suheim bin Hamad Stadium",
        fr="Stade Suheim bin Hamad",
    ),
    "grand hamad stadium": LocalizedText(
        ar="استاد حمد الكبير",
        en="Grand Hamad Stadium",
        fr="Stade Grand Hamad",
    ),
    "hamad bin khalifa stadium": LocalizedText(
        ar="استاد حمد بن خليفة",
        en="Hamad bin Khalifa Stadium",
        fr="Stade Hamad bin Khalifa",
    ),
    "al khor stadium": LocalizedText(
        ar="استاد الخور",
        en="Al Khor Stadium",
        fr="Stade Al Khor",
    ),
    "education city stadium": LocalizedText(
        ar="استاد المدينة التعليمية",
        en="Education City Stadium",
        fr="Stade Education City",
    ),
    "lusail stadium": LocalizedText(
        ar="استاد لوسيل",
        en="Lusail Stadium",
        fr="Stade de Lusail",
    ),
    "saoud bin abdulrahman stadium": LocalizedText(
        ar="استاد سعود بن عبد الرحمن",
        en="Saoud bin Abdulrahman Stadium",
        fr="Stade Saoud bin Abdulrahman",
    ),
    "al gharafa stadium": LocalizedText(
        ar="استاد ثاني بن جاسم",
        en="Thani bin Jassim Stadium",
        fr="Stade Thani bin Jassim",
    ),
    "al shamal sc stadium": LocalizedText(
        ar="استاد الشمال",
        en="Al-Shamal SC Stadium",
        fr="Stade d'Al-Shamal",
    ),
    "al-shamal stadium": LocalizedText(
        ar="استاد الشمال",
        en="Al-Shamal SC Stadium",
        fr="Stade d'Al-Shamal",
    ),
    "al wakrah stadium": LocalizedText(
        ar="استاد الجنوب",
        en="Al Janoub Stadium",
        fr="Stade Al Janoub",
    ),
}

_NORMALIZED_STADIUMS: dict[str, LocalizedText] = {
    normalize_alias_key(k): v for k, v in STADIUM_REGISTRY.items()
}


def resolve_stadium(
    name_en: Optional[str],
    *,
    name_ar: Optional[str] = None,
    name_fr: Optional[str] = None,
) -> Optional[LocalizedText]:
    """Return localized ``{ar, en, fr}`` stadium name, or None if unavailable."""
    cleaned_en = (name_en or "").strip()
    cleaned_ar = (name_ar or "").strip()
    cleaned_fr = (name_fr or "").strip()
    if not (cleaned_en or cleaned_ar or cleaned_fr):
        return None

    base_raw = cleaned_en or cleaned_fr or cleaned_ar
    key = normalize_alias_key(base_raw)
    known = _NORMALIZED_STADIUMS.get(key)
    if known is not None:
        return known

    # Try stripping parenthetical aliases before normalizing (e.g. "Thani Bin Jassim Stadium (Al-Gharafah Stadium)").
    without_parens = re.sub(r"\(.*?\)", "", base_raw).strip()
    short_key = normalize_alias_key(without_parens)
    if short_key in _NORMALIZED_STADIUMS:
        return _NORMALIZED_STADIUMS[short_key]

    base = base_raw
    return LocalizedText(
        ar=cleaned_ar or base,
        en=cleaned_en or base,
        fr=cleaned_fr or base,
    )


def make_match_id(
    round_number: int,
    home_id: str,
    away_id: str,
    season: str = "2026-2027",
    *,
    competition_id: str = "qsl",
    stage_code: Optional[str] = None,
) -> str:
    """Build a deterministic, URL-safe, provider-agnostic match identifier."""
    parts = re.findall(r"\d{4}", season)
    if len(parts) >= 2:
        season_tag = f"{parts[0]}-{parts[1][-2:]}"
    else:
        season_tag = re.sub(r"[^a-z0-9]+", "-", season.lower()).strip("-") or "season"
    comp_slug = re.sub(r"[^a-z0-9-]+", "-", (competition_id or "qsl").lower()).strip("-") or "qsl"
    if comp_slug == "qsl" and not stage_code:
        return f"qsl-{season_tag}-r{round_number:02d}-{home_id}-{away_id}"
    if stage_code:
        stage_slug = re.sub(r"[^a-z0-9]+", "-", stage_code.lower()).strip("-") or f"r{round_number:02d}"
        return f"{comp_slug}-{season_tag}-{stage_slug}-{home_id}-{away_id}"
    return f"{comp_slug}-{season_tag}-r{round_number:02d}-{home_id}-{away_id}"
