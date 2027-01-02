"""Concrete QSL 2026-2027 collectors (365Scores primary, Sofascore fallback) and QFA classifier."""

from __future__ import annotations

import json
import logging
import random
import re
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Optional
from urllib.parse import urlencode

from pipeline.ingestion.base import (
    IngestionError,
    LeagueDataSource,
    RoundSyncResult,
    SeasonContext,
    SourceBlockedError,
    TournamentNotFoundError,
)
from pipeline.ingestion.club_registry import (
    make_match_id,
    normalize_alias_key,
    resolve_club,
    resolve_stadium,
)
from pipeline.ingestion.competition_registry import (
    get_competition,
    normalize_stage,
)
from pipeline.schemas import (
    GoalEvent,
    LocalizedText,
    MatchInput,
    MatchStatus,
    PlayerAppearance,
    PlayerCategory,
    PositionGroup,
)

logger = logging.getLogger(__name__)

REPO_ROOT = Path(__file__).resolve().parent.parent.parent
DEFAULT_QFA_OVERRIDES_PATH = REPO_ROOT / "data" / "reference" / "qfa_overrides.json"
QFA_TALENTED_MIN_BIRTH_YEAR = 2005  # Foreign players born in 2005 or later (<= 21 in 2026-27)

_DEFAULT_HEADERS = {
    "Accept": "application/json, text/plain, */*",
    "Accept-Language": "en-US,en;q=0.9,ar;q=0.8",
}

_CHALLENGE_MARKERS = (
    "cf-turnstile",
    "turnstile_silent",
    "g-recaptcha",
    "hcaptcha",
    "verify you are human",
    "just a moment...",
    "challenge-platform",
)


# ---------------------------------------------------------------------------
# QFA 2026-2027 squad quota classification & overrides
# ---------------------------------------------------------------------------


def _parse_category(value: Any) -> Optional[PlayerCategory]:
    if isinstance(value, PlayerCategory):
        return value
    if not isinstance(value, str):
        return None
    low = value.strip().lower()
    for cat in PlayerCategory:
        if cat.value == low:
            return cat
    return None


def load_qfa_overrides(path: Optional[Path] = DEFAULT_QFA_OVERRIDES_PATH) -> dict[str, PlayerCategory]:
    """Load optional ``data/reference/qfa_overrides.json`` mapping player IDs/names to QFA category.

    Returns an empty dict when the file does not exist so ingestion never blocks on it.
    Accepts either a flat dict (``{"12345": "local", "player name": "local"}``) or
    a structured dict (``{"by_id": {...}, "by_name": {...}}``).
    """
    if path is None or not path.exists():
        return {}

    raw = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(raw, dict):
        logger.warning("QFA overrides file '%s' is not a JSON object; ignoring.", path)
        return {}

    overrides: dict[str, PlayerCategory] = {}

    if "by_id" in raw or "by_name" in raw:
        by_id = raw.get("by_id") or {}
        if isinstance(by_id, dict):
            for k, v in by_id.items():
                cat = _parse_category(v)
                if cat is not None:
                    overrides[f"id:{str(k).strip()}"] = cat
        by_name = raw.get("by_name") or {}
        if isinstance(by_name, dict):
            for k, v in by_name.items():
                cat = _parse_category(v)
                if cat is not None:
                    overrides[f"name:{normalize_alias_key(str(k))}"] = cat
        return overrides

    for k, v in raw.items():
        if str(k).startswith("_"):
            continue
        cat = _parse_category(v)
        if cat is None:
            continue
        key_str = str(k).strip()
        overrides[f"id:{key_str}"] = cat
        norm_name = normalize_alias_key(key_str)
        if norm_name:
            overrides[f"name:{norm_name}"] = cat

    return overrides


def _extract_birth_year(
    *,
    birth_year: Optional[int] = None,
    dob_timestamp: Optional[int] = None,
    birthdate_iso: Optional[str] = None,
) -> Optional[int]:
    if birth_year is not None and 1950 <= birth_year <= 2020:
        return birth_year
    if dob_timestamp is not None:
        try:
            return datetime.fromtimestamp(dob_timestamp, tz=timezone.utc).year
        except (OSError, OverflowError, ValueError):
            pass
    if birthdate_iso:
        match = re.match(r"^(\d{4})", birthdate_iso.strip())
        if match:
            year = int(match.group(1))
            if 1950 <= year <= 2020:
                return year
    return None


def classify_qfa_category(
    *,
    player_id: Optional[str] = None,
    player_name: Optional[str] = None,
    nationality: Optional[str] = None,
    birth_year: Optional[int] = None,
    dob_timestamp: Optional[int] = None,
    birthdate_iso: Optional[str] = None,
    overrides: Optional[dict[str, PlayerCategory]] = None,
    talented_min_birth_year: int = QFA_TALENTED_MIN_BIRTH_YEAR,
) -> PlayerCategory:
    """Classify a player under the QFA 2026-2027 quota rules (5 foreign + 2 talented).

    Priority:
    1. Explicit override from ``data/reference/qfa_overrides.json``.
    2. Nationality ``QAT`` / ``QA`` / ``Qatar`` -> ``local``.
    3. Non-Qatari born in 2005 or later (age <= 21) -> ``talented``.
    4. Otherwise -> ``foreign``.
    """
    if overrides:
        if player_id is not None:
            pid_key = f"id:{str(player_id).strip()}"
            if pid_key in overrides:
                return overrides[pid_key]
            # Support plain dict callers passing bare player_id/name keys.
            if str(player_id).strip() in overrides:
                return overrides[str(player_id).strip()]
        if player_name:
            norm = normalize_alias_key(player_name)
            name_key = f"name:{norm}"
            if name_key in overrides:
                return overrides[name_key]
            if norm in overrides:
                return overrides[norm]

    nat = (nationality or "").strip().upper()
    if nat in {"QAT", "QA", "QATAR"}:
        return PlayerCategory.LOCAL

    year = _extract_birth_year(
        birth_year=birth_year,
        dob_timestamp=dob_timestamp,
        birthdate_iso=birthdate_iso,
    )
    if year is not None and year >= talented_min_birth_year:
        return PlayerCategory.TALENTED

    return PlayerCategory.FOREIGN


# ---------------------------------------------------------------------------
# Polite HTTP transport (curl_cffi Chrome impersonation + optional Playwright)
# ---------------------------------------------------------------------------


def _contains_challenge(text: str) -> bool:
    low = (text or "").lower()
    return any(marker in low for marker in _CHALLENGE_MARKERS)


class PoliteHttpClient:
    """HTTP JSON client using ``curl_cffi`` impersonating Chrome with polite jitter & retry.

    Falls back to headless Playwright on persistent 403 responses when installed,
    and immediately aborts with ``SourceBlockedError`` if a CAPTCHA/Turnstile
    challenge is encountered (no challenge bypassing).
    """

    def __init__(
        self,
        *,
        min_delay: float = 1.0,
        max_delay: float = 2.0,
        max_retries: int = 3,
        backoff_base: float = 1.5,
        timeout: float = 20.0,
        enable_playwright_fallback: bool = True,
        headless: bool = True,
        browser_origin: Optional[str] = None,
        extra_headers: Optional[dict[str, str]] = None,
    ) -> None:
        self.min_delay = min_delay
        self.max_delay = max_delay
        self.max_retries = max_retries
        self.backoff_base = backoff_base
        self.timeout = timeout
        self.enable_playwright_fallback = enable_playwright_fallback
        self.headless = headless
        self.browser_origin = browser_origin
        self.headers = {**_DEFAULT_HEADERS, **(extra_headers or {})}

        self._session: Any = None
        self._last_request_ts: Optional[float] = None
        self._playwright: Any = None
        self._browser: Any = None
        self._context: Any = None
        self._page: Any = None
        self._api_page: Any = None
        self._browser_origin_loaded: Optional[str] = None
        self._use_playwright_only: bool = False

    def _ensure_session(self) -> Any:
        if self._session is not None:
            return self._session
        try:
            from curl_cffi import requests as curl_requests

            self._session = curl_requests.Session(impersonate="chrome")
        except ImportError:
            import requests

            self._session = requests.Session()
        return self._session

    def _polite_sleep(self) -> None:
        if self.max_delay <= 0:
            return
        if self._last_request_ts is not None:
            target_gap = random.uniform(self.min_delay, self.max_delay)
            elapsed = time.monotonic() - self._last_request_ts
            remaining = target_gap - elapsed
            if remaining > 0:
                time.sleep(remaining)
        self._last_request_ts = time.monotonic()

    def _build_url(self, url: str, params: Optional[dict[str, Any]] = None) -> str:
        if not params:
            return url
        return f"{url}{'&' if '?' in url else '?'}{urlencode(params)}"

    def _fetch_via_playwright(self, full_url: str) -> Any:
        if not self.enable_playwright_fallback:
            raise SourceBlockedError(f"403 Forbidden from {full_url} (Playwright fallback disabled).")
        try:
            from playwright.sync_api import sync_playwright
        except ImportError as exc:
            raise SourceBlockedError(
                f"403 Forbidden from {full_url} and optional 'playwright' package is not installed."
            ) from exc

        origin = self.browser_origin
        if not origin:
            match = re.match(r"^(https?://[^/]+)", full_url)
            origin = match.group(1) if match else full_url

        if self._page is None:
            self._playwright = sync_playwright().start()
            self._browser = self._playwright.chromium.launch(headless=self.headless)
            context_kwargs: dict[str, Any] = {"locale": "en-US"}
            if "User-Agent" in self.headers:
                context_kwargs["user_agent"] = self.headers["User-Agent"]
            self._context = self._browser.new_context(**context_kwargs)
            self._page = self._context.new_page()

        if self._browser_origin_loaded != origin:
            resp = self._page.goto(origin, wait_until="domcontentloaded", timeout=int(self.timeout * 1000))
            body_preview = self._page.content()[:4000]
            if (resp is not None and resp.status == 403) or _contains_challenge(body_preview):
                raise SourceBlockedError(
                    f"Access blocked or anti-bot challenge detected at {origin}."
                )
            self._browser_origin_loaded = origin

        self._polite_sleep()
        result = self._page.evaluate(
            """async (targetUrl) => {
                try {
                    const res = await fetch(targetUrl, {
                        headers: { 'Accept': 'application/json, text/plain, */*' },
                        credentials: 'include'
                    });
                    return { ok: true, status: res.status, text: await res.text() };
                } catch (err) {
                    return { ok: false, status: 0, text: '', error: String(err) };
                }
            }""",
            full_url,
        )

        if not result.get("ok", True):
            logger.info(
                "Playwright fetch(%s) failed (%s); falling back to direct page navigation.",
                full_url,
                result.get("error"),
            )
            if self._api_page is None:
                self._api_page = self._context.new_page()
            resp = self._api_page.goto(
                full_url,
                wait_until="domcontentloaded",
                timeout=int(self.timeout * 1000),
            )
            if resp is None:
                raise IngestionError(f"No response received via Playwright navigation for {full_url}.")
            status = int(resp.status)
            text = resp.text()
        else:
            status = int(result.get("status", 0))
            text = str(result.get("text", ""))

        if status == 403 or _contains_challenge(text):
            raise SourceBlockedError(f"Blocked (HTTP {status}) via Playwright for {full_url}.")
        if status >= 400:
            raise IngestionError(f"HTTP {status} via Playwright for {full_url}.")
        return json.loads(text)

    def get_json(self, url: str, params: Optional[dict[str, Any]] = None) -> Any:
        full_url = self._build_url(url, params)

        if self._use_playwright_only:
            return self._fetch_via_playwright(full_url)

        session = self._ensure_session()
        last_error: Optional[Exception] = None

        for attempt in range(self.max_retries + 1):
            self._polite_sleep()
            try:
                resp = session.get(full_url, headers=self.headers, timeout=self.timeout)
                status = int(resp.status_code)
                text = resp.text or ""

                if status == 200:
                    return resp.json()

                if status == 403 or _contains_challenge(text):
                    if _contains_challenge(text):
                        raise SourceBlockedError(
                            f"Anti-bot challenge detected at {full_url} (HTTP {status})."
                        )
                    logger.info("HTTP 403 for %s; attempting optional Playwright fallback.", full_url)
                    data = self._fetch_via_playwright(full_url)
                    self._use_playwright_only = True
                    return data

                if status in (429, 500, 502, 503, 504) and attempt < self.max_retries:
                    delay = self.backoff_base * (2**attempt) + random.uniform(0.0, 0.5)
                    logger.warning(
                        "HTTP %d for %s (attempt %d/%d); retrying in %.1fs.",
                        status,
                        full_url,
                        attempt + 1,
                        self.max_retries + 1,
                        delay,
                    )
                    time.sleep(delay)
                    continue

                raise IngestionError(f"HTTP {status} from {full_url}: {text[:200]}")

            except SourceBlockedError:
                raise
            except (json.JSONDecodeError, ValueError) as exc:
                raise IngestionError(f"Invalid JSON returned by {full_url}: {exc}") from exc
            except IngestionError:
                raise
            except Exception as exc:
                last_error = exc
                if attempt < self.max_retries:
                    delay = self.backoff_base * (2**attempt) + random.uniform(0.0, 0.5)
                    logger.warning(
                        "Request error for %s (%s, attempt %d/%d); retrying in %.1fs.",
                        full_url,
                        exc,
                        attempt + 1,
                        self.max_retries + 1,
                        delay,
                    )
                    time.sleep(delay)
                    continue

        raise IngestionError(f"Failed to fetch {full_url} after {self.max_retries + 1} attempts: {last_error}")

    def close(self) -> None:
        if self._api_page is not None:
            try:
                self._api_page.close()
            except Exception:
                pass
            self._api_page = None
        if self._page is not None:
            try:
                self._page.close()
            except Exception:
                pass
            self._page = None
        if self._context is not None:
            try:
                self._context.close()
            except Exception:
                pass
            self._context = None
        if self._browser is not None:
            try:
                self._browser.close()
            except Exception:
                pass
            self._browser = None
        if self._playwright is not None:
            try:
                self._playwright.stop()
            except Exception:
                pass
            self._playwright = None
        if self._session is not None:
            try:
                self._session.close()
            except Exception:
                pass
            self._session = None


