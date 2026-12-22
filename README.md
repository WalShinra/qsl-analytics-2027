# QSL Tactical & Scouting Hub (2026–2027)

Zero-cost (€0/month), 100% static tactical analytics and scouting hub for the **Qatar Stars League (Doha Bank Stars League), Season 2026–2027**. Built for technical directors, analysts, scouts, and sports media in Doha with native **Arabic (RTL)**, **English (LTR)**, and **French (LTR)** support.

## Weekly Update Procedure (3 Lines)

1. Drop the new matchweek file into `data/raw/round_XX.json` matching the Pydantic schema in [`pipeline/schemas.py`](pipeline/schemas.py).
2. Commit and push it: `git add data/raw/round_XX.json && git commit -m "data: add round XX" && git push`
3. GitHub Actions runs `pytest`, regenerates `web/public/data/*.json`, verifies the Next.js static export, and commits the updated JSON—automatically triggering a Cloudflare Pages redeploy.

## Architecture

```mermaid
flowchart LR
    Raw["data/raw/round_*.json<br/>(Validated Match Input)"]
    ETL["Python ETL & Analytics<br/>(pipeline/build_analytics.py + Pydantic v2)"]
    JSON["web/public/data/<br/>standings.json · clubs.json · matches.json"]
    Web["Next.js 16 Static Export<br/>(output: 'export' → web/out/)"]
    CDN["Cloudflare Pages<br/>(Global Edge Hosting, €0/mo)"]

    Raw -->|"git push (or workflow_dispatch)"| ETL
    ETL --> JSON
    JSON -->|"Auto-commit triggers deploy"| Web
    Web --> CDN
```

- **No runtime backend or database**: all statistical outputs are precomputed in Python and shipped as static JSON files.
- **Automated CI/CD**: [`.github/workflows/update-qsl.yml`](.github/workflows/update-qsl.yml) triggers on any push touching `data/raw/*.json` (and on manual `workflow_dispatch`). It compares semantic JSON changes against `HEAD` while ignoring the top-level `generated_at` timestamp, preventing unnecessary timestamp-only commits and redeploys.
- **Deploy-safe commits**: automated data commits omit `[skip ci]` so Cloudflare Pages detects the update and rebuilds the site automatically.

## Key Capabilities

- **Actual vs. Expected Standings (`/`)**: league table with actual rank vs. `xRank`, independent Poisson expected points (`xPTS`), `PTS - xPTS`, attacking efficiency (`G - xG`), and defensive over/under-performance (`GA - xGA`).
- **Club Tactical Profiles (`/club/[slug]`)**: 15-minute goal-timing breakdown (`0-15`, `16-30`, `31-45+`, `46-60`, `61-75`, `76-90+`) and the **QFA 2026–2027 Squad Quota Tracker** (`5 foreign + 2 talented` vs. local minutes and goal contributions).
- **Broadcast & Social Match Card Studio (`/match/[id]`)**: client-side PNG generator with **Social (`1080×1350`)** and **Broadcast TV (`1920×1080`)** layouts rendered directly in the selected language and direction.
- **Native Trilingual RTL/LTR UX**: strict Arabic RTL layout powered by `IBM Plex Sans Arabic`, English and French LTR layouts powered by `Inter`, and bidi-isolated tabular numerals (`JetBrains Mono`) so negative deltas and scores render correctly in both directions.
- **Data Integrity Policy (`/methodology`)**: raw `xg_home` and `xg_away` values come strictly from `data/raw/` with no synthetic xG model. Missing metrics display `N/A`, and the pipeline rejects inconsistent or invalid input via strict Pydantic v2 validation. No fabricated statistics are ever injected.

## Repository Structure

| Path | Purpose |
| --- | --- |
| `data/raw/` | Weekly raw matchweek JSON files (`round_XX.json`). |
| `pipeline/` | Pydantic v2 schemas (`schemas.py`), pure analytics (`analytics.py`), and CLI ETL (`build_analytics.py`). |
| `tests/` | Unit and integration test suite (`test_build_analytics.py`). |
| `web/` | Next.js 16 (App Router, `output: 'export'`), React 19, Tailwind CSS v4, TypeScript, and Vitest UI tests. |
| `web/public/data/` | Generated static analytics files (`standings.json`, `clubs.json`, `matches.json`). |
| `.github/workflows/update-qsl.yml` | Automated validation, ETL regeneration, frontend verification, and data auto-commit workflow. |
| `requirements.txt` | Minimal pinned Python dependencies (`pydantic`, `pytest`). |

## Cloudflare Pages Setup

Configure your Cloudflare Pages project connected to this repository with:

- **Framework preset**: Next.js (Static HTML Export)
- **Root directory**: `web`
- **Build command**: `npm ci && npm run build`
- **Build output directory**: `out`
- **Environment variable**: `NODE_VERSION=22`

## Local Development & Verification

### Python Pipeline

```bash
pip install -r requirements.txt
pytest
python pipeline/build_analytics.py
```

### Frontend (`web/`)

```bash
cd web
npm ci
npm run dev       # Local dev server
npm run lint      # ESLint checks
npm test          # Vitest component & integration suite
npm run build     # Static export to web/out/
```
