// Renders the top 4 summary KPI cards.

function renderKPIs(models) {
  const grid = document.getElementById("kpiGrid");
  if (!models.length) {
    grid.innerHTML = `<div class="col-span-full lg-surface rounded-3xl p-6 text-center text-sm t-muted">Nothing matches that filter.</div>`;
    return;
  }
  const topIntel = [...models].sort((a, b) => b.aaIndex - a.aaIndex)[0];
  const cheapest = [...models].sort((a, b) => a.costPerTask - b.costPerTask)[0];
  const fastest = [...models].sort((a, b) => a.timeMin - b.timeMin)[0];
  const bestValue = [...models].sort((a, b) => (b.aaIndex / b.costPerTask) - (a.aaIndex / a.costPerTask))[0];

  const cards = [
    {
      label: "Highest score",
      value: `${topIntel.aaIndex} / 100`,
      sub: `${topIntel.name} (${topIntel.effort})`,
      accent: "text-neutral-950 dark:text-white",
      badge: topIntel.provider
    },
    {
      label: "Cheapest per task",
      value: fmtUSD(cheapest.costPerTask),
      sub: `${cheapest.name} · ${fmtUSD(cheapest.inputPrice)}/${fmtUSD(cheapest.outputPrice)}`,
      accent: "text-neutral-900 dark:text-neutral-100",
      badge: cheapest.provider
    },
    {
      label: "Fastest finish",
      value: `${fastest.timeMin.toFixed(1)} min`,
      sub: `${fastest.name} · ${fastest.ttftSec.toFixed(1)}s first token`,
      accent: "text-neutral-800 dark:text-neutral-200",
      badge: fastest.provider
    },
    {
      label: "Best bang for buck",
      value: `${(bestValue.aaIndex / bestValue.costPerTask).toFixed(1)} pts/$`,
      sub: `${bestValue.name} @ ${fmtUSD(bestValue.costPerTask)}/task`,
      accent: "text-neutral-800 dark:text-neutral-200",
      badge: bestValue.provider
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
