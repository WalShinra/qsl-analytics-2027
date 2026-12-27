# QSL Tactical & Scouting Hub (2026–2027)

**Live Platform:** [https://qsl-analytics-2027.pages.dev/](https://qsl-analytics-2027.pages.dev/) · **Author:** Walid Benzineb ([benzinebwal@gmail.com](mailto:benzinebwal@gmail.com))

Zero-cost (€0/month), 100% static tactical analytics, youth-pathway observatory, and player scouting platform for the **Qatar Stars League (Doha Bank Stars League), Season 2026–2027**. Engineered for technical directors, sports scientists, scouts, and sports media in Doha with native **Arabic (`RTL`)**, **English (`LTR`)**, and **French (`LTR`)** support.

---

## Architecture

```mermaid
flowchart LR
    API["Automated Collectors<br/>(365Scores EN+AR + Sofascore Fallback)"]
    Raw["data/raw/round_*.json<br/>(Pydantic v2 Validated Matchweeks)"]
    Overrides["data/reference/qfa_overrides.json<br/>(Verified QFA Registration Overrides)"]
    ETL["Python Analytics Engine<br/>(pipeline/analytics.py · build_analytics.py)"]
    JSON["web/public/data/<br/>standings · clubs · matches · players.json"]
    Web["Next.js 16 Static Export<br/>(App Router · output: 'export' → web/out/)"]
    CDN["Cloudflare Pages<br/>(Global Edge Hosting · €0/mo)"]

    API -->|"pipeline/sync_season.py"| Raw
    Overrides --> API
    Raw -->|"git push / workflow_dispatch"| ETL
    ETL --> JSON
    JSON -->|"Auto-commit triggers deploy"| Web
    Web --> CDN
```

- **Zero runtime backend or database**: all statistical models, Monte Carlo season simulations, Brier calibration audits, percentiles, and similarity matrices are precomputed in Python and shipped as validated static JSON artifacts (`standings.json`, `clubs.json`, `matches.json`, `players.json`), with slimmed React Server Component payloads, dynamic per-entity OpenGraph/SEO metadata, and static `/sitemap.xml` + `/robots.txt`.
- **Dual-provider automated ingestion** ([`pipeline/sync_season.py`](pipeline/sync_season.py), [`pipeline/ingestion/qsl_collector.py`](pipeline/ingestion/qsl_collector.py)): synchronizes both finished matchweeks and upcoming scheduled rounds (`--include-upcoming`, rounds 1–20 / 120 fixtures) from 365Scores (including canonical `athleteId` deduplication across split member IDs, Arabic squad metadata via `langId=27`, opposition-half passes, final-third recoveries, substitution timing, verified birth years, nationalities, formations, match ratings, and goalkeeper shot-stopping metrics) with Sofascore fallback and automatic preservation of existing provider xG (`preserve_existing_xg`).
- **Semantic CI/CD** ([`.github/workflows/update-qsl.yml`](.github/workflows/update-qsl.yml)): runs `pytest`, rebuilds all four JSON outputs, verifies semantic diffs while ignoring top-level `generated_at` timestamps, validates the Next.js static export (`npm run lint`, `npm test`, `npm run build`), and commits updated analytics automatically.

---

## Key Analytical & Product Capabilities

### 1. Actual vs. Expected Standings, 3-Mode Tactical Matrix & Monte Carlo Season Forecast (`/`)
- **Expected Points (`xPTS`) & Efficiency Table**: compares actual league rank against `xRank`, exact independent-Poisson `xPTS`, `Pts − xPTS`, finishing delta (`G − xG`), and defensive over/under-performance (`GA − xGA`).
- **3-Mode 2D League Tactical Matrix**: interactive quadrant scatter plot with collision-resolved club crests and PNG export (`1200×900`):
  - *Efficiency Mode*: `xG created / match` vs. `xGA conceded / match` (inverted vertical axis).
  - *Playing Style Mode*: `Possession %` vs. `Final-third passes / match`.
  - *Pressing & Territory Mode*: `Field Tilt %` (share of opposition-half passes) vs. `PPDA pressing index` (inverted vertical axis so aggressive high-press blocks sit higher).
- **10,000-Run Monte Carlo End-of-Season Forecast & Fixture Difficulty (`FDR`)**: deterministic (`seed=20262027`) simulation across all remaining scheduled QSL fixtures using Empirical-Bayes shrunk `sqxG` attack/defense strength ratios and home advantage—reporting `Projected Points` (`Mean` + `P10–P90` interval), `Title %`, `Top 3 %`, `Bottom 2 %`, and a 5-match **Fixture Difficulty Rating (`1`–`5`)** with clickable upcoming fixture pills.
- **U23 Youth & Domestic Minutes Observatory**: tracks playing time, weighted squad age, active U23 player counts, local Qatari U23 minutes share (`born ≥ 2003`), and U23 goal involvements across all 12 QSL clubs.

### 2. Club Tactical Dossiers & A4 Print Briefs (`/clubs/`, `/club/[slug]/`)
- **Round-by-Round `xG` vs. `xGA` Trend, Pressing Profile & Home/Away Splits**: interactive matchweek trajectory, venue-split records (`Pts/m`, `GF–GA`, `xG`, `xGA`, `Clean Sheets`), plus `Field Tilt %`, `PPDA pressing index`, `High Turnovers / match`, `Long-ball share %`, `Avg. 1st substitution minute`, and discipline (`Yellow/Red cards`).
- **15-Minute Goal Spell Vulnerability**: six-band timing breakdown (`0-15`, `16-30`, `31-45+`, `46-60`, `61-75`, `76-90+`) including stoppage-time half attribution.
- **QFA 2026–2027 5+2 Quota & U23 Tracker**: separates Foreign professionals, U21 Talented prospects, and Local Qatari players by minutes share, goal involvements, peak starters, and weighted squad age.
- **Game-State & Bench Impact**: points per match after scoring first vs. conceding first, plus substitute goal contributions per appearance.
- **One-Click A4 Tactical Brief (`@media print`)**: print-optimized A4 pre-match opposition dossier directly from any club profile.

### 3. Trilingual Scouting Hub, Tactical Heatmaps & Pizza Charts (`/players/`, `/player/[id]/`)
- **Canonical `athleteId` Deduplication & Verified Portraits (`277` physical players / `278` static routes)**: merges split upstream member records within the same club while preserving `alias_ids` static aliases (zero broken bookmarks) and locally cached club-kit portraits (`web/public/players/<player_id>.png`) with typographic monogram fallback.
- **Multi-Criteria Scouting Radar & CSV Export (`/players/`)**: filter QSL players by QFA category (`Local QAT`, `U21`, `Foreign`), position group (`ALL`, `FWD`, `MID`, `DEF`, `GK`), age band (`All`, `U23 ≤ 23`, `U21 ≤ 21`), club, minimum minutes (`0` to `540`), and bilingual search, with full **shareable URL query synchronization** (`?cat=&pos=&age=&club=&min=&sort=&view=&q=`) and one-click **UTF-8 BOM CSV export** for Excel/Arabic scouting workflows.
- **15-Zone Tactical Occupancy & Activity Heatmap**: interactive `3 × 5` horizontal pitch density map combining real starting lineup coordinates (`fieldLine`, `fieldSide`) and squad tactical roles with per-zone match action volumes (touches, passes into final third, key passes, dribbles, defensive duels, clearances, saves, and box shots), accompanied by lateral corridor balance and longitudinal third splits.
- **Positional Percentile Pizza Charts (`0–99`)**:
  - *Outfield (`FWD`, `MID`, `DEF`, ≥ 180 min)*: `Goals/90`, `Shots/90`, `Key passes/90`, `Assists/90`, `Avg rating`, `Duels won/90`, `Tackles/90`.
  - *Goalkeepers (`GK`, ≥ 180 min)*: `Saves/90`, `Save %`, `Conceded/90` (inverted percentile), `Clean sheets %`, `Avg rating`, `Pass accuracy %`, `Passes/90`.
- **Two-Dimensional Replacement Engine**: pairs **Style Similarity (`0–100%` cosine on shared non-null z-score vectors across 10 per-90 metrics)** with **Output Level Proximity (`0–100%` RMS z-distance)**, featuring a dedicated **"Local QAT & U21 Prospects"** replacement tab to help clubs solve QFA quota constraints.
- **1080×1350 Scouting Card PNG Export**: one-click client-side export in Arabic, English, or French.

### 4. Match Analysis, Pre-Match Previews, 11v11 Tactical Pitch & Pro Comparator (`/matches/`, `/match/[id]/`, `/compare/`)
- **Pre-Match Poisson `1/N/2` & Projected `xG` Previews (Rounds 13–20)**: scheduled QSL fixtures surface precomputed win/draw/loss probabilities and projected `xG` while keeping actual post-match `xg.available = false` (`N/A`) until played.
- **11v11 SVG Tactical Pitch**: renders starting formations, player coordinates, match ratings, best-rated player highlight, QFA category markers, and localized Arabic/Latin short names.
- **Broadcast & Social PNG Studio**: exports **Social (`1080×1350`)**, **Broadcast TV (`1920×1080`)**, **Starting Lineup (`1080×1350`)**, **Club Comparison (`1080×1350` / `1920×1080`)**, and **Head-to-Head Player Duel (`1080×1350`)** graphics directly in the browser.
- **Pro Club & Player Head-to-Head Comparator (`/compare/`)**: URL-synced (`?mode=players&pa=...&pb=...` or `?a=...&b=...`) duel engine featuring an **overlaid 7-axis positional percentile radar** (`#8A1538` vs. `#B8935A`), **side-by-side 15-zone tactical heatmaps**, automatic **Goalkeeper-vs-Goalkeeper** metric tables, and one-click PNG export.

---

## Data Integrity, Shot-Quality `sqxG` & Empirical Brier Calibration (`/methodology/`)

1. **Strict Non-Fabrication**: missing observations never default to `0.0`—they remain `null` in JSON and render as `N/A` (`غير متاح` in Arabic), with strict Pydantic v2 validation (`extra="forbid"`) rejecting malformed scores, possession sums, or shot counts.
2. **Transparent `xG` Resolution (`provider` vs. `model`)**:
   - Whenever upstream provider `xg_home` / `xg_away` is present in `data/raw/`, it is used directly (`xg_source: "provider"`) and protected against accidental overwrite on re-syncs.
   - Because public feeds omit official shot-coordinate xG for the 2026–2027 QSL season, finished matches with shot-zone counts use a documented **Calibrated Shot-Quality proxy (`sqxG`, `xg_source: "model"`)** surfaced transparently in the UI and `/methodology/`:
     - Penalty goal: `0.76` · Non-penalty big chance: `0.36` · Other shot inside box: `0.09` · Shot outside box: `0.03`.
3. **Empirical Season Calibration & Brier Skill Score**: `/methodology/` audits all finished QSL matches against actual outcomes—reporting total goals vs. cumulative `sqxG` (`256` goals vs. `261.9` `sqxG`, `1.023` ratio), multiclass 1X2 **Brier Score (`0.5531`)**, **Brier Skill Score (`+16.5%` vs. base-rate climatology)**, multiclass Log-Loss (`0.9297`), and a 3-tier probability reliability table (`<30%`, `30–55%`, `>55%`).

---

## Design System — "Al Adaam & Paper"

- **Editorial Light Mode Only**: warm paper canvas (`#FAF8F5`), pure white data surfaces (`#FFFFFF`), fine `1px` hairlines (`#E6E0D8`), Qatar Al Adaam maroon (`#8A1538`), and matte sand gold (`#B8935A`).
- **Typography (`next/font/google`)**:
  - Editorial headings (`EN`/`FR`): `Newsreader`
  - UI & body (`EN`/`FR`): `Plus Jakarta Sans`
  - Arabic (`dir="rtl"`): `IBM Plex Sans Arabic` across headings, UI, and controls
  - Numerals, scores, deltas: `JetBrains Mono` with `tabular-nums` and `<BidiNum>` LTR isolation (`unicode-bidi: isolate`)

---

## Repository Structure

| Path | Purpose |
| --- | --- |
| `data/raw/` | Validated matchweek JSON files (`round_01.json` … `round_20.json`: 72 finished + 48 scheduled fixtures). |
| `data/reference/qfa_overrides.json` | Optional QFA registration category overrides (`local`, `talented`, `foreign`). |
| `pipeline/schemas.py` | Strict Pydantic v2 input and output contracts. |
| `pipeline/analytics.py` | Pure analytical engine (Poisson `xPTS`, `sqxG`, pressing/Field Tilt, Monte Carlo forecast & FDR, Brier validation, QFA 5+2, U23 observatory, GK & outfield percentiles, z-score similarity). |
| `pipeline/build_analytics.py` | CLI builder emitting `web/public/data/{standings,clubs,matches,players}.json`. |
| `pipeline/sync_season.py` | End-to-end CLI synchronizer (`--all`, `--latest`, `--round N`, `--include-upcoming`, `--force`, `--source`). |
| `pipeline/fetch_logos.py` | Idempotent downloader for canonical local club crests (`web/public/logos/*.png`). |
| `pipeline/fetch_player_photos.py` | Club-scoped downloader for verified official player portraits (`web/public/players/*.png`). |
| `pipeline/ingestion/` | Provider-agnostic `LeagueDataSource`, canonical 12-club & stadium registry, 365Scores & Sofascore adapters. |
| `tests/` | Python unit & offline-mocked ingestion test suite (`112` tests). |
| `web/` | Next.js 16 (`output: 'export'`), React 19, Tailwind CSS v4, TypeScript, SEO/sitemap routes, and Vitest test suite (`87` tests). |
| `.github/workflows/update-qsl.yml` | Automated validation, analytics build, static export check, and JSON auto-commit workflow. |

---

## Local Development & Verification

### 1. Python Pipeline & Sync

```bash
pip install -r requirements.txt

# Run the Python test suite
pytest

# Synchronize latest finished QSL rounds (+ upcoming calendar) and rebuild static JSON
python pipeline/sync_season.py --latest --include-upcoming

# Download canonical club logos & verified player portraits (idempotent)
python pipeline/fetch_logos.py
python pipeline/fetch_player_photos.py

# Rebuild web/public/data/*.json purely from local data/raw/*.json
python pipeline/build_analytics.py
```

### 2. Frontend (`web/`)

```bash
cd web
npm ci
npm run dev       # Local dev server (http://localhost:3000)
npm run lint      # ESLint verification
npm test          # Vitest unit, copy-style & component suite
npm run build     # Static export to web/out/
```

### 3. Cloudflare Pages Deployment

- **Production URL**: `https://qsl-analytics-2027.pages.dev/`
- **Framework preset**: Next.js (Static HTML Export)
- **Root directory**: `web`
- **Build command**: `npm ci && npm run build`
- **Build output directory**: `out`
- **Environment variable**: `NODE_VERSION=22`

---

## Author & Contact

- **Walid Benzineb** — Football Data & Tactical Systems Engineering
- **Email**: [benzinebwal@gmail.com](mailto:benzinebwal@gmail.com)
- **Live Hub**: [https://qsl-analytics-2027.pages.dev/](https://qsl-analytics-2027.pages.dev/)
