# QSL Tactical & Scouting Hub (2026-2027)

**Live Platform:** [https://qsl-analytics-2027.pages.dev/](https://qsl-analytics-2027.pages.dev/) · **Author:** Walid Benzineb ([benzinebwal@gmail.com](mailto:benzinebwal@gmail.com))

Static tactical analysis and scouting platform for the **Qatar Stars League (Doha Bank Stars League), Season 2026-2027**. Runs at €0/month on Cloudflare Pages with native **Arabic (`RTL`)**, **English (`LTR`)**, and **French (`LTR`)** interfaces.

---

## Architecture

```mermaid
flowchart LR
    API["Collectors<br/>(365Scores EN+AR + Sofascore Fallback)"]
    Raw["data/raw/round_*.json<br/>(Pydantic v2 Matchweeks)"]
    Overrides["data/reference/qfa_overrides.json<br/>(QFA Registration Overrides)"]
    ETL["Python Analytics Engine<br/>(pipeline/analytics.py · build_analytics.py)"]
    JSON["web/public/data/<br/>standings · clubs · matches · players.json"]
    Web["Next.js 16 Static Export<br/>(output: 'export' -> web/out/)"]
    CDN["Cloudflare Pages<br/>(€0/mo Edge Hosting)"]

    API -->|"Cron / sync_season.py"| Raw
    Overrides --> API
    Raw -->|"schedule / push / workflow_dispatch"| ETL
    ETL --> JSON
    JSON -->|"Auto-commit -> Cloudflare Pages"| Web
    Web --> CDN
```

- **No backend or database**: Python precomputes standings, Monte Carlo simulations, Brier calibration, club Best XIs, goal partnerships, percentiles, and similarity scores into four static JSON files (`standings.json`, `clubs.json`, `matches.json`, `players.json`). Pages ship with trimmed RSC payloads, instant bilingual `Ctrl+K` / `⌘K` search (`/search-index.json`), per-entity OpenGraph metadata, `/sitemap.xml`, and `/robots.txt`.
- **Dual-source ingestion** ([`pipeline/sync_season.py`](pipeline/sync_season.py), [`pipeline/ingestion/qsl_collector.py`](pipeline/ingestion/qsl_collector.py)): syncs finished rounds and upcoming scheduled fixtures (`--all --include-upcoming --refresh-recent-hours 48`) from 365Scores with Sofascore fallback. Merges split player IDs via `athleteId`, pulls Arabic squad names (`langId=27`), opposition-half passes, final-third recoveries, substitution minutes, birth years, formations, and goalkeeper stats. Guards against caching incomplete finished matches or overwriting complete matches/xG on transient API gaps.
- **Automated GitHub Actions workflow** ([`.github/workflows/update-qsl.yml`](.github/workflows/update-qsl.yml)): runs automatically on a cron schedule (`22:30 UTC` daily + `08:00 UTC` Fri–Mon follow-up) as well as on manual `workflow_dispatch` or `data/raw/*.json` pushes. Syncs new matchdays and upcoming fixtures, downloads missing player portraits, rebuilds and validates all JSON outputs (ignoring `generated_at`-only diffs), runs `pytest`, `npm run lint`, `npm test`, and `npm run build`, and auto-commits changes to trigger Cloudflare Pages redeployment.

---

## Main Features

### 1. Standings, Tactical Matrix & Season Forecast (`/`)
- **Expected Points (`xPTS`) Table**: compares league rank against `xRank`, independent-Poisson `xPTS`, `Pts - xPTS`, finishing delta (`G - xG`), and defensive delta (`GA - xGA`).
- **3-Mode Tactical Matrix**: 2D scatter plot with collision-free club crests and `1200x900` PNG export:
  - *Efficiency*: `xG created / match` vs `xGA conceded / match` (inverted Y axis).
  - *Playing Style*: `Possession %` vs `Final-third passes / match`.
  - *Pressing & Territory*: `Field Tilt %` (opposition-half pass share) vs `PPDA pressing index` (inverted Y axis).
- **Monte Carlo Season Forecast & FDR**: runs 10,000 fixed-seed simulations (`seed=20262027`) across remaining fixtures using Empirical-Bayes shrunk `sqxG` team strengths and home advantage. Outputs mean projected points, `P10-P90` range, `Title %`, `Top 3 %`, `Bottom 2 %`, and a 5-match Fixture Difficulty Rating (`1` to `5`) with links to upcoming match previews.
- **U23 & Local Minutes Observatory**: tracks total minutes, weighted squad age, U23 player counts (`born >= 2003`), local Qatari U23 minutes share, and U23 goal involvements per club.

### 2. Club Dossiers, Season Best XI & A4 Print Briefs (`/clubs/`, `/club/[slug]/`)
- **Season Best XI Pitch & Formations**: plots the club's most-used starting eleven on an SVG pitch ordered by starts and minutes within its primary tactical formation (for example `4-2-3-1`), alongside formation usage shares and points per match.
- **Assist-to-Scorer Goal Combinations**: lists verified pass-to-goal partnerships recorded across completed league games.
- **Matchweek Trends & Pressing Stats**: shows round-by-round `xG` vs `xGA`, home/away splits, `Field Tilt %`, `PPDA`, `High Turnovers / match`, `Long-ball share %`, `Avg. 1st substitution minute`, and cards.
- **15-Minute Goal Timing**: breaks goals scored and conceded into six intervals (`0-15`, `16-30`, `31-45+`, `46-60`, `61-75`, `76-90+`).
- **QFA 5+2 Quota Breakdown**: separates Foreign, U21 Talented, and Local Qatari players by minutes share, goal involvements, and peak starters.
- **Game State, Bench Impact & A4 Print**: tracks points won after scoring or conceding first, substitute contributions, and one-click `@media print` A4 opposition briefs.

### 3. Scouting Hub, Heatmaps & Percentile Radars (`/players/`, `/player/[id]/`)
- **Player Deduplication & Official Portraits**: merges duplicate provider records per club into `277` physical players while keeping `278` static routes via `alias_ids`. Uses local club-kit portraits (`web/public/players/<player_id>.png`) with monogram fallback.
- **Filterable Radar, Shortlist & CSV Export (`/players/`)**: filters by QFA category (`Local QAT`, `U21`, `Foreign`), position (`ALL`, `FWD`, `MID`, `DEF`, `GK`), age (`All`, `U23`, `U21`), club, minimum minutes, and Arabic/Latin search. Includes a persistent recruitment shortlist (`localStorage` + `?shortlist=...` share link) with live QFA quota counts, 1-click top-2 duel comparison, and UTF-8 BOM CSV export.
- **Tactical Profile Badge & Match-by-Match Log (`/player/[id]/`)**: assigns a percentile-based role tag (`>= 180 min`) and lists every appearance round by round with opponent, result, role (`XI` or `Sub`), minutes, attacking actions, and match rating.
- **15-Zone Tactical Heatmap**: maps player occupancy and match actions across a `3 x 5` pitch grid using starting coordinates, tactical roles, and recorded touches, passes, defensive actions, saves, and shots.
- **Positional Percentile Radars (`0-99`, `>= 180 min`)**: 7-axis charts for outfield cohorts (`FWD`, `MID`, `DEF`) and goalkeepers (`GK`).
- **Replacement Finder & PNG Card**: pairs style similarity (cosine on 10 per-90 z-scores) with output level proximity, including a **Local QAT & U21** filter tab and `1080x1350` PNG card export.

### 4. Match Previews, 11v11 Pitch & Comparator (`/matches/`, `/match/[id]/`, `/compare/`)
- **Pre-Match `1/N/2` Previews (Rounds 13-20)**: upcoming matches display Poisson win/draw/loss probabilities and projected `xG`, while keeping post-match stats as `N/A` until kickoff.
- **11v11 Tactical Pitch & PNG Studio**: renders formations, player positions, ratings, and QFA badges, with browser PNG export in Social (`1080x1350`), Broadcast (`1920x1080`), and Lineup (`1080x1350`) formats.
- **Club & Player Comparator (`/compare/`)**: supports club duels and player duels (`?mode=players&pa=...&pb=...`) with overlaid 7-axis percentile radars, side-by-side 15-zone heatmaps, automatic GK-vs-GK metrics, and `1080x1350` duel PNG export.

---

## Data Integrity, `sqxG` & Brier Calibration (`/methodology/`)

1. **No invented stats**: missing values stay `null` in JSON and display `N/A` (`غير متاح` in Arabic). Pydantic v2 schemas reject invalid scores, possession totals, or shot counts.
2. **Transparent `xG` handling**:
   - Upstream `xg_home` / `xg_away` values take priority (`xg_source: "provider"`) and are preserved across re-syncs.
   - Public feeds omit shot-level xG for QSL 2026-2027, so finished matches with shot-zone counts use a calibrated shot-quality proxy (`sqxG`, `xg_source: "model"`): penalty goal `0.76`, non-penalty big chance `0.36`, other box shot `0.09`, outside-box shot `0.03`.
3. **Season Brier Validation**: `/methodology/` checks predicted probabilities and `sqxG` totals against all 72 completed matches (`256` actual goals vs `261.9` `sqxG`, `0.5531` multiclass Brier Score, `+16.5%` Brier Skill Score over base rates, and a 3-bin calibration table).

---

## Design System ("Al Adaam & Paper")

- **Light Mode Palette**: paper background `#FAF8F5`, white tables/panels `#FFFFFF`, `1px` borders `#E6E0D8`, Qatar maroon `#8A1538`, and matte sand gold `#B8935A`.
- **Typography (`next/font/google`)**: `Newsreader` for EN/FR headings, `Plus Jakarta Sans` for EN/FR UI, `IBM Plex Sans Arabic` for Arabic (`dir="rtl"`), and `JetBrains Mono` (`tabular-nums`) with `<BidiNum>` isolation for numbers.

---

## Repository Layout

| Path | Purpose |
| --- | --- |
| `data/raw/` | Validated matchweek files (`round_01.json` to `round_20.json`: 72 finished + 48 scheduled). |
| `data/reference/qfa_overrides.json` | Optional QFA category overrides (`local`, `talented`, `foreign`). |
| `pipeline/schemas.py` | Pydantic v2 input and output contracts. |
| `pipeline/analytics.py` | Core analytics engine (`xPTS`, `sqxG`, pressing, Monte Carlo & FDR, Brier validation, QFA 5+2, U23, percentiles, similarity). |
| `pipeline/build_analytics.py` | CLI builder writing `web/public/data/{standings,clubs,matches,players}.json`. |
| `pipeline/sync_season.py` | CLI sync tool (`--all`, `--latest`, `--round N`, `--include-upcoming`, `--refresh-recent-hours`, `--force`, `--source`). |
| `pipeline/fetch_logos.py` | Downloads club crests into `web/public/logos/*.png`. |
| `pipeline/fetch_player_photos.py` | Downloads club-matched player portraits into `web/public/players/*.png`. |
| `pipeline/ingestion/` | Provider interface, 12-club & stadium registry, 365Scores & Sofascore collectors. |
| `tests/` | Python unit and offline ingestion tests (`119` tests). |
| `web/` | Next.js 16 static app, `Ctrl+K` search index, SEO/sitemap routes, and Vitest suite (`91` tests). |
| `.github/workflows/update-qsl.yml` | Scheduled auto-sync (cron), portrait refresh, CI tests, static build, and auto-commit workflow. |

---

## Local Setup & Commands

### 1. Python Pipeline

```bash
pip install -r requirements.txt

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
npm test          # Vitest
npm run build     # Static export to web/out/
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
