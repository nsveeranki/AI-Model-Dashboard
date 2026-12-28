// Brand lookup helpers backed by CSS custom properties in css/ai-brands.css.
// Supports all 15 parent companies (and common aliases) so adding new labs works automatically.

const BRAND_SLUG_MAP = {
  google: "google",
  alphabet: "google",
  anthropic: "anthropic",
  openai: "openai",
  meta: "meta",
  "meta platforms": "meta",
  moonshot: "moonshot",
  "moonshot ai": "moonshot",
  kimi: "moonshot",
  minimax: "minimax",
  "ant group": "ant",
  ant: "ant",
  inclusionai: "ant",
  deepseek: "deepseek",
  "high-flyer": "deepseek",
  alibaba: "alibaba",
  "alibaba group": "alibaba",
  "alibaba cloud": "alibaba",
  qwen: "qwen",
  subquadratic: "subquadratic",
  "z.ai": "zai",
  zai: "zai",
  "zhipu ai": "zai",
  mistral: "mistral",
  "mistral ai": "mistral",
  stepfun: "stepfun",
  amazon: "amazon",
  aws: "amazon",
  spacex: "spacex",
  spacexai: "spacex",
  xai: "spacex"
};

// Light/dark fallback hexes mirroring css/ai-brands.css (used only if CSS var lookup fails)
const BRAND_FALLBACKS = {
  google:       { light: "#4285f4", dark: "#4285f4" },
  anthropic:    { light: "#d97757", dark: "#d97757" },
  openai:       { light: "#0f0f0f", dark: "#f4f4f5" },
  meta:         { light: "#0081fb", dark: "#0081fb" },
  moonshot:     { light: "#000000", dark: "#f5f5f7" },
  minimax:      { light: "#e2167e", dark: "#f45aa5" },
  ant:          { light: "#147dff", dark: "#147dff" },
  deepseek:     { light: "#4d6bfe", dark: "#7a91ff" },
  alibaba:      { light: "#ff6a00", dark: "#ff6a00" },
  qwen:         { light: "#6a34f1", dark: "#9a72fa" },
  subquadratic: { light: "#0f0e0d", dark: "#f2efe9" },
  zai:          { light: "#2d2d2d", dark: "#e4e4e7" },
  mistral:      { light: "#fa500f", dark: "#fa500f" },
  stepfun:      { light: "#008b8a", dark: "#00f5e6" },
  amazon:       { light: "#ff9900", dark: "#ff9900" },
  spacex:       { light: "#000000", dark: "#a7a9ac" }
};

function getBrandSlug(provider) {
  const key = String(provider || "").trim().toLowerCase();
  return BRAND_SLUG_MAP[key] || key.replace(/[^a-z0-9]+/g, "-");
}

function getBrandCssVar(provider) {
  return `--brand-${getBrandSlug(provider)}-accent`;
}

// Resolves a live 6-digit hex color from css/ai-brands.css (useful for Chart.js / SVG alpha suffixes)
function getBrandColor(provider) {
  const slug = getBrandSlug(provider);
  const raw = getComputedStyle(document.documentElement)
    .getPropertyValue(`--brand-${slug}-accent`)
    .trim();
  if (/^#[0-9a-fA-F]{6}$/.test(raw)) return raw;
  const fb = BRAND_FALLBACKS[slug];
  if (fb) return isDark() ? fb.dark : fb.light;
  return isDark() ? "#f5f5f5" : "#111111";
}

function getBrandGlow(provider) {
  const hex = getBrandColor(provider);
  return `radial-gradient(circle, ${hex}88, ${hex}2e 60%, transparent 80%)`;
}

function renderBrandPill(provider, extraClasses = "") {
  const slug = getBrandSlug(provider);
  return `<span data-brand="${slug}" class="brand-pill ${extraClasses}">${provider}</span>`;
}
