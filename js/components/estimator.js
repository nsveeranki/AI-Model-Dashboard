// Monthly API cost calculator bars.

function renderEstimator(models) {
  const params = getEstimatorParams();
  document.getElementById("reqLabel").textContent = fmtNum(params.req);
  document.getElementById("inLabel").textContent = fmtNum(params.inTok);
  document.getElementById("outLabel").textContent = fmtNum(params.outTok);
  document.getElementById("cacheLabel").textContent = `${params.cachePct}%`;

  const results = models
    .map(m => ({ m, ...calcMonthlyCost(m, params) }))
    .filter(r => r.monthly != null)
    .sort((a, b) => a.monthly - b.monthly);

  const maxCost = Math.max(...results.map(r => r.monthly), 1);
  const container = document.getElementById("estimatorBars");
  if (!results.length) {
    container.innerHTML = `<p class="text-xs t-muted col-span-full">Token pricing isn't listed for this selection.</p>`;
    return;
  }
  container.innerHTML = results.map(({ m, monthly, useLong }) => {
    const pct = Math.max(2, (monthly / maxCost) * 100);
    const color = getBrandColor(m.provider);
    return `
      <button type="button" data-est-id="${m.id}" class="text-left group space-y-1.5 rounded-xl p-1.5 -m-1.5 hover:bg-neutral-500/10 transition">
        <div class="flex items-center justify-between text-xs">
          <div class="flex items-center gap-2 min-w-0">
            <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${color}; box-shadow:0 0 8px ${color}88"></span>
            <span class="font-semibold truncate group-hover:underline">${m.name}</span>
            ${useLong ? `<span class="text-[9px] px-1.5 py-0.5 rounded-full bg-neutral-900/10 text-neutral-900 border border-neutral-500/35 dark:bg-white/15 dark:text-neutral-100 dark:border-white/30 font-mono">Long context</span>` : ""}
          </div>
          <span class="font-mono font-bold shrink-0 ml-2">${fmtUSD(monthly, monthly >= 100 ? 0 : 2)}/mo</span>
        </div>
        <div class="w-full h-2.5 rounded-full overflow-hidden" style="background:var(--track-bg)">
          <div class="h-full rounded-full transition-all duration-300" style="width:${pct}%; background:linear-gradient(90deg, ${color}bb, ${color}); box-shadow:0 0 10px ${color}55"></div>
        </div>
      </button>
    `;
  }).join("");

  container.querySelectorAll("[data-est-id]").forEach(btn => {
    btn.addEventListener("click", () => openModelModal(btn.dataset.estId));
  });
}