# ---------------------------------------------------------------------------
# Shared stat/goal validation helpers
# ---------------------------------------------------------------------------


def _parse_float(value: Any) -> Optional[float]:
    if value is None or isinstance(value, bool):
        return None
    if isinstance(value, (int, float)):
        return float(value)
    if isinstance(value, str):
        cleaned = value.strip().rstrip("%").replace(",", ".")
        if not cleaned or cleaned in {"-", "N/A"}:
            return None
        try:
            return float(cleaned)
        except ValueError:
            return None
    return None


def _parse_int(value: Any) -> Optional[int]:
    if value is None or isinstance(value, bool):
        return None
    if isinstance(value, int):
        return value
    if isinstance(value, float):
        return int(round(value))
    if isinstance(value, str):
        cleaned = value.strip().rstrip("'")
        if not cleaned or cleaned in {"-", "N/A"}:
            return None
        # Handle fraction formats like "2/5" if ever encountered -> take leading integer.
        match = re.match(r"^(-?\d+)", cleaned)
        if match:
            return int(match.group(1))
    return None


def _parse_nonneg_int(value: Any) -> Optional[int]:
    val = _parse_int(value)
    if val is None or val < 0:
        return None
    return val


_ARABIC_SCRIPT_RE = re.compile(r"[\u0600-\u06FF]")


def _clean_arabic_name(value: Any) -> Optional[str]:
    """Return a trimmed Arabic-script player name, or None when absent/Latin-only."""
    if not isinstance(value, str):
        return None
    cleaned = value.strip()
    if not cleaned or not _ARABIC_SCRIPT_RE.search(cleaned):
        return None
    return cleaned


def _parse_pass_accuracy_from_passes_stat(value: Any) -> Optional[float]:
    """Extract pass accuracy percentage (0..100) from a 'Passes Completed' stat like '27/29 (93%)'."""
    if not isinstance(value, str):
        return None
    cleaned = value.strip()
    if not cleaned or cleaned in {"-", "N/A"}:
        return None
    frac_match = re.match(r"^\s*(\d+)\s*/\s*(\d+)", cleaned)
    if frac_match:
        completed = int(frac_match.group(1))
        attempted = int(frac_match.group(2))
        if attempted <= 0 or completed > attempted:
            return None
        pct_match = re.search(r"\(\s*(\d+(?:[.,]\d+)?)\s*%\s*\)", cleaned)
        if pct_match:
            pct = float(pct_match.group(1).replace(",", "."))
            if 0.0 <= pct <= 100.0:
                return round(pct, 1)
        return round(100.0 * completed / attempted, 1)
    pct_match = re.search(r"(\d+(?:[.,]\d+)?)\s*%", cleaned)
    if pct_match:
        pct = float(pct_match.group(1).replace(",", "."))
        if 0.0 <= pct <= 100.0:
            return round(pct, 1)
    return None


def _sanitize_shots(
    match_id: str,
    shots_home: Optional[int],
    shots_away: Optional[int],
    sot_home: Optional[int],
    sot_away: Optional[int],
    warnings: list[str],
) -> tuple[Optional[int], Optional[int], Optional[int], Optional[int]]:
    if shots_home is not None and shots_home < 0:
        shots_home = None
    if shots_away is not None and shots_away < 0:
        shots_away = None
    if sot_home is not None and sot_home < 0:
        sot_home = None
    if sot_away is not None and sot_away < 0:
        sot_away = None

    if shots_home is not None and sot_home is not None and sot_home > shots_home:
        warnings.append(
            f"{match_id}: shots_on_target_home ({sot_home}) > shots_home ({shots_home}); clearing SOT."
        )
        sot_home = None
    if shots_away is not None and sot_away is not None and sot_away > shots_away:
        warnings.append(
            f"{match_id}: shots_on_target_away ({sot_away}) > shots_away ({shots_away}); clearing SOT."
        )
        sot_away = None
    return shots_home, shots_away, sot_home, sot_away


def _sanitize_possession(
    match_id: str,
    poss_home: Optional[float],
    poss_away: Optional[float],
    warnings: list[str],
) -> tuple[Optional[float], Optional[float]]:
    if poss_home is not None and not (0.0 <= poss_home <= 100.0):
        poss_home = None
    if poss_away is not None and not (0.0 <= poss_away <= 100.0):
        poss_away = None
    if poss_home is not None and poss_away is not None and abs((poss_home + poss_away) - 100.0) > 1.5:
        warnings.append(
            f"{match_id}: possession sum ({poss_home} + {poss_away}) invalid; clearing possession."
        )
        return None, None
    return poss_home, poss_away


def _season_matches_label(
    candidate: str,
    target_label: str,
    *,
    allow_single_year: bool = False,
) -> bool:
    """Match season strings like '26/27', '2026/2027', '2026-2027', or single-year cup editions."""
    target_years = re.findall(r"\d{4}", target_label)
    if len(target_years) >= 2:
        y1, y2 = target_years[0], target_years[1]
        short_pair = (y1[-2:], y2[-2:])
        nums = re.findall(r"\d{2,4}", candidate)
        if y1 in nums and y2 in nums:
            return True
        if len(nums) >= 2 and (nums[0][-2:], nums[1][-2:]) == short_pair:
            return True
        if allow_single_year and len(nums) == 1:
            return nums[0] in {y1, y2}
        return False
    return target_label.lower() in candidate.lower()


def _select_season_entry(
    seasons: list[dict[str, Any]],
    season_label: str,
    *,
    allow_single_year: bool = False,
    text_fn: Any = lambda s: str(s.get("name") or ""),
) -> Optional[dict[str, Any]]:
    """Select the best matching season dict, preferring exact two-year matches over single-year cup seasons."""
    for s in seasons:
        if _season_matches_label(text_fn(s), season_label, allow_single_year=False):
            return s
    if not allow_single_year:
        return None
    target_years = re.findall(r"\d{4}", season_label)
    # Prefer the second year (e.g. 2027 for Amir Cup 2026-2027), then the first year (e.g. 2026 for Qatar Cup).
    for preferred_year in reversed(target_years):
        for s in seasons:
            nums = re.findall(r"\d{4}", text_fn(s))
            if len(nums) == 1 and nums[0] == preferred_year:
                return s
    return None


