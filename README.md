# QSL Tactical & Scouting Hub (2026-2027)

[![Live Site](https://img.shields.io/badge/Live%20Site-qsl--analytics--2027.pages.dev-8A1538?style=flat-square)](https://qsl-analytics-2027.pages.dev/)
[![Languages](https://img.shields.io/badge/Languages-العربية%20RTL%20%7C%20EN%20%7C%20FR-181414?style=flat-square)](https://qsl-analytics-2027.pages.dev/?lang=ar)
[![Static](https://img.shields.io/badge/Hosting-Static%200%E2%82%AC%2Fmonth-B8935A?style=flat-square)](#architecture-and-automated-pipeline)
[![Auto-Sync](https://img.shields.io/badge/Data%20Sync-GitHub%20Actions-1E6B45?style=flat-square)](.github/workflows/update-qsl.yml)

**Live site:** [https://qsl-analytics-2027.pages.dev/](https://qsl-analytics-2027.pages.dev/) · **League:** Qatar Stars League (Doha Bank Stars League) 2026-2027 · **Author:** Walid Benzineb ([benzinebwal@gmail.com](mailto:benzinebwal@gmail.com))

Football analysis and scouting web app for the **Qatar Stars League (2026-2027)**. Available in **Arabic (RTL)**, **English (LTR)**, and **French (LTR)**. Hosted statically at 0 €/month and updated automatically after matchdays via GitHub Actions.

![QSL standings and expected points table](docs/screenshots/dashboard-overview.png)

---

## Sections

- [General Overview (Fans & Media)](#general-overview-fans-and-media): plain explanation of the site and screenshots
- [Technical & Analytical Details (Analysts & Developers)](#technical-and-analytical-details): statistical models, architecture, and automated sync
- [Local Setup & Commands](#local-setup-and-commands): how to run the pipeline and frontend locally

---

## General Overview (Fans and Media)

No technical or statistical background is needed to browse the platform. Each page focuses on a single question about teams, matches, or players.

### What you can do on the site

- **Check the table and season odds (`/`)**: compare actual club points against chance quality (`xPTS`). View end-of-season probabilities for the title, top 3, and bottom 2.
- **Inspect each club (`/clubs/`, `/club/[slug]/`)**: see how teams compare on attack and defense. Open any club page to check its most-used starting XI, home vs away record, goal timing, and QFA `5+2` squad balance.
- **Review matches and upcoming fixtures (`/matches/`, `/match/[id]/`)**: open finished games to view 11v11 formations, player ratings, and goal timelines. Open upcoming fixtures to see pre-match win/draw/loss probabilities.
- **Search and compare players (`/players/`, `/player/[id]/`, `/compare/`)**: search players in Arabic or Latin script (`Ctrl+K` / `⌘K`). Check a player's radar chart, pitch zone map, and similar players in the league. Save targets in a recruitment shortlist.
- **Download PNG visuals**: export tables, tactical maps, lineups, player cards, duels, or A4 print briefs straight from the browser (`1080×1350` social or `1920×1080` broadcast formats).
- **Switch languages**: read the interface in Arabic (full RTL layout with Arabic club and player names), English, or French.

### Screenshots

#### 1. Arabic RTL Interface
Full right-to-left layout with `IBM Plex Sans Arabic` typography and Arabic names for clubs, stadiums, and players.

![Arabic RTL league dashboard](docs/screenshots/dashboard-ar-rtl.png)

#### 2. League Tactical Matrix
Compares all 12 clubs across three views: *Efficiency* (`xG` vs `xGA`), *Playing Style* (possession vs final-third passes), and *Pressing & Territory* (`Field Tilt` vs `PPDA`).

![League 2D tactical matrix](docs/screenshots/tactical-matrix.png)

#### 3. Club Page (`/club/[slug]/`)
Shows round-by-round `xG` vs `xGA`, home/away splits, pressing indicators, season projections, 15-minute goal intervals, QFA `5+2` minutes breakdown, and Season Best XI.

![Al-Rayyan club page](docs/screenshots/club-dossier.png)

#### 4. Match Page and 11v11 Pitch (`/match/[id]/`)
Displays formations, player ratings, match probabilities, key team stats, goal timeline, and PNG export controls. Example: Al-Sadd 3-4 Al-Rayyan (Round 9).

![Al-Sadd 3-4 Al-Rayyan match view](docs/screenshots/match-studio.png)

#### 5. Player Profile and Similar Profiles (`/player/[id]/`)
Ranks each player against same-position league peers on a 7-axis percentile chart and lists statistically close profiles (with a filter for Local QAT and U21 players).

![Akram Afif player scouting profile](docs/screenshots/player-scouting.png)

#### 6. Player and Club Comparator (`/compare/`)
Overlays positional percentiles and displays 15-zone pitch maps side by side. Example: Akram Afif vs Yacine Brahimi.

![Akram Afif vs Yacine Brahimi comparison](docs/screenshots/compare-duel.png)

---

## Technical and Analytical Details

### Models and Data Rules (`/methodology/`)

1. **No fabricated data**: missing fields remain `null` in JSON and display `N/A` (`غير متاح` in Arabic). Pydantic v2 schemas validate scores, possession totals, shot counts, and goal events on every run.
2. **Expected Goals (`xG` and `sqxG`)**:
   - Upstream provider `xg_home` / `xg_away` values take priority (`xg_source: "provider"`) and are never overwritten with `null` during re-syncs.
   - Because public QSL feeds do not include shot-level xG, finished matches with shot-zone counts use a shot-quality proxy (`sqxG`, `xg_source: "model"`): penalty goal `0.76`, non-penalty big chance `0.36`, other box shot `0.09`, outside-box shot `0.03`.
3. **Season validation (Brier Score)**: `/methodology/` checks pre-match probabilities and `sqxG` totals against completed league matches (`256` actual goals vs `261.9` `sqxG` across 72 matches, `0.5531` multiclass Brier Score, `+16.5%` Brier Skill Score over base rates, plus a 3-bin calibration table).
4. **Expected Points (`xPTS`) and Pre-Match `1/N/2` Odds**:
   - Match outcome probabilities and `xPTS` come from an independent-Poisson calculation based on team `xG`/`sqxG`.
   - Scheduled matches show pre-match probabilities and projected `xG` while keeping post-match stats as `N/A`.
5. **Monte Carlo Forecast and FDR**:
   - Runs `10,000` fixed-seed simulations (`seed=20262027`) over remaining fixtures using Empirical-Bayes shrunk team strengths and home advantage.
   - Outputs mean projected points, `P10-P90` range, `Title %`, `Top 3 %`, `Bottom 2 %`, and a 5-match Fixture Difficulty Rating (`1` to `5`).
6. **Tactical and QFA `5+2` Metrics**:
   - Club metrics: `Field Tilt %` (opposition-half pass share), `PPDA`, high turnovers per match, final-third passes per match, long-ball share, average 1st substitution minute, 15-minute goal intervals, game-state points, and bench contributions.
   - Tracks QFA 2026-2027 squad categories (`5 Foreign + 2 U21 Talented + Local QAT`) with optional overrides in `data/reference/qfa_overrides.json`, plus a U23 and local minutes view.
7. **Scouting Engine**:
   - Merges split provider records per club via `athleteId` while keeping alias routes (`alias_ids`).
   - Computes `0-99` positional percentiles (`>= 180 min`) on separate outfield (`FWD`, `MID`, `DEF`) and goalkeeper (`GK`) cohorts.
   - Projects player occupancy and match actions onto a `3 × 5` (15-zone) pitch grid.
   - Ranks similar profiles by combining cosine similarity on 10 per-90 z-scores with output-level proximity.

---

### Architecture and Automated Pipeline

The project runs statically at 0 €/month with no backend server or database.

```mermaid
flowchart LR
    API["Public Match Feeds<br/>(365Scores EN+AR + Sofascore Fallback)"]
    Cron["GitHub Actions Schedule<br/>(22:30 UTC daily · 08:00 UTC Fri-Mon)"]
    Raw["data/raw/round_*.json<br/>(Pydantic v2 Matchweeks)"]
    Photos["web/public/players/*.png<br/>(Club-Matched Portraits)"]
    Overrides["data/reference/qfa_overrides.json<br/>(QFA Registration Overrides)"]
    ETL["Python Analytics Engine<br/>(pipeline/analytics.py · build_analytics.py)"]
    JSON["web/public/data/<br/>standings · clubs · matches · players.json"]
    Web["Next.js 16 Static Export<br/>(output: 'export' -> web/out/)"]
    CDN["Cloudflare Pages<br/>(0 €/mo Static Hosting)"]

    Cron -->|"sync_season.py"| API
    API --> Raw
    API -->|"fetch_player_photos.py"| Photos
    Overrides --> API
    Raw --> ETL
    Photos --> ETL
    ETL --> JSON
    JSON -->|"Auto-commit on diff"| Web
    Web --> CDN
```

#### Automated Matchday Sync ([`.github/workflows/update-qsl.yml`](.github/workflows/update-qsl.yml))

- **Schedule**: runs daily at `22:30 UTC` (`01:30` Doha time, around 2 hours after the last match finishes) and again at `08:00 UTC` from Friday to Monday to catch late rating or stat updates.
- **Sync safeguards ([`pipeline/sync_season.py`](pipeline/sync_season.py))**:
  - Runs `python pipeline/sync_season.py --all --include-upcoming --refresh-recent-hours 48 --no-build`.
  - Follows `paging.nextPage` on upcoming fixtures to include late-season rounds (21-22).
  - Does not cache finished matches that are still missing lineups or team stats. Re-fetches finished matches played within the last 48 hours while keeping older rounds cached.
  - Prevents transient API failures from overwriting complete finished matches, existing `xG`, or non-empty round files.
- **Portraits and deployment**: downloads missing player portraits ([`pipeline/fetch_player_photos.py`](pipeline/fetch_player_photos.py)), rebuilds and validates all JSON files, ignores `generated_at`-only diffs, runs `pytest`, `npm run lint`, `npm test`, and `npm run build`, and commits only when actual data or portraits changed. Each push to `main` triggers Cloudflare Pages automatically.

---

### Design System ("Al Adaam & Paper")

- **Palette**: paper background `#FAF8F5`, white panels `#FFFFFF`, `1px` borders `#E6E0D8`, Qatar maroon `#8A1538`, sand gold `#B8935A`, and data semantic colors (`#1E6B45` positive, `#B42318` negative).
- **Fonts (`next/font/google`)**: `Newsreader` for EN/FR titles, `Plus Jakarta Sans` for EN/FR UI, `IBM Plex Sans Arabic` for Arabic (`dir="rtl"`), and `JetBrains Mono` (`tabular-nums`) with `<BidiNum>` for numbers.

---

### Repository Layout

| Path | Purpose |
| --- | --- |
| `data/raw/` | Validated matchweek JSON files (`round_01.json` to `round_20.json`, updated automatically). |
| `data/reference/qfa_overrides.json` | Optional QFA registration overrides (`local`, `talented`, `foreign`). |
| `pipeline/schemas.py` | Pydantic v2 input and output schemas. |
| `pipeline/analytics.py` | Analytics engine (`xPTS`, `sqxG`, pressing, Monte Carlo, FDR, Brier calibration, QFA `5+2`, U23, percentiles, heatmaps, similarity). |
| `pipeline/build_analytics.py` | CLI builder writing `web/public/data/{standings,clubs,matches,players}.json`. |
| `pipeline/sync_season.py` | Sync CLI (`--all`, `--latest`, `--round N`, `--include-upcoming`, `--refresh-recent-hours`, `--force`, `--source`). |
| `pipeline/fetch_logos.py` | Club crest downloader (`web/public/logos/*.png`). |
| `pipeline/fetch_player_photos.py` | Club-matched player portrait downloader (`web/public/players/*.png`). |
| `pipeline/ingestion/` | Provider interface, 12-club and stadium registry, 365Scores and Sofascore collectors. |
| `tests/` | Python unit and offline ingestion tests (`119` tests). |
| `web/` | Next.js 16 static app, `Ctrl+K` search index, PNG export views, SEO/sitemap routes, and Vitest suite (`107` tests). |
| `docs/screenshots/` | Desktop screenshots of the site. |
| `.github/workflows/update-qsl.yml` | Scheduled sync, portrait download, CI checks, static build, and auto-commit workflow. |

---

## Local Setup and Commands

### 1. Python Pipeline

```bash
pip install -r requirements.txt

# Run Python test suite
pytest

# Sync finished rounds and upcoming fixtures (48h recent-match refresh) and rebuild JSON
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

### 3. Cloudflare Pages

- **URL**: `https://qsl-analytics-2027.pages.dev/`
- **Root directory**: `web`
- **Build command**: `npm ci && npm run build`
- **Output directory**: `out`
- **Environment**: `NODE_VERSION=22`

---

## Contact

- **Walid Benzineb** · Football Data & Tactical Systems Engineering
- **Email**: [benzinebwal@gmail.com](mailto:benzinebwal@gmail.com)
- **Live Site**: [https://qsl-analytics-2027.pages.dev/](https://qsl-analytics-2027.pages.dev/)
