// Renders the top 4 summary KPI cards.

function renderKPIs(models) {
  const grid = document.getElementById("kpiGrid");
  if (!models.length) {
    grid.innerHTML = `<div class="col-span-full lg-surface rounded-3xl p-6 text-center text-sm t-muted">Nothing matches that filter.</div>`;
    return;
  }
  const topIntel = [...models].sort((a, b) => b.aaIndex - a.aaIndex)[0];
  const withCost = models.filter(m => m.costPerTask != null);
  const cheapest = withCost.length ? [...withCost].sort((a, b) => a.costPerTask - b.costPerTask)[0] : null;
  const withTime = models.filter(m => m.timeMin != null);
  const fastest = withTime.length ? [...withTime].sort((a, b) => a.timeMin - b.timeMin)[0] : null;
  const bestValue = withCost.length ? [...withCost].sort((a, b) => (b.aaIndex / b.costPerTask) - (a.aaIndex / a.costPerTask))[0] : null;

  const cards = [
    {
      label: "Highest score",
      value: `${topIntel.aaIndex} / 100`,
      sub: `${topIntel.name} (${topIntel.effort})`,
      accent: "text-neutral-950 dark:text-white",
      badge: topIntel.provider
    },
    cheapest ? {
      label: "Cheapest per task",
      value: fmtUSD(cheapest.costPerTask),
      sub: `${cheapest.name} · ${fmtUSD(cheapest.inputPrice)}/${fmtUSD(cheapest.outputPrice)}`,
      accent: "text-neutral-900 dark:text-neutral-100",
      badge: cheapest.provider
    } : {
      label: "Cheapest per task",
      value: "—",
      sub: "Not reported for selection",
      accent: "text-neutral-900 dark:text-neutral-100",
      badge: topIntel.provider
    },
    fastest ? {
      label: "Fastest finish",
      value: `${fastest.timeMin.toFixed(1)} min`,
      sub: `${fastest.name}${fastest.ttftSec != null ? ` · ${fastest.ttftSec.toFixed(1)}s first token` : ""}`,
      accent: "text-neutral-800 dark:text-neutral-200",
      badge: fastest.provider
    } : {
      label: "Fastest finish",
      value: "—",
      sub: "Not reported for selection",
      accent: "text-neutral-800 dark:text-neutral-200",
      badge: topIntel.provider
    },
    bestValue ? {
      label: "Best bang for buck",
      value: `${(bestValue.aaIndex / bestValue.costPerTask).toFixed(1)} pts/$`,
      sub: `${bestValue.name} @ ${fmtUSD(bestValue.costPerTask)}/task`,
      accent: "text-neutral-800 dark:text-neutral-200",
      badge: bestValue.provider
    } : {
      label: "Best bang for buck",
      value: "—",
      sub: "Not reported for selection",
      accent: "text-neutral-800 dark:text-neutral-200",
      badge: topIntel.provider
    }
  ];

  grid.innerHTML = cards.map(c => `
    <div class="lg-surface rounded-[26px] p-4 sm:p-5 flex flex-col justify-between gap-2">
      <div class="relative z-10 flex items-center justify-between gap-2">
        <span class="text-xs font-medium t-muted">${c.label}</span>
        ${renderBrandPill(c.badge, "text-[10px] font-semibold px-2.5 py-0.5 rounded-full")}
      </div>
      <div class="relative z-10 text-2xl font-extrabold font-mono tracking-tight ${c.accent}">${c.value}</div>
      <div class="relative z-10 text-xs t-secondary truncate">${c.sub}</div>
    </div>
  `).join("");
}