def _extract_365_knockout_outcome(
    game: dict[str, Any],
    detail_game: dict[str, Any],
    *,
    competition_format: str,
    group_name: Optional[str],
    home_team_id: str,
    away_team_id: str,
    home_goals: Optional[int],
    away_goals: Optional[int],
) -> tuple[bool, Optional[int], Optional[int], Optional[str]]:
    """Extract (went_to_extra_time, penalties_home, penalties_away, qualified_team_id) from 365Scores."""
    stages = detail_game.get("stages") or game.get("stages") or []
    status_text = (
        f"{detail_game.get('statusText') or ''} {detail_game.get('shortStatusText') or ''} "
        f"{game.get('statusText') or ''} {game.get('shortStatusText') or ''}"
    ).lower()

    went_to_extra_time = "extra" in status_text or "aet" in status_text
    penalties_home: Optional[int] = None
    penalties_away: Optional[int] = None

    for st in stages:
        if not isinstance(st, dict):
            continue
        st_id = _parse_int(st.get("id"))
        st_name = str(st.get("name") or "").lower()
        st_short = str(st.get("shortName") or "").lower()
        if st_id == 10 or "extra" in st_name or "aet" in st_short:
            went_to_extra_time = True
        if st_id == 11 or "pen" in st_name or "pen" in st_short:
            ph = _parse_nonneg_int(st.get("homeCompetitorScore"))
            pa = _parse_nonneg_int(st.get("awayCompetitorScore"))
            if ph is None:
                ph = _parse_nonneg_int(st.get("homeCompetitorExtraScore"))
            if pa is None:
                pa = _parse_nonneg_int(st.get("awayCompetitorExtraScore"))
            if ph is not None and pa is not None:
                penalties_home = ph
                penalties_away = pa

    # Fallback: parse explicit shootout score from winDescription if stages omitted it.
    if penalties_home is None and penalties_away is None:
        win_desc = str(detail_game.get("winDescription") or game.get("winDescription") or "")
        if "penalt" in win_desc.lower():
            m = re.search(r"(\d+)\s*[-:]\s*(\d+)", win_desc)
            if m:
                penalties_home = int(m.group(1))
                penalties_away = int(m.group(2))

    qualified_team_id: Optional[str] = None
    if competition_format != "league" and not group_name:
        home_comp_det = detail_game.get("homeCompetitor") or {}
        away_comp_det = detail_game.get("awayCompetitor") or {}
        home_comp_top = game.get("homeCompetitor") or {}
        away_comp_top = game.get("awayCompetitor") or {}
        if bool(home_comp_det.get("isQualified")) or bool(home_comp_top.get("isQualified")):
            qualified_team_id = home_team_id
        elif bool(away_comp_det.get("isQualified")) or bool(away_comp_top.get("isQualified")):
            qualified_team_id = away_team_id
        elif (
            penalties_home is not None
            and penalties_away is not None
            and penalties_home != penalties_away
        ):
            qualified_team_id = home_team_id if penalties_home > penalties_away else away_team_id
        elif (
            home_goals is not None
            and away_goals is not None
            and home_goals != away_goals
        ):
            qualified_team_id = home_team_id if home_goals > away_goals else away_team_id

    return went_to_extra_time, penalties_home, penalties_away, qualified_team_id


def _guard_goal_events(
    match_id: str,
    home_id: str,
    home_goals: Optional[int],
    away_goals: Optional[int],
    goals: list[GoalEvent],
    warnings: list[str],
) -> list[GoalEvent]:
    if not goals:
        return []
    home_ev = sum(1 for g in goals if g.team_id == home_id)
    away_ev = len(goals) - home_ev
    if home_goals is not None and away_goals is not None and (home_ev != home_goals or away_ev != away_goals):
        warnings.append(
            f"{match_id}: goal events ({home_ev}-{away_ev}) != score ({home_goals}-{away_goals}); "
            "dropping goal events to keep round valid."
        )
        return []
    return sorted(goals, key=lambda g: (g.minute, g.extra_minute or 0))


# ---------------------------------------------------------------------------
# Primary adapter: Sofascore
# ---------------------------------------------------------------------------


