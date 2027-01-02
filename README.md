# QSL Tactical & Scouting Hub (2026–2027)

[![Live Platform](https://img.shields.io/badge/Live%20Site-qsl--analytics--2027.pages.dev-8A1538?style=flat-square)](https://qsl-analytics-2027.pages.dev/)
[![Languages](https://img.shields.io/badge/i18n-العربية%20RTL%20%7C%20EN%20%7C%20FR-181414?style=flat-square)](https://qsl-analytics-2027.pages.dev/?lang=ar)
[![Architecture](https://img.shields.io/badge/Architecture-100%25%20Static%20(%E2%82%AC0%2Fmo)-B8935A?style=flat-square)](#architecture--automated-pipeline)
[![Auto-Sync](https://img.shields.io/badge/Matchday%20Sync-GitHub%20Actions%20Cron-1E6B45?style=flat-square)](.github/workflows/update-qsl.yml)

**Live Platform:** [https://qsl-analytics-2027.pages.dev/](https://qsl-analytics-2027.pages.dev/) · **Competition:** Qatar Stars League (*Doha Bank Stars League*) 2026–2027 · **Author:** Walid Benzineb ([benzinebwal@gmail.com](mailto:benzinebwal@gmail.com))

An independent, editorial-grade football analytics and scouting platform dedicated to the **Qatar Stars League (Season 2026–2027)**. Designed for supporters, journalists, coaches, and recruitment analysts in native **Arabic (`RTL`)**, **English (`LTR`)**, and **French (`LTR`)**, updated automatically after every matchday at **€0/month**.

![QSL Analytics Dashboard — Standings vs Expected Points](docs/screenshots/dashboard-overview.png)

---

## Navigation

- [For Fans, Journalists & General Readers](#for-fans-journalists--general-readers) — plain-language guide & visual tour of the platform
- [For Analysts, Scouts & Technical Reviewers](#for-analysts-scouts--technical-reviewers) — statistical models, data integrity, architecture & automation
- [Local Setup & Commands](#local-setup--commands) — run the Python pipeline and Next.js frontend locally

---

## For Fans, Journalists & General Readers

You do not need a background in statistics or code to use the site. Every screen answers a concrete football question in a clean, newspaper-inspired layout.

### What you can do on the site

- **Read beyond the raw league table (`/`)**: see which teams are truly dominating matches and which ones are over-performing or under-performing their chances, plus end-of-season probabilities for the **Title**, **Top 3**, and **Relegation** fight.
- **Understand how every club plays (`/clubs/`, `/club/[slug]/`)**: check each team's attacking vs defensive balance on a visual league map, inspect its most-used starting XI, home/away record, late-goal habits, and use of Qatari vs foreign players.
- **Relive matches & preview upcoming fixtures (`/matches/`, `/match/[id]/`)**: view interactive **11v11 tactical lineups** with player ratings, goalscorers, and key match numbers—or check win/draw/loss projections before kickoff.
- **Scout and compare any player (`/players/`, `/player/[id]/`, `/compare/`)**: search any player in Arabic or Latin script (`Ctrl+K` / `⌘K`), explore their strengths on an easy-to-read radar chart, see where they operate on the pitch, discover similar players across the league, and build your own recruitment shortlist.
- **Export broadcast-ready graphics in one click**: download crisp PNG visuals (Social `1080×1350`, Broadcast TV `1920×1080`, Lineups, Player Cards, Club/Player Duels, or A4 print briefs) directly from your browser—no account or software required.
- **Read natively in Arabic, English, or French**: switch languages anytime from the top bar, including full right-to-left (`RTL`) Arabic typography and official Arabic club, stadium, and player names.

### Visual Tour

#### 1. Native Arabic (`RTL`) & Trilingual League Dashboard
Switch between **العربية (RTL)**, **English**, and **Français** with zero layout breakage, isolated numbers, and official Arabic club and player names.

![QSL Analytics Arabic RTL Dashboard](docs/screenshots/dashboard-ar-rtl.png)

#### 2. 2D League Tactical Matrix
Instantly spot the most complete teams (top-right), solid defensive blocks (top-left), open attacking sides (bottom-right), and struggling teams (bottom-left) across three views: *Efficiency*, *Playing Style*, and *Pressing & Territory*.

![2D League Tactical Matrix](docs/screenshots/tactical-matrix.png)

#### 3. Club Dossier & Season Blueprint (`/club/[slug]/`)
Every club has a dedicated dossier with round-by-round chance creation (`xG` vs `xGA`), Home vs Away splits, pressing profile, title/top-3 projections, 15-minute goal timing, QFA `5+2` quota balance, Season Best XI pitch, and one-click **A4 Print Brief**.

![Club Dossier — Al-Rayyan](docs/screenshots/club-dossier.png)

#### 4. Match Studio & 11v11 Tactical Pitch (`/match/[id]/`)
Inspect completed fixtures—such as the 7-goal **Al-Sadd 3–4 Al-Rayyan** clash—with formations, individual match ratings, match probabilities, goal timelines, QFA minute splits, and one-click **PNG Export Studio**.

![Match Studio — Al-Sadd 3-4 Al-Rayyan](docs/screenshots/match-studio.png)

#### 5. Player Scouting Profile & Replacement Finder (`/player/[id]/`)
Evaluate any player against same-position peers in the league via a 7-axis percentile pizza chart and discover the statistically closest profiles across the QSL (including a dedicated **Local QAT & U21 Prospects** tab).

![Player Scouting Profile — Akram Afif](docs/screenshots/player-scouting.png)

#### 6. Head-to-Head Player & Club Comparator (`/compare/`)
Put two stars or two clubs side by side with overlaid positional percentile radars and 15-zone spatial pitch maps (e.g., **Akram Afif vs Yacine Brahimi**), ready to export as a duel card.

![Player Duel Comparator — Akram Afif vs Yacine Brahimi](docs/screenshots/compare-duel.png)

---

## For Analysts, Scouts & Technical Reviewers

### Statistical & Tactical Methodology (`/methodology/`)

1. **Strict data integrity (no fabricated values)**: missing metrics remain `null` in JSON and render as `N/A` (`غير متاح` in Arabic). Pydantic v2 schemas validate scores, possession totals, shot bounds, and goal-event alignment on every sync.
2. **Transparent `xG` & calibrated `sqxG` proxy**:
   - Upstream provider `xg_home` / `xg_away` values always take precedence (`xg_source: "provider"`) and are protected across re-syncs and provider fallbacks.
   - Where public QSL feeds omit shot-level xG, finished matches with shot-zone breakdowns use an explicit, documented shot-quality proxy (`sqxG`, `xg_source: "model"`): penalty goal `0.76`, non-penalty big chance `0.36`, other box shot `0.09`, outside-box shot `0.03`.
3. **Model validation (Brier Score & calibration)**: `/methodology/` validates pre-match probabilities and `sqxG` totals against completed league matches (`256` actual goals vs `261.9` `sqxG` over 72 matches, `0.5531` multiclass Brier Score, `+16.5%` Brier Skill Score over league base rates, plus a 3-bin calibration table).
4. **Expected Points (`xPTS`) & Pre-Match `1/N/2` Forecasts**:
   - Match-level win/draw/loss probabilities and `xPTS` are derived via an independent-Poisson grid from team `xG`/`sqxG`.
   - Scheduled fixtures display pre-match win/draw/loss probabilities and projected `xG` while keeping all post-match fields strictly `N/A` until full-time.
5. **Monte Carlo Season Forecast & Fixture Difficulty Rating (FDR)**:
   - Runs `10,000` deterministic simulations (`seed=20262027`) over remaining scheduled fixtures using Empirical-Bayes shrunk attacking/defensive team strengths and league home advantage.
   - Outputs projected mean points, `P10–P90` confidence intervals, `Title %`, `Top 3 %`, `Bottom 2 %`, and a 5-match Fixture Difficulty Rating (`1`–`5`).
6. **Tactical, Pressing & QFA `5+2` Squad Analytics**:
   - Team metrics: `Field Tilt %` (opposition-half pass share), `PPDA` pressing index, high turnovers/match, final-third passes/match, long-ball share %, average 1st substitution minute, 6×15-minute goal intervals, game-state points (scoring/conceding first), and bench impact.
   - QFA 2026–2027 registration breakdown (`5 Foreign + 2 U21 Talented + Local QAT`) with support for verified overrides in `data/reference/qfa_overrides.json`, plus a league-wide **U23 & Local Minutes Observatory**.
7. **Player Deduplication, Positional Percentiles, 15-Zone Heatmaps & Similarity**:
   - Deduplicates split provider records per club via `athleteId` into physical player entities while preserving legacy URLs via `alias_ids`.
   - Computes `0–99` positional percentile ranks (`>= 180 min`) on separate outfield (`FWD`, `MID`, `DEF`) and goalkeeper (`GK`) 7-axis cohorts.
   - Maps player occupancy and recorded match actions across a `3 × 5` (15-zone) pitch grid.
   - Ranks replacements by combining cosine style similarity across 10 per-90 z-scores with overall output-level proximity.

---

### Architecture & Automated Pipeline

The platform runs **100% statically at €0/month**—no database, no paid APIs, and no backend server.

```mermaid
flowchart LR
    API["Public Match Feeds<br/>(365Scores EN+AR + Sofascore Fallback)"]
    Cron["GitHub Actions Schedule<br/>(22:30 UTC daily · 08:00 UTC Fri–Mon)"]
    Raw["data/raw/round_*.json<br/>(Pydantic v2 Validated Matchweeks)"]
    Photos["web/public/players/*.png<br/>(Club-Matched Portraits)"]
    Overrides["data/reference/qfa_overrides.json<br/>(QFA Registration Overrides)"]
    ETL["Python Analytics Engine<br/>(pipeline/analytics.py · build_analytics.py)"]
    JSON["web/public/data/<br/>standings · clubs · matches · players.json"]
    Web["Next.js 16 Static Export<br/>(output: 'export' -> web/out/)"]
    CDN["Cloudflare Pages<br/>(€0/mo Global Edge CDN)"]

    Cron -->|"sync_season.py"| API
    API --> Raw
    API -->|"fetch_player_photos.py"| Photos
    Overrides --> API
    Raw --> ETL
    Photos --> ETL
    ETL --> JSON
    JSON -->|"Auto-commit on real diff"| Web
    Web --> CDN
```

#### Hands-Free Matchday Automation ([`.github/workflows/update-qsl.yml`](.github/workflows/update-qsl.yml))

- **Scheduled runs**: executes automatically every evening at **`22:30 UTC`** (`01:30` Doha AST, ~2 hours after the latest QSL full-time) plus a **`08:00 UTC`** Fri–Mon morning pass to capture late post-match ratings or stat corrections.
- **Ingestion safeguards ([`pipeline/sync_season.py`](pipeline/sync_season.py))**:
  - Syncs all finished rounds and upcoming scheduled fixtures (`--all --include-upcoming --refresh-recent-hours 48`), including paginated late-season fixtures (`paging.nextPage`).
  - **Completeness-aware caching**: finished matches missing lineups or core team stats are never frozen in cache; recent matches (within 48h of kickoff) automatically refresh while older completed rounds stay cached.
  - **Non-regression guards**: transient provider gaps cannot overwrite previously complete finished matches, non-null provider `xG`, or existing round files with empty responses.
- **Portrait refresh & zero-noise commits**: downloads portraits for newly debuted players ([`pipeline/fetch_player_photos.py`](pipeline/fetch_player_photos.py)), validates every raw and generated JSON against Pydantic schemas, ignores `generated_at`-only timestamp diffs, runs `pytest` + `npm run lint` + `npm test` + `npm run build`, and commits only when analytical data, raw rounds, or portraits actually changed—automatically triggering **Cloudflare Pages** deployment.

---

### Design System ("Al Adaam & Paper")

- **Light Editorial Palette**: warm paper `#FAF8F5`, white surfaces `#FFFFFF`, crisp `1px` borders `#E6E0D8`, Qatar maroon `#8A1538`, matte sand gold `#B8935A`, and data-only semantic accents (`#1E6B45` / `#B42318`).
- **Typography (`next/font/google`)**: `Newsreader` for EN/FR editorial headings, `Plus Jakarta Sans` for EN/FR UI, `IBM Plex Sans Arabic` for Arabic (`dir="rtl"`), and `JetBrains Mono` (`tabular-nums`) wrapped in `<BidiNum>` for RTL-safe numeric alignment.

---

### Repository Layout

| Path | Purpose |
| --- | --- |
| `data/raw/` | Validated matchweek JSON files (`round_01.json`–`round_20.json`, auto-updated each matchday). |
| `data/reference/qfa_overrides.json` | Optional verified QFA registration overrides (`local`, `talented`, `foreign`). |
| `pipeline/schemas.py` | Pydantic v2 input and output data contracts. |
| `pipeline/analytics.py` | Analytics engine (`xPTS`, `sqxG`, pressing, Monte Carlo & FDR, Brier calibration, QFA `5+2`, U23, percentiles, heatmaps, similarity). |
| `pipeline/build_analytics.py` | CLI ETL builder emitting `web/public/data/{standings,clubs,matches,players}.json`. |
| `pipeline/sync_season.py` | Automated sync CLI (`--all`, `--latest`, `--round N`, `--include-upcoming`, `--refresh-recent-hours`, `--force`, `--source`). |
| `pipeline/fetch_logos.py` | Idempotent club crest downloader (`web/public/logos/*.png`). |
| `pipeline/fetch_player_photos.py` | Idempotent club-matched player portrait downloader (`web/public/players/*.png`). |
| `pipeline/ingestion/` | Provider interface, 12-club & stadium registry, 365Scores & Sofascore collectors. |
| `tests/` | Python unit & offline ingestion test suite (`119` tests). |
| `web/` | Next.js 16 static export app, `Ctrl+K` bilingual search index, PNG Export Studio, SEO/sitemap routes, and Vitest suite (`107` tests). |
| `docs/screenshots/` | Curated desktop screenshots of the live interface. |
| `.github/workflows/update-qsl.yml` | Scheduled cron sync, portrait refresh, CI validation, static build, and auto-commit workflow. |

---

## Local Setup & Commands

### 1. Python Pipeline

```bash
pip install -r requirements.txt

# Run all Python unit & ingestion tests
pytest

# Sync finished rounds + upcoming fixtures (with 48h recent-match refresh) and rebuild JSON
python pipeline/sync_season.py --all --include-upcoming --refresh-recent-hours 48

# Refresh club crests and player portraits
python pipeline/fetch_logos.py
python pipeline/fetch_player_photos.py

# Rebuild web/public/data/*.json from local raw files
python pipeline/build_analytics.py
```

### 2. Frontend (`web/`)

```bash
cd web
npm ci
npm run dev       # http://localhost:3000
npm run lint      # ESLint
npm test          # Vitest (107 tests)
npm run build     # Static export to web/out/ (421 static pages)
```

### 3. Cloudflare Pages Deployment

- **Live URL**: `https://qsl-analytics-2027.pages.dev/`
- **Root directory**: `web`
- **Build command**: `npm ci && npm run build`
- **Output directory**: `out`
- **Environment**: `NODE_VERSION=22`

---

## Contact

- **Walid Benzineb** · Football Data & Tactical Systems Engineering
- **Email**: [benzinebwal@gmail.com](mailto:benzinebwal@gmail.com)
- **Live Site**: [https://qsl-analytics-2027.pages.dev/](https://qsl-analytics-2027.pages.dev/)
