// Floating compare bar and multi-model comparison popup.

function toggleCompareId(id) {
  if (state.selectedIds.has(id)) {
    state.selectedIds.delete(id);
  } else {
    if (state.selectedIds.size >= MAX_COMPARE_MODELS) {
      const barText = document.getElementById("compareBarText");
      barText.textContent = `Limit is ${MAX_COMPARE_MODELS} — remove one first`;
      setTimeout(updateCompareBar, 1400);
      return;
    }
    state.selectedIds.add(id);
  }
  updateCompareBar();
  renderTiles(getFilteredAndSorted());
  if (state.activeModalId === id) openModelModal(id);
}

function updateCompareBar() {
  const bar = document.getElementById("compareBar");
  const count = state.selectedIds.size;
  if (count > 0) {
    bar.classList.remove("hidden");
    document.getElementById("compareBarText").textContent = `${count} selected (up to ${MAX_COMPARE_MODELS})`;
  } else {
    bar.classList.add("hidden");
  }
}

function openCompareModal() {
  const selected = MODELS_DATA.filter(m => state.selectedIds.has(m.id));
  if (!selected.length) return;

  const rows = [
    ["Lab", m => m.provider],
    ["Released", m => fmtDate(m.releaseDate)],
    ["Effort", m => m.effort],
    ["AA score", m => `<strong>${m.aaIndex}</strong>`],
    ["Agent Arena", m => m.agentArena != null ? `${fmtNum(m.agentArena)} (${m.agentArenaNote})` : "—"],
    ["Text Arena", m => m.textArena != null ? fmtNum(m.textArena) : "—"],
    ["Cost / task", m => fmtUSD(m.costPerTask)],
    ["Points per $", m => m.costPerTask != null ? `${(m.aaIndex / m.costPerTask).toFixed(1)} pts/$` : "—"],
    ["Time / task", m => m.timeMin != null ? `${m.timeMin.toFixed(1)} min` : "—"],
    ["First token", m => m.ttftSec != null ? `${m.ttftSec.toFixed(2)} s` : "—"],
    ["Input / 1M", m => fmtUSD(m.inputPrice)],
    ["Output / 1M", m => fmtUSD(m.outputPrice)],
    ["Cached / 1M", m => fmtUSD(m.cachePrice, 3)],
    ["Context", m => m.contextLabel],
    ["Terminal-Bench 4.1", m => m.terminalBench41 != null ? `${m.terminalBench41}%` : "—"],
    ["FrontierCode 2.0", m => m.frontierCode20 != null ? `${m.frontierCode20}%` : "—"],
  ];

  document.getElementById("compareModalContent").innerHTML = `
    <table class="w-full text-sm border-collapse min-w-[520px]">
      <thead>
        <tr class="border-b border-[var(--divider)]">
          <th class="py-3 pr-4 text-left text-[11px] uppercase tracking-wider t-muted">Item</th>
          ${selected.map(m => `
            <th class="py-3 px-3 text-left">
              <span class="font-bold text-base">${m.name}</span>
              ${renderBrandPill(m.provider, "inline-block mt-1 text-[10px] font-semibold px-2 py-0.5 rounded-full")}
            </th>
          `).join("")}
        </tr>
      </thead>
      <tbody class="divide-y divide-[var(--divider)]">
        ${rows.map(([label, fn]) => `
          <tr>
            <td class="py-2.5 pr-4 text-xs font-medium t-secondary">${label}</td>
            ${selected.map(m => `<td class="py-2.5 px-3 font-mono text-xs">${fn(m)}</td>`).join("")}
          </tr>
        `).join("")}
      </tbody>
    </table>
  `;
  const backdrop = document.getElementById("compareModalBackdrop");
  backdrop.classList.remove("hidden");
  backdrop.classList.add("flex");
  document.body.style.overflow = "hidden";
  requestAnimationFrame(() => backdrop.classList.add("open"));
}

function closeCompareModal() {
  const backdrop = document.getElementById("compareModalBackdrop");
  backdrop.classList.remove("open");
  if (!state.activeModalId) document.body.style.overflow = "";
  setTimeout(() => {
    backdrop.classList.add("hidden");
    backdrop.classList.remove("flex");
  }, 250);
}