class SofascoreQSLCollector(LeagueDataSource):
    """Collects QSL and QFA cup 2026-2027 data from Sofascore public JSON endpoints."""

    BASE_URL = "https://www.sofascore.com/api/v1"
    QSL_TOURNAMENT_ID = "825"

    def __init__(
        self,
        *,
        http_client: Optional[Any] = None,
        overrides: Optional[dict[str, PlayerCategory]] = None,
        overrides_path: Optional[Path] = DEFAULT_QFA_OVERRIDES_PATH,
        min_delay: float = 1.0,
        max_delay: float = 2.0,
        headed: bool = False,
        tournament_id: str = QSL_TOURNAMENT_ID,
    ) -> None:
        self._owns_client = http_client is None
        self.tournament_id = str(tournament_id)
        self.http = http_client or PoliteHttpClient(
            min_delay=min_delay,
            max_delay=max_delay,
            headless=not headed,
            browser_origin="https://www.sofascore.com",
            extra_headers={
                "Origin": "https://www.sofascore.com",
                "Referer": "https://www.sofascore.com/",
            },
        )
        self.overrides = overrides if overrides is not None else load_qfa_overrides(overrides_path)
        self._player_meta_cache: dict[str, tuple[Optional[str], Optional[int]]] = {}

    @property
    def source_name(self) -> str:
        return "sofascore"

    def close(self) -> None:
        if self._owns_client and hasattr(self.http, "close"):
            self.http.close()

    def discover_season(
        self,
        season_label: str = "2026-2027",
        competition_id: str = "qsl",
    ) -> SeasonContext:
        comp_entry = get_competition(competition_id)
        if competition_id == "qsl":
            tid = self.tournament_id
        else:
            if not comp_entry.sofascore_tournament_id:
                raise TournamentNotFoundError(
                    f"No Sofascore tournament ID configured for competition '{competition_id}'."
                )
            tid = comp_entry.sofascore_tournament_id

        seasons_payload = self.http.get_json(f"{self.BASE_URL}/unique-tournament/{tid}/seasons")
        seasons = seasons_payload.get("seasons") or []
        chosen_season = _select_season_entry(
            seasons,
            season_label,
            allow_single_year=comp_entry.is_cup,
            text_fn=lambda s: f"{s.get('year', '')} {s.get('name', '')}",
        )

        if chosen_season is None:
            raise TournamentNotFoundError(
                f"Season '{season_label}' not found for Sofascore unique-tournament {tid}."
            )

        sid = str(chosen_season["id"])
        rounds_payload = self.http.get_json(
            f"{self.BASE_URL}/unique-tournament/{tid}/season/{sid}/rounds"
        )
        raw_rounds = rounds_payload.get("rounds") or []
        available_rounds = sorted(
            {
                int(r["round"])
                for r in raw_rounds
                if isinstance(r, dict) and r.get("round") is not None and str(r["round"]).isdigit()
            }
        )
        current_round_obj = rounds_payload.get("currentRound") or {}
        current_round = _parse_int(current_round_obj.get("round"))

        return SeasonContext(
            tournament_id=tid,
            season_id=sid,
            season_label=season_label,
            league_name=comp_entry.name.en,
            available_rounds=available_rounds,
            current_round=current_round,
            competition_id=comp_entry.id,
            competition_format=comp_entry.format,
        )

    def fetch_round(
        self,
        season: SeasonContext,
        round_number: int,
        existing_finished: Optional[dict[str, MatchInput]] = None,
        force: bool = False,
    ) -> RoundSyncResult:
        payload = self.http.get_json(
            f"{self.BASE_URL}/unique-tournament/{season.tournament_id}"
            f"/season/{season.season_id}/events/round/{round_number}"
        )
        events = payload.get("events") or []

        matches: list[MatchInput] = []
        warnings: list[str] = []
        fetched = 0
        cached = 0
        is_cup = season.competition_id != "qsl"

        for ev in events:
            home_raw = ev.get("homeTeam") or {}
            away_raw = ev.get("awayTeam") or {}
            home_team = resolve_club(
                str(home_raw.get("name") or ""),
                primary_color=(home_raw.get("teamColors") or {}).get("primary"),
                secondary_color=(home_raw.get("teamColors") or {}).get("secondary"),
            )
            away_team = resolve_club(
                str(away_raw.get("name") or ""),
                primary_color=(away_raw.get("teamColors") or {}).get("primary"),
                secondary_color=(away_raw.get("teamColors") or {}).get("secondary"),
            )

            stage_code: Optional[str] = None
            stage_name: Optional[LocalizedText] = None
            group_name: Optional[str] = None
            if is_cup:
                round_info = ev.get("roundInfo") or {}
                raw_stage = str(round_info.get("name") or round_info.get("cupRoundType") or "").strip()
                raw_group = (ev.get("tournament") or {}).get("groupName")
                group_name = str(raw_group).strip() if raw_group else None
                stage_code, stage_name, _ = normalize_stage(
                    raw_stage or None,
                    round_number=round_number,
                    group_name=group_name,
                )

            match_id = make_match_id(
                round_number,
                home_team.id,
                away_team.id,
                season.season_label,
                competition_id=season.competition_id,
                stage_code=stage_code,
            )

            if not force and existing_finished and match_id in existing_finished:
                matches.append(existing_finished[match_id])
                cached += 1
                continue

            status_type = str((ev.get("status") or {}).get("type") or "").lower()
            status_desc = str((ev.get("status") or {}).get("description") or "").lower()
            if status_type == "finished":
                status = MatchStatus.FINISHED
            elif status_type in {"postponed", "canceled", "cancelled"} or "postpon" in status_desc:
                status = MatchStatus.POSTPONED
            else:
                if status_type == "inprogress":
                    warnings.append(f"{match_id}: match is still in progress; stored as scheduled.")
                status = MatchStatus.SCHEDULED

            start_ts = ev.get("startTimestamp")
            kickoff_utc = (
                datetime.fromtimestamp(int(start_ts), tz=timezone.utc)
                if start_ts is not None
                else datetime.now(timezone.utc)
            )

            venue_name = ((ev.get("venue") or {}).get("stadium") or {}).get("name") or (
                ev.get("venue") or {}
            ).get("name")

            if status != MatchStatus.FINISHED:
                matches.append(
                    MatchInput(
                        match_id=match_id,
                        competition_id=season.competition_id,
                        competition_format=season.competition_format,
                        round_number=round_number,
                        stage_code=stage_code,
                        stage_name=stage_name,
                        group_name=group_name,
                        kickoff_utc=kickoff_utc,
                        status=status,
                        stadium=resolve_stadium(venue_name),
                        home_team=home_team,
                        away_team=away_team,
                    )
                )
                fetched += 1
                continue

            event_id = str(ev["id"])
            home_score_obj = ev.get("homeScore") or {}
            away_score_obj = ev.get("awayScore") or {}
            home_goals = _parse_int(home_score_obj.get("display"))
            if home_goals is None:
                home_goals = _parse_int(home_score_obj.get("current"))
            away_goals = _parse_int(away_score_obj.get("display"))
            if away_goals is None:
                away_goals = _parse_int(away_score_obj.get("current"))

            if home_goals is None or away_goals is None:
                warnings.append(f"{match_id}: finished match missing final score; skipping.")
                continue

            went_to_extra_time = (
                home_score_obj.get("extra1") is not None
                or home_score_obj.get("extra2") is not None
                or "extra" in status_desc
                or "aet" in status_desc
            )
            penalties_home = _parse_nonneg_int(home_score_obj.get("penalties"))
            penalties_away = _parse_nonneg_int(away_score_obj.get("penalties"))
            if (penalties_home is None) != (penalties_away is None):
                penalties_home = None
                penalties_away = None

            qualified_team_id: Optional[str] = None
            if season.competition_format != "league" and not group_name:
                winner_code = _parse_int(ev.get("winnerCode"))
                if winner_code == 1:
                    qualified_team_id = home_team.id
                elif winner_code == 2:
                    qualified_team_id = away_team.id
                elif (
                    penalties_home is not None
                    and penalties_away is not None
                    and penalties_home != penalties_away
                ):
                    qualified_team_id = home_team.id if penalties_home > penalties_away else away_team.id
                elif home_goals != away_goals:
                    qualified_team_id = home_team.id if home_goals > away_goals else away_team.id

            if not venue_name:
                try:
                    detail = self.http.get_json(f"{self.BASE_URL}/event/{event_id}")
                    ev_detail = detail.get("event") or detail
                    venue_obj = ev_detail.get("venue") or {}
                    venue_name = (venue_obj.get("stadium") or {}).get("name") or venue_obj.get("name")
                except IngestionError as exc:
                    warnings.append(f"{match_id}: could not fetch event detail ({exc}).")

            # Statistics (xG, shots, shots on target, possession)
            stats_map = self._fetch_statistics(event_id, match_id, warnings)
            shots_h, shots_a, sot_h, sot_a = _sanitize_shots(
                match_id,
                stats_map["shots_home"],
                stats_map["shots_away"],
                stats_map["shots_on_target_home"],
                stats_map["shots_on_target_away"],
                warnings,
            )
            poss_h, poss_a = _sanitize_possession(
                match_id,
                stats_map["possession_home"],
                stats_map["possession_away"],
                warnings,
            )

            # Goals
            goals = self._fetch_goals(
                event_id,
                match_id,
                home_team.id,
                away_team.id,
                home_goals,
                away_goals,
                warnings,
                went_to_extra_time=went_to_extra_time,
            )

            # Lineups & QFA classification
            players = self._fetch_lineups(
                event_id,
                match_id,
                home_team.id,
                away_team.id,
                warnings,
            )

            matches.append(
                MatchInput(
                    match_id=match_id,
                    competition_id=season.competition_id,
                    competition_format=season.competition_format,
                    round_number=round_number,
                    stage_code=stage_code,
                    stage_name=stage_name,
                    group_name=group_name,
                    kickoff_utc=kickoff_utc,
                    status=MatchStatus.FINISHED,
                    stadium=resolve_stadium(venue_name),
                    home_team=home_team,
                    away_team=away_team,
                    home_goals=home_goals,
                    away_goals=away_goals,
                    went_to_extra_time=went_to_extra_time,
                    penalties_home=penalties_home,
                    penalties_away=penalties_away,
                    qualified_team_id=qualified_team_id,
                    xg_home=stats_map["xg_home"],
                    xg_away=stats_map["xg_away"],
                    shots_home=shots_h,
                    shots_away=shots_a,
                    shots_on_target_home=sot_h,
                    shots_on_target_away=sot_a,
                    possession_home=poss_h,
                    possession_away=poss_a,
                    goals=goals,
                    players=players,
                )
            )
            fetched += 1

        return RoundSyncResult(
            round_number=round_number,
            matches=matches,
            fetched_matches=fetched,
            cached_matches=cached,
            warnings=warnings,
        )

    def _fetch_statistics(
        self,
        event_id: str,
        match_id: str,
        warnings: list[str],
    ) -> dict[str, Any]:
        result: dict[str, Any] = {
            "xg_home": None,
            "xg_away": None,
            "shots_home": None,
            "shots_away": None,
            "shots_on_target_home": None,
            "shots_on_target_away": None,
            "possession_home": None,
            "possession_away": None,
        }
        try:
            payload = self.http.get_json(f"{self.BASE_URL}/event/{event_id}/statistics")
        except IngestionError as exc:
            warnings.append(f"{match_id}: statistics unavailable ({exc}).")
            return result

        periods = payload.get("statistics") or []
        all_period = next((p for p in periods if str(p.get("period") or "").upper() == "ALL"), None)
        if all_period is None:
            return result

        for group in all_period.get("groups") or []:
            for item in group.get("statisticsItems") or []:
                key = str(item.get("key") or "").strip()
                home_val = item.get("homeValue", item.get("home"))
                away_val = item.get("awayValue", item.get("away"))

                if key == "expectedGoals":
                    result["xg_home"] = _parse_float(home_val)
                    result["xg_away"] = _parse_float(away_val)
                elif key == "totalShotsOnGoal":
                    result["shots_home"] = _parse_int(home_val)
                    result["shots_away"] = _parse_int(away_val)
                elif key == "shotsOnGoal":
                    result["shots_on_target_home"] = _parse_int(home_val)
                    result["shots_on_target_away"] = _parse_int(away_val)
                elif key == "ballPossession":
                    result["possession_home"] = _parse_float(home_val)
                    result["possession_away"] = _parse_float(away_val)

        return result

    def _fetch_goals(
        self,
        event_id: str,
        match_id: str,
        home_id: str,
        away_id: str,
        home_goals: int,
        away_goals: int,
        warnings: list[str],
        *,
        went_to_extra_time: bool = False,
    ) -> list[GoalEvent]:
        try:
            payload = self.http.get_json(f"{self.BASE_URL}/event/{event_id}/incidents")
        except IngestionError as exc:
            warnings.append(f"{match_id}: incidents unavailable ({exc}).")
            return []

        incidents = payload.get("incidents") or []
        goals: list[GoalEvent] = []
        for inc in incidents:
            if str(inc.get("incidentType") or "").lower() != "goal":
                continue
            inc_class = str(inc.get("incidentClass") or "").lower()
            period = str(inc.get("period") or "").lower()
            if inc_class == "penaltyshootout" or period == "penalties":
                continue

            raw_time = _parse_int(inc.get("time"))
            if raw_time is None or raw_time < 1 or raw_time > 120:
                continue
            raw_added = _parse_int(inc.get("addedTime"))
            extra_minute: Optional[int] = raw_added if (raw_added is not None and raw_added >= 1) else None
            minute = raw_time
            is_et_goal = went_to_extra_time or period in {"extra1", "extra2", "extratime"}
            if not is_et_goal and minute > 90 and extra_minute is None and minute <= 120:
                extra_minute = min(minute - 90, 30)
                minute = 90
            minute = min(max(minute, 1), 120)
            if extra_minute is not None:
                extra_minute = min(max(extra_minute, 1), 30)

            half: Optional[int]
            if is_et_goal and minute > 90:
                half = 3 if minute <= 105 else 4
            elif minute <= 45:
                half = 1
            else:
                half = 2

            is_home = bool(inc.get("isHome"))
            team_id = home_id if is_home else away_id
            scorer = inc.get("player") or {}
            assist = inc.get("assist1") or {}

            goals.append(
                GoalEvent(
                    minute=minute,
                    extra_minute=extra_minute,
                    half=half,  # type: ignore[arg-type]
                    team_id=team_id,
                    scorer_id=str(scorer["id"]) if scorer.get("id") is not None else None,
                    scorer_name=scorer.get("name") or None,
                    assist_id=str(assist["id"]) if assist.get("id") is not None else None,
                    assist_name=assist.get("name") or None,
                    is_own_goal=(inc_class == "owngoal"),
                    is_penalty=(inc_class == "penalty"),
                )
            )

        return _guard_goal_events(match_id, home_id, home_goals, away_goals, goals, warnings)

    def _get_player_meta(self, player_id: str) -> tuple[Optional[str], Optional[int]]:
        if player_id in self._player_meta_cache:
            return self._player_meta_cache[player_id]
        try:
            payload = self.http.get_json(f"{self.BASE_URL}/player/{player_id}")
            player = payload.get("player") or {}
            country = player.get("country") or {}
            nat = country.get("alpha3") or country.get("alpha2") or country.get("name")
            dob_ts = _parse_int(player.get("dateOfBirthTimestamp"))
            meta = (str(nat) if nat else None, dob_ts)
        except IngestionError:
            meta = (None, None)
        self._player_meta_cache[player_id] = meta
        return meta

    def _fetch_lineups(
        self,
        event_id: str,
        match_id: str,
        home_id: str,
        away_id: str,
        warnings: list[str],
    ) -> list[PlayerAppearance]:
        try:
            payload = self.http.get_json(f"{self.BASE_URL}/event/{event_id}/lineups")
        except IngestionError as exc:
            warnings.append(f"{match_id}: lineups unavailable ({exc}).")
            return []

        players: list[PlayerAppearance] = []
        seen: set[tuple[str, str]] = set()

        for side, team_id in (("home", home_id), ("away", away_id)):
            team_block = payload.get(side) or {}
            for entry in team_block.get("players") or []:
                player_obj = entry.get("player") or {}
                raw_pid = player_obj.get("id")
                name = str(player_obj.get("name") or "").strip()
                if raw_pid is None or not name:
                    continue
                player_id = str(raw_pid)
                dedup_key = (team_id, player_id)
                if dedup_key in seen:
                    continue

                stats = entry.get("statistics") or {}
                minutes = _parse_int(stats.get("minutesPlayed")) or 0
                started = not bool(entry.get("substitute", False))
                if minutes <= 0 and not started:
                    continue
                minutes = min(max(minutes, 0), 130)

                goals = max(_parse_int(stats.get("goals")) or 0, 0)
                assists = max(_parse_int(stats.get("goalAssist")) or 0, 0)

                country = player_obj.get("country") or {}
                nationality = country.get("alpha3") or country.get("alpha2") or country.get("name")
                dob_ts = _parse_int(player_obj.get("dateOfBirthTimestamp"))

                if (not nationality) or (
                    str(nationality).upper() not in {"QAT", "QA", "QATAR"} and dob_ts is None
                ):
                    meta_nat, meta_dob = self._get_player_meta(player_id)
                    nationality = nationality or meta_nat
                    dob_ts = dob_ts if dob_ts is not None else meta_dob

                category = classify_qfa_category(
                    player_id=player_id,
                    player_name=name,
                    nationality=str(nationality) if nationality else None,
                    dob_timestamp=dob_ts,
                    overrides=self.overrides,
                )
                birth_year = _extract_birth_year(dob_timestamp=dob_ts)
                nat_clean = str(nationality).strip().upper() if nationality else None

                seen.add(dedup_key)
                players.append(
                    PlayerAppearance(
                        player_id=player_id,
                        athlete_id=player_id,
                        name=name,
                        team_id=team_id,
                        category=category,
                        birth_year=birth_year,
                        nationality=nat_clean or None,
                        minutes_played=minutes,
                        started=started,
                        goals=goals,
                        assists=assists,
                    )
                )

        return players


