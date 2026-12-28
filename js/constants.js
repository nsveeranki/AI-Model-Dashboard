// Shared configuration, colors, labels, and presets.

const THEME_STORAGE_KEY = "ai-dash-theme";
const MAX_COMPARE_MODELS = 3;
const INITIAL_VISIBLE_MODELS = 10;

const PROVIDERS = ["Anthropic", "OpenAI", "Google"];

const ESTIMATOR_PRESETS = {
  chat: [50000, 12000, 500, 75],
  coding: [2000, 80000, 15000, 80],
  longdoc: [500, 350000, 6000, 0]
};

const BAR_METRIC_META = {
  aaIndex: { label: "AA score (higher is better)", asc: false, fmt: v => v },
  agentArena: { label: "Agent Arena (higher is better)", asc: false, fmt: v => fmtNum(v) },
  textArena: { label: "Text Arena Elo (higher is better)", asc: false, fmt: v => fmtNum(v) },
  timeMin: { label: "Minutes per task (lower is better)", asc: true, fmt: v => `${v.toFixed(1)}m` },
  ttftSec: { label: "Seconds to first token (lower is better)", asc: true, fmt: v => `${v.toFixed(1)}s` },
  costPerTask: { label: "Cost per task in USD (lower is better)", asc: true, fmt: v => fmtUSD(v) }
};

// Company brand colors are sourced from css/ai-brands.css via js/brands.js.
const RANK_MEDALS = [
  { label: "#1", cls: "bg-neutral-950 text-white border-neutral-950 dark:bg-white dark:text-neutral-950 dark:border-white" },
  { label: "#2", cls: "bg-neutral-500/25 text-neutral-900 border-neutral-500/50 dark:text-neutral-100 dark:border-neutral-400/50" },
  { label: "#3", cls: "bg-transparent text-neutral-800 border-neutral-400 dark:text-neutral-300 dark:border-neutral-600" }
];
