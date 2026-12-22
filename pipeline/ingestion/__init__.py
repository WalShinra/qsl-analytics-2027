"""Modular, provider-agnostic ingestion adapters for Qatar Stars League 2026-2027."""

from pipeline.ingestion.base import (
    IngestionError,
    LeagueDataSource,
    RoundSyncResult,
    SeasonContext,
    SourceBlockedError,
    TournamentNotFoundError,
)
from pipeline.ingestion.club_registry import (
    CANONICAL_CLUBS,
    STADIUM_REGISTRY,
    make_match_id,
    resolve_club,
    resolve_stadium,
    slugify_club_id,
)
from pipeline.ingestion.qsl_collector import (
    DEFAULT_QFA_OVERRIDES_PATH,
    QFA_TALENTED_MIN_BIRTH_YEAR,
    PoliteHttpClient,
    Scores365QSLCollector,
    SofascoreQSLCollector,
    classify_qfa_category,
    load_qfa_overrides,
)

__all__ = [
    "CANONICAL_CLUBS",
    "DEFAULT_QFA_OVERRIDES_PATH",
    "IngestionError",
    "LeagueDataSource",
    "PoliteHttpClient",
    "QFA_TALENTED_MIN_BIRTH_YEAR",
    "RoundSyncResult",
    "STADIUM_REGISTRY",
    "Scores365QSLCollector",
    "SeasonContext",
    "SofascoreQSLCollector",
    "SourceBlockedError",
    "TournamentNotFoundError",
    "classify_qfa_category",
    "load_qfa_overrides",
    "make_match_id",
    "resolve_club",
    "resolve_stadium",
    "slugify_club_id",
]