def _map_position_group(raw_pos: Any) -> Optional[PositionGroup]:
    id_map: dict[int, PositionGroup] = {1: "GK", 2: "DEF", 3: "MID", 4: "FWD"}
    if isinstance(raw_pos, dict):
        pos_id = _parse_int(raw_pos.get("id"))
        if pos_id in id_map:
            return id_map[pos_id]
        name = raw_pos.get("name")
        if isinstance(name, str):
            return _map_position_group(name)
        return None
    if isinstance(raw_pos, int) and not isinstance(raw_pos, bool):
        return id_map.get(raw_pos)
    if isinstance(raw_pos, str):
        low = raw_pos.strip().lower()
        if not low:
            return None
        if "goal" in low or low in {"gk", "goalkeeper"}:
            return "GK"
        if "def" in low or "back" in low:
            return "DEF"
        if "mid" in low:
            return "MID"
        if any(tok in low for tok in ("att", "forw", "fwd", "strik", "wing")):
            return "FWD"
    return None


def _resolve_position_group(
    lu_member: dict[str, Any],
    top_member: dict[str, Any],
    squad_ath: Optional[dict[str, Any]],
    *,
    started: bool,
    position_line: Optional[int],
    max_starter_line: Optional[int],
) -> Optional[PositionGroup]:
    for candidate in (
        lu_member.get("position"),
        top_member.get("position"),
        (squad_ath or {}).get("position"),
        (squad_ath or {}).get("formationPosition"),
    ):
        mapped = _map_position_group(candidate)
        if mapped is not None:
            return mapped

    # 365Scores assigns yardFormation.line=5 to all substitutes regardless of role,
    # so only derive position_group from yardFormation for starters.
    if started and position_line is not None:
        if position_line == 1:
            return "GK"
        if position_line == 2:
            return "DEF"
        if max_starter_line is not None and max_starter_line >= 4 and position_line == max_starter_line:
            return "FWD"
        if position_line >= 3:
            return "MID"
    return None


# ---------------------------------------------------------------------------
# Secondary adapter: 365Scores (live verified HTTP 200; xG only if present)
# ---------------------------------------------------------------------------


