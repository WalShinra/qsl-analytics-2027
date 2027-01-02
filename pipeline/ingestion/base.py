"""Abstract provider interface and shared data structures for QSL ingestion."""

from __future__ import annotations

from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from typing import Optional

from pipeline.schemas import CompetitionFormat, MatchInput


class IngestionError(RuntimeError):
    """Base error raised when a data provider fails during ingestion."""


class SourceBlockedError(IngestionError):
    """Raised when a provider blocks access (e.g., 403, WAF, or anti-bot challenge)."""


class TournamentNotFoundError(IngestionError):
    """Raised when a competition or the requested season cannot be auto-discovered."""


@dataclass(frozen=True)
class SeasonContext:
    """Resolved tournament and season identifiers discovered automatically from a provider."""

    tournament_id: str
    season_id: str
    season_label: str
    league_name: str
    available_rounds: list[int]
    current_round: Optional[int] = None
    competition_id: str = "qsl"
    competition_format: CompetitionFormat = "league"


@dataclass
class RoundSyncResult:
    """Outcome of fetching and normalizing a single matchweek round or cup stage."""

    round_number: int
    matches: list[MatchInput]
    fetched_matches: int
    cached_matches: int
    warnings: list[str] = field(default_factory=list)


class LeagueDataSource(ABC):
    """Provider-agnostic adapter interface for fetching QSL and QFA cup match data.

    Designed so commercial or public feeds (Sofascore, 365Scores, Opta,
    SkillCorner, API-Football) can be swapped behind a single contract.
    """

    @property
    @abstractmethod
    def source_name(self) -> str:
        """Short identifier of the upstream data provider."""

    @abstractmethod
    def discover_season(
        self,
        season_label: str = "2026-2027",
        competition_id: str = "qsl",
    ) -> SeasonContext:
        """Automatically discover the tournament ID, season ID, and available rounds/stages."""

    @abstractmethod
    def fetch_round(
        self,
        season: SeasonContext,
        round_number: int,
        existing_finished: Optional[dict[str, MatchInput]] = None,
        force: bool = False,
    ) -> RoundSyncResult:
        """Fetch all matches for ``round_number``.

        When ``force`` is False, any match whose deterministic ``match_id`` is
        already present in ``existing_finished`` is reused directly without
        issuing detail requests.
        """

    def close(self) -> None:
        """Release any underlying HTTP or browser resources."""

    def __enter__(self) -> LeagueDataSource:
        return self

    def __exit__(self, exc_type: object, exc: object, tb: object) -> None:
        self.close()
