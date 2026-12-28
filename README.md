# AI Model Tracker

Static dashboard tracking the top 25 AI models (late Dec 2026) — showing the top 10 by default with an expandable **More** tile to reveal all 25 — complete with benchmarks, speed, API pricing, official release/docs links, a monthly cost calculator, side-by-side comparisons, and version history diffs.

## Project Structure

```text
.
├── index.html                  # HTML shell linking styles, data, and scripts
├── README.md
├── css/
│   ├── styles.css              # Base monochrome theme tokens, layout, animations
│   └── ai-brands.css           # Brand primitives & adaptive accents for 15 AI parent companies
├── data/
│   ├── models.js               # MODELS_DATA (top 25 model entries)
│   └── version-history.js      # VERSION_HISTORY (earlier releases per lab)
└── js/
    ├── tailwind.config.js      # Tailwind CDN configuration
    ├── brands.js               # Parent company slug & CSS variable lookup helpers
    ├── constants.js            # Rank badges, chart metrics, presets, limits
    ├── state.js                # Shared UI state and Chart.js instances
    ├── utils.js                # Formatting, date/price/context diffs, cost math, sorting, SVG gauges
    ├── export.js               # CSV download helper
    ├── main.js                 # renderAll(), event bindings, theme setup, keyboard shortcuts
    └── components/
        ├── kpis.js             # Top 4 summary KPI cards
        ├── tiles.js            # Model grid tiles + expandable More tile + glare effect
        ├── modal.js            # Model details popup + older-version compare panel
        ├── compare.js          # Floating compare bar + side-by-side comparison popup
        ├── charts.js           # Score-vs-cost scatter plot + rankings bar chart
        └── estimator.js        # Monthly cost calculator bars
```

## Run Locally

No build step required. Scripts load in classic dependency order, so you can either:
- Open `index.html` directly in a browser, or
- Serve the folder locally (e.g., `python3 -m http.server 8000`) and visit `http://localhost:8000`.

## Updating Data

- Edit `data/models.js` to add, remove, or update models, release dates, prices, and official links.
- Edit `data/version-history.js` to update prior releases used in the popup comparison dropdown.
- Base light/dark colors live in `css/styles.css`.
- Parent company brand colors (used wherever a lab is referenced) live in `css/ai-brands.css` and are resolved in JS via `js/brands.js`.