class Scores365QSLCollector(LeagueDataSource):
    """Collects Doha Bank Stars League 2026-2027 data from 365Scores public JSON API.

    Note: 365Scores currently omits xG for the Qatar Stars League. Missing xG
    values are strictly preserved as ``None`` (never synthesized as ``0.0``).
    """

    BASE_URL = "https://webws.365scores.com/web"

    def __init__(
        self,
        *,
        http_client: Optional[Any] = None,
        overrides: Optional[dict[str, PlayerCategory]] = None,
        overrides_path: Optional[Path] = DEFAULT_QFA_OVERRIDES_PATH,
        min_delay: float = 1.0,
        max_delay: float = 2.0,
    ) -> None:
        self._owns_client = http_client is None
        self.http = http_client or PoliteHttpClient(
            min_delay=min_delay,
            max_delay=max_delay,
            enable_playwright_fallback=False,
        )
        self.overrides = overrides if overrides is not None else load_qfa_overrides(overrides_path)
        self._games_by_round: dict[int, list[dict[str, Any]]] = {}
        self._squad_cache: dict[int, dict[str, dict[str, Any]]] = {}
        self._arabic_athlete_names: dict[int, str] = {}
        self._country_codes: dict[int, str] = {}

    @property
    def source_name(self) -> str:
        return "365scores"

    def close(self) -> None:
        if self._owns_client and hasattr(self.http, "close"):
            self.http.close()

    def discover_season(
        self,
        season_label: str = "2026-2027",
        competition_id: str = "qsl",
    ) -> SeasonContext:
        comp_entry = get_competition(competition_id)
        search_payload = self.http.get_json(
            f"{self.BASE_URL}/search/",
            params={"query": comp_entry.scores365_query, "langId": 1, "sports": 1},
        )
        countries = {
            int(c["id"]): (str(c.get("code") or c.get("name") or "").strip().upper())
            for c in (search_payload.get("countries") or [])
            if c.get("id") is not None
        }
        for cid_num, code in countries.items():
            if code:
                self._country_codes[cid_num] = code

        comp: Optional[dict[str, Any]] = None
        for c in search_payload.get("competitions") or []:
            cid_country = c.get("countryId")
            is_qatar = countries.get(int(cid_country)) in {"QA", "QAT", "QATAR"} if cid_country is not None else False
            name = str(c.get("name") or "").lower()
            if not is_qatar:
                continue
            matches_kw = any(kw in name for kw in comp_entry.scores365_match_keywords)
            excluded_kw = any(ex in name for ex in comp_entry.scores365_exclude_keywords)
            if matches_kw and not excluded_kw:
                comp = c
                break
            if _parse_int(c.get("id")) == comp_entry.scores365_id:
                comp = c
                break

        if comp is None and comp_entry.scores365_id and competition_id != "qsl":
            comp = {"id": comp_entry.scores365_id, "name": comp_entry.name.en}

        if comp is None:
            raise TournamentNotFoundError(
                f"Could not auto-discover {comp_entry.name.en} on 365Scores."
            )

        comp_id = str(comp["id"])
        comp_payload = self.http.get_json(
            f"{self.BASE_URL}/competitions/",
            params={"competitions": comp_id, "langId": 1, "withSeasons": "true"},
        )
        full_comp = (comp_payload.get("competitions") or [comp])[0]
        seasons = full_comp.get("seasons") or []

        chosen_season = _select_season_entry(
            seasons,
            season_label,
            allow_single_year=comp_entry.is_cup,
            text_fn=lambda s: str(s.get("name") or ""),
        )
        if chosen_season is None:
            raise TournamentNotFoundError(
                f"Season '{season_label}' not found for 365Scores competition {comp_id}."
            )

        season_num = int(chosen_season["num"])
        self._load_all_season_games(
            comp_id,
            season_num,
            competition_format=comp_entry.format,
        )

        available_rounds = sorted(self._games_by_round.keys())
        finished_rounds = [
            rnd
            for rnd, gs in self._games_by_round.items()
            if any(int(g.get("statusGroup") or 0) == 4 for g in gs)
        ]
        current_round = max(finished_rounds) if finished_rounds else (available_rounds[0] if available_rounds else None)

        return SeasonContext(
            tournament_id=comp_id,
            season_id=str(season_num),
            season_label=season_label,
            league_name=comp_entry.name.en,
            available_rounds=available_rounds,
            current_round=current_round,
            competition_id=comp_entry.id,
            competition_format=comp_entry.format,
        )

    def _index_games(
        self,
        games: list[dict[str, Any]],
        season_num: int,
        seen_ids: set[int],
        *,
        competition_format: str = "league",
    ) -> int:
        added = 0
        for g in games:
            gid = g.get("id")
            if gid is None or int(gid) in seen_ids:
                continue
            if int(g.get("seasonNum") or -1) != season_num:
                continue
            rnum = _parse_int(g.get("roundNum"))
            if rnum is None or rnum < 1:
                if competition_format == "league":
                    continue
                stg_num = _parse_int(g.get("stageNum"))
                rnum = stg_num if (stg_num is not None and stg_num >= 1) else 1
            seen_ids.add(int(gid))
            self._games_by_round.setdefault(rnum, []).append(g)
            added += 1
        return added

    def _load_all_season_games(
        self,
        comp_id: str,
        season_num: int,
        *,
        competition_format: str = "league",
    ) -> None:
        self._games_by_round.clear()
        seen_ids: set[int] = set()

        # Walk results backward via previousPage until no more games from the target season appear.
        url = f"{self.BASE_URL}/games/results/?competitions={comp_id}&langId=1&timezoneName=UTC"
        for _ in range(10):
            payload = self.http.get_json(url)
            games = payload.get("games") or []
            added = self._index_games(
                games,
                season_num,
                seen_ids,
                competition_format=competition_format,
            )
            if added == 0 or not games:
                break
            prev_path = (payload.get("paging") or {}).get("previousPage")
            if not prev_path:
                break
            if prev_path.startswith("http"):
                url = prev_path
            else:
                url = f"https://webws.365scores.com{prev_path}"

        # Also load upcoming fixtures for completeness (following nextPage pagination).
        try:
            fx_url: str = f"{self.BASE_URL}/games/fixtures/"
            fx_params: Optional[dict[str, Any]] = {
                "competitions": comp_id,
                "langId": 1,
                "timezoneName": "UTC",
            }
            for _ in range(10):
                fx_payload = self.http.get_json(fx_url, params=fx_params)
                fx_games = fx_payload.get("games") or []
                fx_added = self._index_games(
                    fx_games,
                    season_num,
                    seen_ids,
                    competition_format=competition_format,
                )
                if fx_added == 0 or not fx_games:
                    break
                next_path = (fx_payload.get("paging") or {}).get("nextPage")
                if not next_path:
                    break
                if next_path.startswith("http"):
                    fx_url = next_path
                else:
                    fx_url = f"https://webws.365scores.com{next_path}"
                fx_params = None
        except IngestionError as exc:
            logger.warning("Could not fetch 365Scores upcoming fixtures: %s", exc)

    def _ensure_squads(self, competitor_ids: list[int]) -> None:
        missing = sorted({cid for cid in competitor_ids if cid not in self._squad_cache})
        if not missing:
            return
        try:
            payload = self.http.get_json(
                f"{self.BASE_URL}/squads/",
                params={"competitors": ",".join(str(c) for c in missing), "langId": 1},
            )
        except IngestionError as exc:
            logger.warning("Could not fetch 365Scores squads for %s: %s", missing, exc)
            for cid in missing:
                self._squad_cache[cid] = {}
            return

        for c in payload.get("countries") or []:
            if c.get("id") is not None:
                cid_num = int(c["id"])
                code = str(c.get("code") or "").strip().upper()
                if code:
                    self._country_codes[cid_num] = code
                elif cid_num not in self._country_codes or not self._country_codes[cid_num]:
                    name = str(c.get("name") or "").strip().upper()
                    if name:
                        self._country_codes[cid_num] = name

        for cid in missing:
            self._squad_cache[cid] = {}

        for squad in payload.get("squads") or []:
            cid = _parse_int(squad.get("competitorId"))
            athletes = squad.get("athletes") or []
            if cid is None and athletes:
                cid = _parse_int(athletes[0].get("clubId"))
            if cid is None:
                continue
            bucket = self._squad_cache.setdefault(cid, {})
            for ath in athletes:
                if ath.get("id") is not None:
                    bucket[f"ath:{ath['id']}"] = ath
                if ath.get("name"):
                    bucket[f"name:{normalize_alias_key(str(ath['name']))}"] = ath

        # Non-blocking Arabic athlete name lookup (langId=27 on 365Scores).
        try:
            ar_payload = self.http.get_json(
                f"{self.BASE_URL}/squads/",
                params={"competitors": ",".join(str(c) for c in missing), "langId": 27},
            )
            for squad in ar_payload.get("squads") or []:
                for ath in squad.get("athletes") or []:
                    aid = _parse_int(ath.get("id"))
                    ar_name = _clean_arabic_name(ath.get("name"))
                    if aid is not None and ar_name is not None:
                        self._arabic_athlete_names[aid] = ar_name
        except IngestionError as exc:
            logger.debug("Could not fetch Arabic squad names for %s: %s", missing, exc)

    def _resolve_arabic_member_name(
        self,
        member: Optional[dict[str, Any]],
        competitor_id: Optional[int] = None,
    ) -> Optional[str]:
        if not member:
            return None
        direct_ar = _clean_arabic_name(member.get("name_ar"))
        if direct_ar is not None:
            return direct_ar
        aid = _parse_int(member.get("athleteId"))
        if aid is not None and aid in self._arabic_athlete_names:
            return self._arabic_athlete_names[aid]
        if competitor_id is not None and member.get("name"):
            squad_ath = self._lookup_squad_athlete(
                competitor_id,
                athlete_id=aid,
                player_name=str(member["name"]),
            )
            if squad_ath is not None:
                sq_aid = _parse_int(squad_ath.get("id"))
                if sq_aid is not None and sq_aid in self._arabic_athlete_names:
                    return self._arabic_athlete_names[sq_aid]
        return None

    def _lookup_squad_athlete(
        self,
        competitor_id: int,
        *,
        athlete_id: Optional[int],
        player_name: str,
    ) -> Optional[dict[str, Any]]:
        bucket = self._squad_cache.get(competitor_id) or {}
        if athlete_id is not None and f"ath:{athlete_id}" in bucket:
            return bucket[f"ath:{athlete_id}"]
        norm = normalize_alias_key(player_name)
        if norm and f"name:{norm}" in bucket:
            return bucket[f"name:{norm}"]
        return None

    def fetch_round(
        self,
        season: SeasonContext,
        round_number: int,
        existing_finished: Optional[dict[str, MatchInput]] = None,
        force: bool = False,
    ) -> RoundSyncResult:
        if round_number not in self._games_by_round:
            self._load_all_season_games(
                season.tournament_id,
                int(season.season_id),
                competition_format=season.competition_format,
            )

        round_games = self._games_by_round.get(round_number) or []
        matches: list[MatchInput] = []
        warnings: list[str] = []
        fetched = 0
        cached = 0
        is_cup = season.competition_id != "qsl"

        for g in round_games:
            home_comp = g.get("homeCompetitor") or {}
            away_comp = g.get("awayCompetitor") or {}
            home_team = resolve_club(
                str(home_comp.get("name") or ""),
                primary_color=home_comp.get("color"),
            )
            away_team = resolve_club(
                str(away_comp.get("name") or ""),
                primary_color=away_comp.get("color"),
            )

            stage_code: Optional[str] = None
            stage_name: Optional[LocalizedText] = None
            group_name: Optional[str] = None
            if is_cup:
                raw_group = g.get("groupName")
                group_name = str(raw_group).strip() if raw_group else None
                raw_stage_name = str(g.get("stageName") or "").strip()
                if not raw_stage_name:
                    rn = str(g.get("roundName") or "").strip()
                    if rn.lower() != "round":
                        raw_stage_name = rn
                stage_code, stage_name, _ = normalize_stage(
                    raw_stage_name or None,
                    round_number=round_number,
                    group_name=group_name,
                )

            match_id = make_match_id(
                round_number,
                home_team.id,
                away_team.id,
                season.season_label,
                competition_id=season.competition_id,
                stage_code=stage_code,
            )

            if not force and existing_finished and match_id in existing_finished:
                matches.append(existing_finished[match_id])
                cached += 1
                continue

            status_group = int(g.get("statusGroup") or 0)
            status_text = str(g.get("statusText") or "").lower()
            if status_group == 4 and "postpon" not in status_text and "cancel" not in status_text:
                status = MatchStatus.FINISHED
            elif status_group == 5 or "postpon" in status_text or "cancel" in status_text or "suspend" in status_text:
                status = MatchStatus.POSTPONED
            else:
                if status_group == 3:
                    warnings.append(f"{match_id}: match is currently live; stored as scheduled.")
                status = MatchStatus.SCHEDULED

            start_str = str(g.get("startTime") or "")
            kickoff_utc = (
                datetime.fromisoformat(start_str.replace("Z", "+00:00"))
                if start_str
                else datetime.now(timezone.utc)
            )
            if kickoff_utc.tzinfo is None:
                kickoff_utc = kickoff_utc.replace(tzinfo=timezone.utc)

            if status != MatchStatus.FINISHED:
                sched_venue = (g.get("venue") or {}).get("name") if isinstance(g.get("venue"), dict) else None
                matches.append(
                    MatchInput(
                        match_id=match_id,
                        competition_id=season.competition_id,
                        competition_format=season.competition_format,
                        round_number=round_number,
                        stage_code=stage_code,
                        stage_name=stage_name,
                        group_name=group_name,
                        kickoff_utc=kickoff_utc,
                        status=status,
                        stadium=resolve_stadium(sched_venue),
                        home_team=home_team,
                        away_team=away_team,
                    )
                )
                fetched += 1
                continue

            game_id = int(g["id"])
            home_comp_id = int(home_comp["id"])
            away_comp_id = int(away_comp["id"])
            home_goals = _parse_int(home_comp.get("score"))
            away_goals = _parse_int(away_comp.get("score"))
            if home_goals is None or away_goals is None:
                warnings.append(f"{match_id}: finished match missing final score; skipping.")
                continue

            # Ensure squads are loaded for DOB/nationality enrichment.
            self._ensure_squads([home_comp_id, away_comp_id])

            detail_payload = self.http.get_json(
                f"{self.BASE_URL}/game/",
                params={"gameId": game_id, "langId": 1, "timezoneName": "UTC"},
            )
            detail_game = detail_payload.get("game") or {}
            venue_en = (detail_game.get("venue") or {}).get("name")
            stadium = resolve_stadium(venue_en)

            went_to_extra_time, penalties_home, penalties_away, qualified_team_id = (
                _extract_365_knockout_outcome(
                    g,
                    detail_game,
                    competition_format=season.competition_format,
                    group_name=group_name,
                    home_team_id=home_team.id,
                    away_team_id=away_team.id,
                    home_goals=home_goals,
                    away_goals=away_goals,
                )
            )

            # Parse statistics
            stats_map = self._fetch_stats(game_id, home_comp_id, away_comp_id, match_id, warnings)
            shots_h, shots_a, sot_h, sot_a = _sanitize_shots(
                match_id,
                stats_map["shots_home"],
                stats_map["shots_away"],
                stats_map["shots_on_target_home"],
                stats_map["shots_on_target_away"],
                warnings,
            )
            poss_h, poss_a = _sanitize_possession(
                match_id,
                stats_map["possession_home"],
                stats_map["possession_away"],
                warnings,
            )

            # Member lookup index (id -> member dict)
            members_by_id: dict[int, dict[str, Any]] = {}
            for m in detail_game.get("members") or []:
                if m.get("id") is not None:
                    members_by_id[int(m["id"])] = m

            # Parse goal events
            goals = self._parse_goals(
                detail_game.get("events") or [],
                members_by_id,
                home_comp_id,
                home_team.id,
                away_team.id,
                home_goals,
                away_goals,
                match_id,
                warnings,
                went_to_extra_time=went_to_extra_time,
            )

            # Parse earliest substitution minute per side (eventType.id == 1000)
            first_sub_home: Optional[int] = None
            first_sub_away: Optional[int] = None
            for ev in detail_game.get("events") or []:
                ev_type = ev.get("eventType") or {}
                if _parse_int(ev_type.get("id")) != 1000:
                    continue
                sub_min = _parse_int(ev.get("gameTime"))
                if sub_min is None or not (1 <= sub_min <= 130):
                    continue
                ev_cid = _parse_int(ev.get("competitorId"))
                if ev_cid == home_comp_id:
                    if first_sub_home is None or sub_min < first_sub_home:
                        first_sub_home = sub_min
                elif ev_cid == away_comp_id:
                    if first_sub_away is None or sub_min < first_sub_away:
                        first_sub_away = sub_min

            # Parse lineups & QFA classification
            home_lu = (detail_game.get("homeCompetitor") or {}).get("lineups") or {}
            away_lu = (detail_game.get("awayCompetitor") or {}).get("lineups") or {}
            raw_form_h = home_lu.get("formation")
            raw_form_a = away_lu.get("formation")
            formation_home = (
                raw_form_h.strip() if isinstance(raw_form_h, str) and raw_form_h.strip() else None
            )
            formation_away = (
                raw_form_a.strip() if isinstance(raw_form_a, str) and raw_form_a.strip() else None
            )

            players = self._parse_lineups(
                detail_game,
                members_by_id,
                home_comp_id,
                away_comp_id,
                home_team.id,
                away_team.id,
            )

            matches.append(
                MatchInput(
                    match_id=match_id,
                    competition_id=season.competition_id,
                    competition_format=season.competition_format,
                    round_number=round_number,
                    stage_code=stage_code,
                    stage_name=stage_name,
                    group_name=group_name,
                    kickoff_utc=kickoff_utc,
                    status=MatchStatus.FINISHED,
                    stadium=stadium,
                    home_team=home_team,
                    away_team=away_team,
                    home_goals=home_goals,
                    away_goals=away_goals,
                    went_to_extra_time=went_to_extra_time,
                    penalties_home=penalties_home,
                    penalties_away=penalties_away,
                    qualified_team_id=qualified_team_id,
                    xg_home=stats_map["xg_home"],
                    xg_away=stats_map["xg_away"],
                    shots_home=shots_h,
                    shots_away=shots_a,
                    shots_on_target_home=sot_h,
                    shots_on_target_away=sot_a,
                    possession_home=poss_h,
                    possession_away=poss_a,
                    big_chances_home=stats_map["big_chances_home"],
                    big_chances_away=stats_map["big_chances_away"],
                    big_chances_missed_home=stats_map["big_chances_missed_home"],
                    big_chances_missed_away=stats_map["big_chances_missed_away"],
                    shots_inside_box_home=stats_map["shots_inside_box_home"],
                    shots_inside_box_away=stats_map["shots_inside_box_away"],
                    shots_outside_box_home=stats_map["shots_outside_box_home"],
                    shots_outside_box_away=stats_map["shots_outside_box_away"],
                    passes_final_third_home=stats_map["passes_final_third_home"],
                    passes_final_third_away=stats_map["passes_final_third_away"],
                    key_passes_home=stats_map["key_passes_home"],
                    key_passes_away=stats_map["key_passes_away"],
                    total_passes_home=stats_map["total_passes_home"],
                    total_passes_away=stats_map["total_passes_away"],
                    passes_own_half_home=stats_map["passes_own_half_home"],
                    passes_own_half_away=stats_map["passes_own_half_away"],
                    passes_opp_half_home=stats_map["passes_opp_half_home"],
                    passes_opp_half_away=stats_map["passes_opp_half_away"],
                    final_third_recoveries_home=stats_map["final_third_recoveries_home"],
                    final_third_recoveries_away=stats_map["final_third_recoveries_away"],
                    long_passes_home=stats_map["long_passes_home"],
                    long_passes_away=stats_map["long_passes_away"],
                    crosses_completed_home=stats_map["crosses_completed_home"],
                    crosses_completed_away=stats_map["crosses_completed_away"],
                    tackles_home=stats_map["tackles_home"],
                    tackles_away=stats_map["tackles_away"],
                    interceptions_home=stats_map["interceptions_home"],
                    interceptions_away=stats_map["interceptions_away"],
                    fouls_home=stats_map["fouls_home"],
                    fouls_away=stats_map["fouls_away"],
                    corners_home=stats_map["corners_home"],
                    corners_away=stats_map["corners_away"],
                    yellow_cards_home=stats_map["yellow_cards_home"],
                    yellow_cards_away=stats_map["yellow_cards_away"],
                    red_cards_home=stats_map["red_cards_home"],
                    red_cards_away=stats_map["red_cards_away"],
                    errors_leading_to_goal_home=stats_map["errors_leading_to_goal_home"],
                    errors_leading_to_goal_away=stats_map["errors_leading_to_goal_away"],
                    first_sub_minute_home=first_sub_home,
                    first_sub_minute_away=first_sub_away,
                    formation_home=formation_home,
                    formation_away=formation_away,
                    goals=goals,
                    players=players,
                )
            )
            fetched += 1

        return RoundSyncResult(
            round_number=round_number,
            matches=matches,
            fetched_matches=fetched,
            cached_matches=cached,
            warnings=warnings,
        )

    def _fetch_stats(
        self,
        game_id: int,
        home_comp_id: int,
        away_comp_id: int,
        match_id: str,
        warnings: list[str],
    ) -> dict[str, Any]:
        result: dict[str, Any] = {
            "xg_home": None,
            "xg_away": None,
            "shots_home": None,
            "shots_away": None,
            "shots_on_target_home": None,
            "shots_on_target_away": None,
            "possession_home": None,
            "possession_away": None,
            "big_chances_home": None,
            "big_chances_away": None,
            "big_chances_missed_home": None,
            "big_chances_missed_away": None,
            "shots_inside_box_home": None,
            "shots_inside_box_away": None,
            "shots_outside_box_home": None,
            "shots_outside_box_away": None,
            "passes_final_third_home": None,
            "passes_final_third_away": None,
            "key_passes_home": None,
            "key_passes_away": None,
            "total_passes_home": None,
            "total_passes_away": None,
            "passes_own_half_home": None,
            "passes_own_half_away": None,
            "passes_opp_half_home": None,
            "passes_opp_half_away": None,
            "final_third_recoveries_home": None,
            "final_third_recoveries_away": None,
            "long_passes_home": None,
            "long_passes_away": None,
            "crosses_completed_home": None,
            "crosses_completed_away": None,
            "tackles_home": None,
            "tackles_away": None,
            "interceptions_home": None,
            "interceptions_away": None,
            "fouls_home": None,
            "fouls_away": None,
            "corners_home": None,
            "corners_away": None,
            "yellow_cards_home": None,
            "yellow_cards_away": None,
            "red_cards_home": None,
            "red_cards_away": None,
            "errors_leading_to_goal_home": None,
            "errors_leading_to_goal_away": None,
        }
        try:
            payload = self.http.get_json(
                f"{self.BASE_URL}/game/stats/",
                params={"games": game_id, "langId": 1},
            )
        except IngestionError as exc:
            warnings.append(f"{match_id}: stats unavailable ({exc}).")
            return result

        for stat in payload.get("statistics") or []:
            sid = _parse_int(stat.get("id"))
            cid = _parse_int(stat.get("competitorId"))
            if cid not in (home_comp_id, away_comp_id):
                continue
            side = "home" if cid == home_comp_id else "away"
            val = stat.get("value")
            name = str(stat.get("name") or "").strip().lower()

            if sid == 76 or name == "expected goals":
                result[f"xg_{side}"] = _parse_float(val)
            elif sid == 3:
                result[f"shots_{side}"] = _parse_int(val)
            elif sid == 4:
                result[f"shots_on_target_{side}"] = _parse_int(val)
            elif sid == 10:
                result[f"possession_{side}"] = _parse_float(val)
            elif sid == 24 or name in {"big chances created", "big chances"}:
                result[f"big_chances_{side}"] = _parse_nonneg_int(val)
            elif sid == 36 or name == "big chances missed":
                result[f"big_chances_missed_{side}"] = _parse_nonneg_int(val)
            elif sid == 146 or name == "shots inside the box":
                result[f"shots_inside_box_{side}"] = _parse_nonneg_int(val)
            elif sid == 147 or name == "shots outside the box":
                result[f"shots_outside_box_{side}"] = _parse_nonneg_int(val)
            elif sid == 80 or name == "passes into final third":
                result[f"passes_final_third_{side}"] = _parse_nonneg_int(val)
            elif sid == 46 or name == "key passes":
                result[f"key_passes_{side}"] = _parse_nonneg_int(val)
            elif sid == 21 or name == "total passes":
                result[f"total_passes_{side}"] = _parse_nonneg_int(val)
            elif sid == 148 or name == "passes own half":
                result[f"passes_own_half_{side}"] = _parse_nonneg_int(val)
            elif sid == 149 or name == "passes opposition half":
                result[f"passes_opp_half_{side}"] = _parse_nonneg_int(val)
            elif sid == 84 or name == "final third possession won":
                result[f"final_third_recoveries_{side}"] = _parse_nonneg_int(val)
            elif sid == 53 or name == "long passes completed":
                result[f"long_passes_{side}"] = _parse_nonneg_int(val)
            elif sid == 52 or name == "crosses completed":
                result[f"crosses_completed_{side}"] = _parse_nonneg_int(val)
            elif sid in (51, 39) or name in {"tackles won", "tackles"}:
                result[f"tackles_{side}"] = _parse_nonneg_int(val)
            elif sid == 41 or name == "interceptions":
                result[f"interceptions_{side}"] = _parse_nonneg_int(val)
            elif sid == 12 or name == "fouls":
                result[f"fouls_{side}"] = _parse_nonneg_int(val)
            elif sid == 8 or name == "corners":
                result[f"corners_{side}"] = _parse_nonneg_int(val)
            elif sid == 1 or name == "yellow cards":
                result[f"yellow_cards_{side}"] = _parse_nonneg_int(val)
            elif sid == 2 or name == "red cards":
                result[f"red_cards_{side}"] = _parse_nonneg_int(val)
            elif sid == 66 or name == "error led to goal":
                result[f"errors_leading_to_goal_{side}"] = _parse_nonneg_int(val)

        return result

    def _parse_goals(
        self,
        events: list[dict[str, Any]],
        members_by_id: dict[int, dict[str, Any]],
        home_comp_id: int,
        home_id: str,
        away_id: str,
        home_goals: int,
        away_goals: int,
        match_id: str,
        warnings: list[str],
        *,
        went_to_extra_time: bool = False,
    ) -> list[GoalEvent]:
        goals: list[GoalEvent] = []
        for ev in events:
            ev_type = ev.get("eventType") or {}
            if _parse_int(ev_type.get("id")) != 1:
                continue
            sub_type_id = _parse_int(ev_type.get("subTypeId"))
            sub_type_name = str(ev_type.get("subTypeName") or "").lower()
            stage_id = _parse_int(ev.get("stageId"))
            if "shootout" in sub_type_name or stage_id == 11:
                continue

            raw_time = _parse_int(ev.get("gameTime"))
            if raw_time is None or raw_time < 1 or raw_time > 120:
                continue
            raw_added = _parse_int(ev.get("addedTime"))
            extra_minute: Optional[int] = raw_added if (raw_added is not None and raw_added >= 1) else None
            minute = raw_time
            is_et_goal = went_to_extra_time or stage_id == 10
            if not is_et_goal and minute > 90 and extra_minute is None and minute <= 120:
                extra_minute = min(minute - 90, 30)
                minute = 90
            minute = min(max(minute, 1), 120)
            if extra_minute is not None:
                extra_minute = min(max(extra_minute, 1), 30)

            if stage_id == 7:
                half: Optional[int] = 1
            elif stage_id == 9:
                half = 2
            elif is_et_goal and minute > 90:
                half = 3 if minute <= 105 else 4
            else:
                half = 1 if minute <= 45 else 2

            comp_id = _parse_int(ev.get("competitorId"))
            team_id = home_id if comp_id == home_comp_id else away_id

            scorer_raw_id = _parse_int(ev.get("playerId"))
            scorer_obj = members_by_id.get(scorer_raw_id) if scorer_raw_id is not None else None
            scorer_comp_id = _parse_int(scorer_obj.get("competitorId")) if scorer_obj else comp_id

            extra_players = ev.get("extraPlayers") or []
            assist_raw_id = _parse_int(extra_players[0]) if extra_players else None
            assist_obj = members_by_id.get(assist_raw_id) if assist_raw_id is not None else None
            assist_comp_id = _parse_int(assist_obj.get("competitorId")) if assist_obj else comp_id

            is_penalty = sub_type_id == 3 or "penalty" in sub_type_name
            is_own_goal = sub_type_id == 2 or "own" in sub_type_name

            goals.append(
                GoalEvent(
                    minute=minute,
                    extra_minute=extra_minute,
                    half=half,  # type: ignore[arg-type]
                    team_id=team_id,
                    scorer_id=str(scorer_raw_id) if scorer_raw_id is not None else None,
                    scorer_name=scorer_obj.get("name") if scorer_obj else None,
                    scorer_name_ar=self._resolve_arabic_member_name(scorer_obj, scorer_comp_id),
                    assist_id=str(assist_raw_id) if assist_raw_id is not None else None,
                    assist_name=assist_obj.get("name") if assist_obj else None,
                    assist_name_ar=self._resolve_arabic_member_name(assist_obj, assist_comp_id),
                    is_own_goal=is_own_goal,
                    is_penalty=is_penalty,
                )
            )

        return _guard_goal_events(match_id, home_id, home_goals, away_goals, goals, warnings)

    def _parse_lineups(
        self,
        detail_game: dict[str, Any],
        members_by_id: dict[int, dict[str, Any]],
        home_comp_id: int,
        away_comp_id: int,
        home_id: str,
        away_id: str,
    ) -> list[PlayerAppearance]:
        players: list[PlayerAppearance] = []
        seen: set[tuple[str, str]] = set()

        for side_key, comp_id, team_id in (
            ("homeCompetitor", home_comp_id, home_id),
            ("awayCompetitor", away_comp_id, away_id),
        ):
            lineups = (detail_game.get(side_key) or {}).get("lineups") or {}
            lu_members = lineups.get("members") or []
            starter_lines = [
                _parse_nonneg_int((m.get("yardFormation") or {}).get("line"))
                for m in lu_members
                if int(m.get("status") or 0) == 1 and isinstance(m.get("yardFormation"), dict)
            ]
            max_starter_line = max((ln for ln in starter_lines if ln is not None), default=None)

            for lu_member in lu_members:
                raw_mid = _parse_int(lu_member.get("id"))
                if raw_mid is None:
                    continue
                top_member = members_by_id.get(raw_mid) or {}
                name = str(top_member.get("name") or lu_member.get("name") or "").strip()
                if not name:
                    continue

                player_id = str(raw_mid)
                dedup_key = (team_id, player_id)
                if dedup_key in seen:
                    continue

                raw_rating = _parse_float(lu_member.get("ranking"))
                rating: Optional[float] = (
                    round(raw_rating, 2)
                    if raw_rating is not None and 0.0 < raw_rating <= 10.0
                    else None
                )

                stat_minutes = 0
                stat_goals = 0
                stat_assists = 0
                stat_touches: Optional[int] = None
                stat_passes_final_third: Optional[int] = None
                stat_clearances: Optional[int] = None
                stat_ball_recoveries: Optional[int] = None
                stat_key_passes: Optional[int] = None
                stat_tackles: Optional[int] = None
                stat_shots: Optional[int] = None
                stat_passes_completed: Optional[int] = None
                stat_pass_accuracy: Optional[float] = None
                stat_dribbles_won: Optional[int] = None
                stat_interceptions: Optional[int] = None
                stat_duels_direct: Optional[int] = None
                stat_ground_duels: Optional[int] = None
                stat_aerial_duels: Optional[int] = None
                stat_saves: Optional[int] = None
                stat_goals_conceded: Optional[int] = None
                has_individual_stats: bool = rating is not None
                for st in lu_member.get("stats") or []:
                    st_type = _parse_int(st.get("type"))
                    st_name = str(st.get("name") or "").strip().lower()
                    if st_type not in (30, 27, 26):
                        has_individual_stats = True
                    if st_type == 30:
                        stat_minutes = _parse_int(st.get("value")) or 0
                    elif st_type == 27:
                        stat_goals = max(_parse_int(st.get("value")) or 0, 0)
                    elif st_type == 26:
                        stat_assists = max(_parse_int(st.get("value")) or 0, 0)
                    elif st_type == 23 or st_name in {"goalkeeper saves", "saves"}:
                        stat_saves = _parse_nonneg_int(st.get("value"))
                    elif st_type == 35 or st_name == "goals conceded":
                        stat_goals_conceded = _parse_nonneg_int(st.get("value"))
                    elif st_type == 45 or st_name == "touches":
                        stat_touches = _parse_nonneg_int(st.get("value"))
                    elif st_type == 80 or st_name == "passes into final third":
                        stat_passes_final_third = _parse_nonneg_int(st.get("value"))
                    elif st_type == 40 or st_name == "clearances":
                        stat_clearances = _parse_nonneg_int(st.get("value"))
                    elif st_type == 86 or st_name in {"ball recovery", "ball recoveries"}:
                        stat_ball_recoveries = _parse_nonneg_int(st.get("value"))
                    elif st_type == 3 or st_name in {"total shots", "shots"}:
                        stat_shots = _parse_nonneg_int(st.get("value"))
                    elif st_type == 19 or st_name in {"passes completed", "accurate passes"}:
                        stat_passes_completed = _parse_nonneg_int(st.get("value"))
                        if stat_pass_accuracy is None:
                            stat_pass_accuracy = _parse_pass_accuracy_from_passes_stat(
                                st.get("value")
                            )
                    elif st_name in {
                        "pass accuracy",
                        "passing accuracy",
                        "accurate passes %",
                        "pass completion",
                    }:
                        raw_acc = _parse_float(st.get("value"))
                        if raw_acc is not None and 0.0 <= raw_acc <= 100.0:
                            stat_pass_accuracy = round(raw_acc, 1)
                    elif st_type == 41 or st_name == "interceptions":
                        stat_interceptions = _parse_nonneg_int(st.get("value"))
                    elif st_type == 46 or st_name == "key passes":
                        stat_key_passes = _parse_nonneg_int(st.get("value"))
                    elif st_type == 54 or st_name in {
                        "successful dribbles",
                        "dribbles won",
                        "dribbles completed",
                    }:
                        stat_dribbles_won = _parse_nonneg_int(st.get("value"))
                    elif st_type in (39, 51) or st_name in {"tackles won", "tackles"}:
                        stat_tackles = _parse_nonneg_int(st.get("value"))
                    elif st_type == 150 or st_name == "duels won":
                        stat_duels_direct = _parse_nonneg_int(st.get("value"))
                    elif st_type == 55 or st_name == "ground duels won":
                        stat_ground_duels = _parse_nonneg_int(st.get("value"))
                    elif st_type == 56 or st_name == "aerial duels won":
                        stat_aerial_duels = _parse_nonneg_int(st.get("value"))

                if stat_duels_direct is not None:
                    stat_duels_won: Optional[int] = stat_duels_direct
                elif stat_ground_duels is not None or stat_aerial_duels is not None:
                    stat_duels_won = (stat_ground_duels or 0) + (stat_aerial_duels or 0)
                else:
                    stat_duels_won = None

                started = int(lu_member.get("status") or 0) == 1
                if stat_minutes <= 0 and not started:
                    continue
                minutes = min(max(stat_minutes, 0), 130)

                if has_individual_stats and minutes > 0:
                    if stat_key_passes is None:
                        stat_key_passes = 0
                    if stat_tackles is None:
                        stat_tackles = 0
                    if stat_shots is None:
                        stat_shots = 0
                    if stat_passes_completed is None:
                        stat_passes_completed = 0
                    if stat_dribbles_won is None:
                        stat_dribbles_won = 0
                    if stat_interceptions is None:
                        stat_interceptions = 0

                athlete_id = _parse_int(top_member.get("athleteId"))
                squad_ath = self._lookup_squad_athlete(
                    comp_id,
                    athlete_id=athlete_id,
                    player_name=name,
                )

                jersey_raw = top_member.get("jerseyNumber")
                if jersey_raw is None:
                    jersey_raw = lu_member.get("jerseyNumber")
                if jersey_raw is None and squad_ath is not None:
                    jersey_raw = squad_ath.get("jerseyNumber")
                jersey_parsed = _parse_int(jersey_raw)
                jersey_number: Optional[int] = (
                    jersey_parsed if jersey_parsed is not None and 0 <= jersey_parsed <= 999 else None
                )

                yf = lu_member.get("yardFormation")
                position_line: Optional[int] = None
                field_line: Optional[int] = None
                field_position: Optional[int] = None
                field_side: Optional[int] = None
                if isinstance(yf, dict):
                    position_line = _parse_nonneg_int(yf.get("line"))
                    raw_fline = _parse_int(yf.get("fieldLine"))
                    field_line = raw_fline if raw_fline is not None and 0 <= raw_fline <= 100 else None
                    field_position = _parse_nonneg_int(yf.get("fieldPosition"))
                    raw_side = _parse_int(yf.get("fieldSide"))
                    field_side = raw_side if raw_side is not None and 0 <= raw_side <= 100 else None

                formation_position_id: Optional[int] = None
                if squad_ath is not None and isinstance(squad_ath.get("formationPosition"), dict):
                    raw_fpid = _parse_int(squad_ath["formationPosition"].get("id"))
                    if raw_fpid is not None and 1 <= raw_fpid <= 30:
                        formation_position_id = raw_fpid
                if formation_position_id is None and isinstance(lu_member.get("formationPosition"), dict):
                    raw_fpid = _parse_int(lu_member["formationPosition"].get("id"))
                    if raw_fpid is not None and 1 <= raw_fpid <= 30:
                        formation_position_id = raw_fpid

                position_group = _resolve_position_group(
                    lu_member,
                    top_member,
                    squad_ath,
                    started=started,
                    position_line=position_line,
                    max_starter_line=max_starter_line,
                )

                nat_id_lu = _parse_int(lu_member.get("nationalId"))
                if nat_id_lu is not None and nat_id_lu <= 0:
                    nat_id_lu = None
                nat_id_sq = _parse_int(squad_ath.get("nationalityId")) if squad_ath is not None else None
                if nat_id_sq is not None and nat_id_sq <= 0:
                    nat_id_sq = None

                code_lu = self._country_codes.get(nat_id_lu) if nat_id_lu is not None else None
                code_sq = self._country_codes.get(nat_id_sq) if nat_id_sq is not None else None
                if (code_lu or "").upper() in {"QA", "QAT", "QATAR"} or (code_sq or "").upper() in {
                    "QA",
                    "QAT",
                    "QATAR",
                }:
                    nationality_code: Optional[str] = "QAT"
                else:
                    nationality_code = code_lu or code_sq

                birthdate_iso = squad_ath.get("birthdate") if squad_ath else None
                birth_year = _extract_birth_year(birthdate_iso=birthdate_iso)
                name_ar = self._resolve_arabic_member_name(top_member, comp_id)
                if name_ar is None and squad_ath is not None:
                    sq_aid = _parse_int(squad_ath.get("id"))
                    if sq_aid is not None:
                        name_ar = self._arabic_athlete_names.get(sq_aid)

                category = classify_qfa_category(
                    player_id=player_id,
                    player_name=name,
                    nationality=nationality_code,
                    birthdate_iso=birthdate_iso,
                    overrides=self.overrides,
                )

                canonical_aid = athlete_id
                if canonical_aid is None and squad_ath is not None:
                    canonical_aid = _parse_int(squad_ath.get("id"))

                seen.add(dedup_key)
                players.append(
                    PlayerAppearance(
                        player_id=player_id,
                        athlete_id=str(canonical_aid) if canonical_aid is not None else None,
                        name=name,
                        name_ar=name_ar,
                        team_id=team_id,
                        category=category,
                        birth_year=birth_year,
                        nationality=(nationality_code.upper() if nationality_code else None),
                        minutes_played=minutes,
                        started=started,
                        goals=stat_goals,
                        assists=stat_assists,
                        rating=rating,
                        jersey_number=jersey_number,
                        position_line=position_line,
                        field_line=field_line,
                        field_position=field_position,
                        field_side=field_side,
                        formation_position_id=formation_position_id,
                        position_group=position_group,
                        touches=stat_touches,
                        passes_final_third=stat_passes_final_third,
                        clearances=stat_clearances,
                        ball_recoveries=stat_ball_recoveries,
                        key_passes=stat_key_passes,
                        tackles=stat_tackles,
                        duels_won=stat_duels_won,
                        shots=stat_shots,
                        passes_completed=stat_passes_completed,
                        pass_accuracy=stat_pass_accuracy,
                        dribbles_won=stat_dribbles_won,
                        interceptions=stat_interceptions,
                        saves=stat_saves,
                        goals_conceded=stat_goals_conceded,
                    )
                )

        return players
