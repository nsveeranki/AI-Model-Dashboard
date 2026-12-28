// Pure helper functions: formatting, math, filtering, sorting, and SVG gauges.

// Helpers
const fmtUSD = (v, decimals = 2) =>
  v == null ? "—" : "$" + v.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
const fmtNum = (v) => (v == null ? "—" : v.toLocaleString("en-US"));
const isDark = () => document.documentElement.classList.contains("dark");
const fmtDate = (iso) => {
  if (!iso) return "—";
  const [y, mo, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, mo - 1, d)).toLocaleDateString("en-US", {
    month: "short", day: "numeric", year: "numeric", timeZone: "UTC"
  });
};

function getPriorVersions(m) {
  const list = VERSION_HISTORY[m.provider] || [];
  return list.filter(v => v.name !== m.name && v.date < m.releaseDate);
}

function fmtDateGap(currIso, oldIso) {
  const days = Math.round((new Date(currIso + "T00:00:00Z") - new Date(oldIso + "T00:00:00Z")) / 86400000);
  if (days <= 0) return "Same day";
  if (days < 45) return `${days} day${days === 1 ? "" : "s"} newer`;
  const months = Math.round(days / 30.4);
  if (months < 24) return `${months} mo newer`;
  return `${(days / 365).toFixed(1)} yr newer`;
}

function fmtPriceDiff(curr, old) {
  if (curr == null || old == null) return "—";
  if (curr === old) return "Same";
  const pct = Math.round(((curr - old) / old) * 100);
  if (pct < 0) return `${Math.abs(pct)}% cheaper`;
  if (pct > 150) return `${(curr / old).toFixed(1)}× higher`;
  return `${pct}% higher`;
}

function fmtCtxDiff(curr, old) {
  if (curr == null || old == null) return "—";
  if (Math.abs(curr - old) < 50000) return "Same";
  if (curr > old) return `${(curr / old).toFixed(curr / old >= 2 ? 0 : 1)}× larger`;
  return `${(old / curr).toFixed(old / curr >= 2 ? 0 : 1)}× smaller`;
}

function getEstimatorParams() {
  return {
    req: Number(document.getElementById("reqSlider").value),
    inTok: Number(document.getElementById("inSlider").value),
    outTok: Number(document.getElementById("outSlider").value),
    cachePct: Number(document.getElementById("cacheSlider").value)
  };
}

function calcMonthlyCost(m, params = getEstimatorParams()) {
  if (m.inputPrice == null || m.outputPrice == null) {
    return { monthly: null, perReq: null, useLong: false };
  }
  const fresh = params.inTok * (1 - params.cachePct / 100);
  const cached = params.inTok * (params.cachePct / 100);
  const useLong = Boolean(m.longContextThreshold && m.longInputPrice != null && params.inTok > m.longContextThreshold);
  const pIn = useLong ? m.longInputPrice : m.inputPrice;
  const pOut = useLong ? m.longOutputPrice : m.outputPrice;
  const pCache = useLong ? (m.longCachePrice ?? pIn) : (m.cachePrice ?? pIn);
  const perReq = (fresh / 1e6) * pIn + (cached / 1e6) * pCache + (params.outTok / 1e6) * pOut;
  return { monthly: perReq * params.req, perReq, useLong };
}

function getFilteredAndSorted() {
  const q = state.search.trim().toLowerCase();
  const list = MODELS_DATA.filter(m => {
    if (state.provider !== "All" && m.provider !== state.provider) return false;
    if (q) {
      const hay = `${m.name} ${m.provider} ${m.effort} ${m.highlight} ${m.apiId}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const [key, dir] = state.sort.split("_");
  const sign = dir === "asc" ? 1 : -1;

  list.sort((a, b) => {
    if (key === "releaseDate") {
      return a.releaseDate.localeCompare(b.releaseDate) * sign;
    }
    const va = key === "valueRatio" ? (a.costPerTask ? a.aaIndex / a.costPerTask : null) : a[key];
    const vb = key === "valueRatio" ? (b.costPerTask ? b.aaIndex / b.costPerTask : null) : b[key];
    if (va == null && vb == null) return 0;
    if (va == null) return 1;
    if (vb == null) return -1;
    return (va - vb) * sign;
  });
  return list;
}

function shouldLimitVisible() {
  return !state.showAllModels && state.provider === "All" && !state.search.trim();
}

function getVisibleModels(filtered = getFilteredAndSorted()) {
  if (shouldLimitVisible() && filtered.length > INITIAL_VISIBLE_MODELS) {
    return filtered.slice(0, INITIAL_VISIBLE_MODELS);
  }
  return filtered;
}

function computePareto(models) {
  const sorted = [...models]
    .filter(m => m.costPerTask != null && m.aaIndex != null)
    .sort((a, b) => a.costPerTask - b.costPerTask);
  let best = -Infinity;
  const frontier = [];
  for (const m of sorted) {
    if (m.aaIndex > best) {
      best = m.aaIndex;
      frontier.push(m);
    }
  }
  return frontier;
}

function getFieldRanks(m) {
  const rankBy = (valFn, higherIsBetter) => {
    const valid = MODELS_DATA.filter(x => valFn(x) != null);
    const v = valFn(m);
    if (v == null) return { rank: null, total: valid.length };
    const rank = 1 + valid.filter(other => {
      const ov = valFn(other);
      return higherIsBetter ? ov > v : ov < v;
    }).length;
    return { rank, total: valid.length };
  };
  return {
    total: MODELS_DATA.length,
    aa: rankBy(x => x.aaIndex, true),
    cost: rankBy(x => x.costPerTask, false),
    speed: rankBy(x => x.timeMin, false),
    ttft: rankBy(x => x.ttftSec, false),
    value: rankBy(x => x.costPerTask ? x.aaIndex / x.costPerTask : null, true)
  };
}

function buildScoreRingSVG(score, color, radius = 28, strokeWidth = 5.5, size = 72) {
  const c = 2 * Math.PI * radius;
  const pct = Math.max(0, Math.min(100, score));
  const offset = c * (1 - pct / 100);
  const center = size / 2;
  return `
    <div class="relative shrink-0" style="width:${size}px;height:${size}px">
      <svg width="${size}" height="${size}" class="-rotate-90 drop-shadow-sm" viewBox="0 0 ${size} ${size}">
        <circle cx="${center}" cy="${center}" r="${radius}" fill="none" stroke="var(--track-bg)" stroke-width="${strokeWidth}" />
        <circle cx="${center}" cy="${center}" r="${radius}" fill="none" stroke="${color}" stroke-width="${strokeWidth}"
          stroke-linecap="round" stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}"
          style="filter:drop-shadow(0 0 6px ${color}66)" />
      </svg>
      <div class="absolute inset-0 flex flex-col items-center justify-center leading-none">
        <span class="font-mono font-extrabold ${size >= 90 ? 'text-2xl' : 'text-lg'}">${score}</span>
        <span class="text-[9px] t-muted font-medium mt-0.5">/100</span>
      </div>
    </div>
  `;
}
