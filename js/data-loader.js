// Loads live data from data/latest.json when served over HTTP/GitHub Pages.
// Falls back quietly to the bundled data/models.js and data/version-history.js on file://.

function formatUpdatedIST(iso) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const datePart = d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "Asia/Kolkata"
  });
  const timePart = d.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata"
  });
  return `Updated ${datePart} · ${timePart} IST`;
}

function updateHeaderTimestamp(updatedAt) {
  const el = document.getElementById("headerSubtitle");
  const formatted = formatUpdatedIST(updatedAt);
  if (el && formatted) {
    el.textContent = `${formatted} · Scores, speed & API pricing`;
  }
}

async function loadDashboardData() {
  try {
    const res = await fetch("data/latest.json", { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const payload = await res.json();

    if (Array.isArray(payload.models) && payload.models.length > 0) {
      MODELS_DATA.splice(0, MODELS_DATA.length, ...payload.models);
    }
    if (payload.versionHistory && typeof payload.versionHistory === "object") {
      Object.keys(VERSION_HISTORY).forEach(k => delete VERSION_HISTORY[k]);
      Object.assign(VERSION_HISTORY, payload.versionHistory);
    }

    updateHeaderTimestamp(payload.updatedAt);
    return { source: "json", updatedAt: payload.updatedAt || null };
  } catch {
    return { source: "fallback", updatedAt: null };
  }
}
