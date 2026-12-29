# AI Model Tracker

Dashboard tracking the top 25 AI models (showing the top 10 by default with an expandable **More** / **Show less** tile) with benchmarks, speed, API pricing, official release/docs links, a monthly cost calculator, side-by-side comparisons, and version history diffs.

## Project Structure

```text
.
├── index.html                                    # HTML shell linking styles, data, and scripts
├── .nojekyll                                     # Disables Jekyll processing on GitHub Pages
├── README.md
├── .github/
│   └── workflows/
│       ├── daily-update.yml                      # Runs agent daily at 12:00 AM IST, commits data, deploys Pages
│       └── deploy-pages.yml                      # Deploys static site files to GitHub Pages
├── scripts/
│   ├── agent.py                                  # CLI entry point & orchestrator (writes latest.json + monthly snapshot)
│   ├── merge.py                                  # Non-destructive field-level merge + version history sync
│   └── sources/
│       ├── http.py                               # Shared stdlib HTTP client (gzip, timeouts, retries)
│       ├── openrouter.py                         # Public OpenRouter catalog collector (no API key needed)
│       ├── artificial_analysis.py                # Optional Artificial Analysis API v2 collector (AA_API_KEY)
│       └── official_pages.py                     # Official release/docs URL health check & metadata extractor
├── assets/
│   └── favicon.svg                               # Monochrome bar-chart SVG favicon
├── css/
│   ├── styles.css                                # Base monochrome theme tokens, layout, animations
│   └── ai-brands.css                             # Brand primitives & adaptive accents for 15 AI parent companies
├── data/
│   ├── latest.json                               # Live JSON loaded by the website via fetch()
│   ├── snapshots/
│   │   └── dec-2026-DATA-SNAPSHOT.json           # Monthly snapshot keyed by IST ISO timestamp
│   ├── models.js                                 # Offline/file:// fallback for MODELS_DATA
│   └── version-history.js                        # Offline/file:// fallback for VERSION_HISTORY
└── js/
    ├── tailwind.config.js                        # Tailwind CDN configuration
    ├── brands.js                                 # Parent company slug & CSS variable lookup helpers
    ├── constants.js                              # Rank badges, chart metrics, presets, limits
    ├── state.js                                  # Shared UI state and Chart.js instances
    ├── utils.js                                  # Formatting, diffs, cost math, sorting, SVG gauges
    ├── export.js                                 # CSV download helper
    ├── data-loader.js                            # Fetches data/latest.json with offline fallback
    ├── main.js                                   # renderAll(), event bindings, theme setup, shortcuts
    └── components/
        ├── kpis.js                               # Top 4 summary KPI cards
        ├── tiles.js                              # Model grid tiles + More / Show less tiles + glare
        ├── modal.js                              # Model details popup + older-version compare panel
        ├── compare.js                            # Floating compare bar + side-by-side comparison popup
        ├── charts.js                             # Score-vs-cost scatter plot + rankings bar chart
        └── estimator.js                          # Monthly cost calculator bars
```

## How Data Updates Work (v4)

- **Daily schedule:** `.github/workflows/daily-update.yml` runs `scripts/agent.py` every day at **12:00 AM IST** (`cron: "30 18 * * *"` UTC). You can also trigger it manually from **Actions → Daily Model Data Update → Run workflow**.
- **Two JSON outputs written per run:**
  1. `data/latest.json` — latest `models`, `versionHistory`, and IST `updatedAt` timestamp (fetched dynamically by the website).
  2. `data/snapshots/<mon>-<year>-DATA-SNAPSHOT.json` (e.g. `dec-2026-DATA-SNAPSHOT.json`) — one file per month, appending a new entry under the IST ISO datetime key on each run.
- **What the agent collects (`scripts/agent.py`):**
  1. **OpenRouter public API** (`openrouter.ai/api/v1/models`, no key needed) — pricing, cached input pricing, context window, max output tokens, and fallback release dates.
  2. **Artificial Analysis API v2** (optional — add `AA_API_KEY` under **Settings → Secrets and variables → Actions**) — `aaIndex`, `costPerTask`, `ttftSec`, and pricing.
  3. **Official release & docs pages** — checks HTTP status and parses OpenGraph / JSON-LD dates (`article:published_time`, `datePublished`) when a release date is missing. Blocked/unreachable pages are logged without failing the run.
  - Merges are **non-destructive**: missing/failed upstream fields never overwrite existing verified values with `null`.
- **GitHub Pages setup:** In your GitHub repo go to **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.

## Run Locally

- **With dynamic JSON:** Serve locally (e.g., `python3 -m http.server 8000`) and open `http://localhost:8000`.
- **Direct file:** Opening `index.html` over `file://` also works via the bundled `data/models.js` and `data/version-history.js` fallback.
- **Test the agent manually:**
  ```bash
  python3 scripts/agent.py --offline --dry-run   # validate locally without network
  python3 scripts/agent.py --dry-run             # fetch live data without saving
  python3 scripts/agent.py --skip-pages          # skip HTML page checks
  python3 scripts/agent.py                       # run full update and save JSON
  ```
