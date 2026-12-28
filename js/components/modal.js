// Model details popup with pricing, ranks, official links, and 10+ version history compare.

function openModelModal(id) {
  const m = MODELS_DATA.find(x => x.id === id);
  if (!m) return;

  const list = getVisibleModels(getFilteredAndSorted());
  const idxInList = list.findIndex(x => x.id === id);
  const navList = idxInList !== -1 ? list : MODELS_DATA;
  const navIdx = navList.findIndex(x => x.id === id);

  state.activeModalId = id;
  const ranks = getFieldRanks(m);
  const selected = state.selectedIds.has(m.id);
  const estParams = getEstimatorParams();
  const est = calcMonthlyCost(m, estParams);
  const overallRank = ranks.aa;

  const accentHex = getBrandColor(m.provider);
  const brandGlow = getBrandGlow(m.provider);
  const rankBarRow = (label, rankObj, valueText) => {
    if (rankObj.rank == null) {
      return `
        <div class="space-y-1">
          <div class="flex items-center justify-between text-[11px]">
            <span class="t-secondary font-medium">${label}</span>
            <span class="font-mono t-muted">—</span>
          </div>
          <div class="w-full h-1.5 rounded-full overflow-hidden" style="background:var(--track-bg)"></div>
        </div>
      `;
    }
    const pct = Math.round(((rankObj.total - rankObj.rank + 1) / rankObj.total) * 100);
    return `
      <div class="space-y-1">
        <div class="flex items-center justify-between text-[11px]">
          <span class="t-secondary font-medium">${label}</span>
          <span class="font-mono"><strong style="color:${accentHex}">#${rankObj.rank}</strong><span class="t-muted">/${rankObj.total} &middot; ${valueText}</span></span>
        </div>
        <div class="w-full h-1.5 rounded-full overflow-hidden" style="background:var(--track-bg)">
          <div class="h-full rounded-full transition-all duration-500" style="width:${pct}%; background:${accentHex}"></div>
        </div>
      </div>
    `;
  };

  const priors = getPriorVersions(m);
  const savedIdx = state.historyIndexByModel[m.id];
  const activeHistIdx = (savedIdx != null && savedIdx >= 0 && savedIdx < priors.length) ? savedIdx : 0;

  const buildHistoryDiffHTML = (histIdx) => {
    const old = priors[histIdx];
    if (!old) return `<p class="text-xs t-muted">No older releases on file.</p>`;
    return `
      <div class="overflow-x-auto">
        <table class="w-full text-xs border-collapse min-w-[460px]">
          <thead>
            <tr class="border-b border-[var(--divider)] t-muted text-[10px] uppercase tracking-wider">
              <th class="py-2 pr-3 text-left">Field</th>
              <th class="py-2 px-3 text-left">${m.name}</th>
              <th class="py-2 px-3 text-left">${old.name}</th>
              <th class="py-2 pl-3 text-left">Diff</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-[var(--divider)] font-mono">
            <tr>
              <td class="py-2 pr-3 font-sans t-secondary">Released</td>
              <td class="py-2 px-3">${fmtDate(m.releaseDate)}</td>
              <td class="py-2 px-3">${fmtDate(old.date)}</td>
              <td class="py-2 pl-3 font-sans font-semibold" style="color:${accentHex}">${fmtDateGap(m.releaseDate, old.date)}</td>
            </tr>
            <tr>
              <td class="py-2 pr-3 font-sans t-secondary">Input / 1M</td>
              <td class="py-2 px-3">${fmtUSD(m.inputPrice)}</td>
              <td class="py-2 px-3">${fmtUSD(old.inputPrice)}</td>
              <td class="py-2 pl-3 font-sans t-secondary">${fmtPriceDiff(m.inputPrice, old.inputPrice)}</td>
            </tr>
            <tr>
              <td class="py-2 pr-3 font-sans t-secondary">Output / 1M</td>
              <td class="py-2 px-3">${fmtUSD(m.outputPrice)}</td>
              <td class="py-2 px-3">${fmtUSD(old.outputPrice)}</td>
              <td class="py-2 pl-3 font-sans t-secondary">${fmtPriceDiff(m.outputPrice, old.outputPrice)}</td>
            </tr>
            <tr>
              <td class="py-2 pr-3 font-sans t-secondary">Context</td>
              <td class="py-2 px-3">${m.contextLabel}</td>
              <td class="py-2 px-3">${old.contextLabel}</td>
              <td class="py-2 pl-3 font-sans t-secondary">${fmtCtxDiff(m.contextTokens, old.contextTokens)}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="text-[11px] t-muted mt-2.5">${old.name}: ${old.note}</p>
    `;
  };

  const win = document.getElementById("modelModalWindow");
  win.innerHTML = `
    <!-- Ambient inner color pool -->
    <div class="pointer-events-none absolute -top-24 -right-20 w-80 h-80 rounded-full blur-[90px] opacity-30" style="background:${brandGlow}"></div>
    <div class="pointer-events-none absolute -bottom-24 -left-16 w-64 h-64 rounded-full blur-[85px] opacity-20" style="background:radial-gradient(circle, rgba(160, 160, 160, 0.45), transparent 75%)"></div>

    <!-- Window header -->
    <div class="relative z-10 flex items-center justify-between gap-3 px-5 sm:px-6 py-4 border-b border-[var(--divider)] shrink-0">
      <span class="text-xs font-medium t-muted truncate">Model details &middot; ${navIdx + 1} / ${navList.length}</span>
      <div class="flex items-center gap-2 shrink-0">
        <button id="modalCompareBtn" class="px-3 py-1.5 rounded-full text-xs font-semibold transition ${selected ? 'lg-pill-active' : 'lg-pill'}">
          ${selected ? 'Added' : 'Compare'}
        </button>
        <button id="closeModalBtn" aria-label="Close window" class="h-8 w-8 rounded-full lg-pill flex items-center justify-center">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>

    <!-- Scrollable Window Content -->
    <div class="relative z-10 overflow-y-auto p-5 sm:p-7 space-y-6">
      <!-- Hero Row -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div class="space-y-2.5 min-w-0">
          <div class="flex flex-wrap items-center gap-2">
            ${renderBrandPill(m.provider, "text-[11px] font-bold px-2.5 py-0.5 rounded-full")}
            <span class="text-[11px] font-mono font-semibold px-2.5 py-0.5 rounded-full lg-sub">Rank #${overallRank.rank}</span>
            <span class="text-[11px] font-mono px-2.5 py-0.5 rounded-full lg-sub t-secondary">${fmtDate(m.releaseDate)}</span>
            <span class="text-[11px] font-mono px-2.5 py-0.5 rounded-full lg-sub t-secondary">${m.effort}</span>
          </div>
          <h2 id="modalModelTitle" class="text-2xl sm:text-3xl font-extrabold tracking-tight">${m.name}</h2>
          <div class="flex flex-wrap items-center gap-2">
            <button id="copyApiIdBtn" data-api-id="${m.apiId}" class="inline-flex items-center gap-2 px-3 py-1.5 rounded-full lg-pill text-xs font-mono">
              <span class="t-muted">ID</span>
              <span class="font-semibold">${m.apiId}</span>
              <span id="copyIconWrap" class="t-muted">
                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M15.666 3.888A2.25 2.25 0 0 0 13.5 2.25h-3c-1.03 0-1.9.693-2.166 1.638m7.332 0c.055.194.084.4.084.612v0a.75.75 0 0 1-.75.75H9a.75.75 0 0 1-.75-.75v0c0-.212.03-.418.084-.612m7.332 0c.646.049 1.288.11 1.927.184 1.1.128 1.907 1.077 1.907 2.185V19.5a2.25 2.25 0 0 1-2.25 2.25H6.75A2.25 2.25 0 0 1 4.5 19.5V6.257c0-1.108.806-2.057 1.907-2.185a48.208 48.208 0 0 1 1.927-.184" />
                </svg>
              </span>
            </button>
            <a href="${m.releaseUrl}" target="_blank" rel="noopener noreferrer"
              class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full lg-pill text-xs font-semibold">
              Release page
              <svg class="w-3 h-3 t-muted" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M13.5 6H5.25A2.25 2.25 0 0 0 3 8.25v10.5A2.25 2.25 0 0 0 5.25 21h10.5A2.25 2.25 0 0 0 18 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
              </svg>
            </a>
            <a href="${m.docsUrl}" target="_blank" rel="noopener noreferrer"
              class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full lg-pill text-xs font-semibold">
              Docs
              <svg class="w-3 h-3 t-muted" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M13.5 6H5.25A2.25 2.25 0 0 0 3 8.25v10.5A2.25 2.25 0 0 0 5.25 21h10.5A2.25 2.25 0 0 0 18 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
              </svg>
            </a>
          </div>
        </div>
        <div class="flex items-center gap-4 shrink-0 lg-sub rounded-3xl p-3.5 pr-5 self-start sm:self-center">
          ${buildScoreRingSVG(m.aaIndex, accentHex, 38, 7, 94)}
          <div class="space-y-1">
            <div class="text-[11px] font-medium t-muted">AA score</div>
            <div class="text-sm font-bold font-mono">${m.costPerTask != null ? `${(m.aaIndex / m.costPerTask).toFixed(1)} pts / $` : "—"}</div>
            <div class="text-[11px] t-secondary">${ranks.value.rank != null ? `Value #${ranks.value.rank}` : "No task cost"}</div>
          </div>
        </div>
      </div>

      <!-- Notes -->
      <div class="lg-sub rounded-2xl p-4 text-sm leading-relaxed t-secondary">
        ${m.highlight}
      </div>

      <!-- Key Specs Grid -->
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
        ${[
      ["Agent Arena", m.agentArena != null ? fmtNum(m.agentArena) : "—", m.agentArenaNote || "Unranked"],
      ["Text Arena", m.textArena != null ? fmtNum(m.textArena) : "—", m.textArena != null ? "Public board" : "Unranked"],
      ["Cost / task", fmtUSD(m.costPerTask), ranks.cost.rank != null ? `#${ranks.cost.rank} of ${ranks.cost.total}` : "Not reported"],
      ["Time / task", m.timeMin != null ? `${m.timeMin.toFixed(1)} min` : "—", ranks.speed.rank != null ? `#${ranks.speed.rank} of ${ranks.speed.total}` : "Not reported"],
      ["First token", m.ttftSec != null ? `${m.ttftSec.toFixed(2)} s` : "—", ranks.ttft.rank != null ? `#${ranks.ttft.rank} of ${ranks.ttft.total}` : "Not reported"],
      ["Context", m.contextLabel, `${fmtNum(m.contextTokens)} tok`],
      ["Max output", m.maxOutputLabel, "Max response"],
      ["Monthly est.", est.monthly != null ? fmtUSD(est.monthly, est.monthly >= 100 ? 0 : 2) : "—", est.monthly == null ? "No API rate" : (est.useLong ? "Long-context rate" : "From calculator")]
    ].map(([label, val, sub]) => `
          <div class="lg-sub rounded-2xl p-3.5">
            <div class="text-[10px] uppercase tracking-wider t-muted">${label}</div>
            <div class="text-base font-mono font-extrabold mt-1">${val}</div>
            <div class="text-[10px] t-muted mt-0.5 truncate">${sub}</div>
          </div>
        `).join("")}
      </div>

      <!-- Two-column Details: Ranks + Pricing -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div class="lg-sub rounded-3xl p-4 sm:p-5 space-y-3.5">
          <h4 class="text-xs font-bold uppercase tracking-wider t-muted">Rank in this list</h4>
          ${rankBarRow("AA score", ranks.aa, `${m.aaIndex}/100`)}
          ${rankBarRow("Value (pts / $)", ranks.value, m.costPerTask != null ? `${(m.aaIndex / m.costPerTask).toFixed(1)} pts/$` : "—")}
          ${rankBarRow("Cost per task", ranks.cost, fmtUSD(m.costPerTask))}
          ${rankBarRow("Task time", ranks.speed, m.timeMin != null ? `${m.timeMin.toFixed(1)}m` : "—")}
          ${rankBarRow("First token", ranks.ttft, m.ttftSec != null ? `${m.ttftSec.toFixed(1)}s` : "—")}
        </div>

        <div class="lg-sub rounded-3xl p-4 sm:p-5 space-y-3">
          <h4 class="text-xs font-bold uppercase tracking-wider t-muted">Pricing (per 1M tokens)</h4>
          <div class="divide-y divide-[var(--divider)] text-sm">
            <div class="flex justify-between py-2.5"><span class="t-secondary">Input</span><span class="font-mono font-bold">${fmtUSD(m.inputPrice)}</span></div>
            <div class="flex justify-between py-2.5"><span class="t-secondary">Cached input</span><span class="font-mono font-bold">${fmtUSD(m.cachePrice, 3)}</span></div>
            <div class="flex justify-between py-2.5"><span class="t-secondary">Output</span><span class="font-mono font-bold">${fmtUSD(m.outputPrice)}</span></div>
            ${m.longContextThreshold && m.longInputPrice != null ? `
              <div class="flex justify-between items-center py-2.5 text-xs text-neutral-900 dark:text-neutral-100 font-semibold">
                <span>Over ${fmtNum(m.longContextThreshold)} input</span>
                <span class="font-mono font-bold">${fmtUSD(m.longInputPrice)} / ${fmtUSD(m.longOutputPrice)}</span>
              </div>
            ` : `
              <div class="flex justify-between items-center py-2.5 text-xs t-muted">
                <span>Long context</span>
                <span class="font-mono">${m.longContextThreshold ? `Tiered above ${fmtNum(m.longContextThreshold)}` : "Same rate"}</span>
              </div>
            `}
          </div>
          <p class="text-[10px] t-muted leading-relaxed pt-1">
            ${est.perReq != null
      ? `With your calculator settings (${fmtNum(estParams.req)} req/mo, ${fmtNum(estParams.inTok)} in / ${fmtNum(estParams.outTok)} out, ${estParams.cachePct}% cached): <strong class="font-mono text-current">${fmtUSD(est.perReq, 4)}/req</strong>.`
      : `Token pricing isn't listed for this model.`}
          </p>
        </div>
      </div>

      <!-- Compare with Older Releases -->
      <div class="lg-sub rounded-3xl p-4 sm:p-5 space-y-3.5">
        <div>
          <h4 class="text-xs font-bold uppercase tracking-wider t-muted">Compare with older release</h4>
          <p class="text-[11px] t-muted mt-0.5">
            ${priors.length ? `${priors.length} earlier ${m.provider} release${priors.length === 1 ? "" : "s"} available` : `No earlier ${m.provider} releases on file`}
          </p>
        </div>

        ${priors.length ? `
          <select id="historyVersionSelect" class="w-full lg-pill lg-select px-3.5 py-2 rounded-full text-xs font-medium focus:outline-none focus:ring-2 focus:ring-neutral-500/60 cursor-pointer">
            ${priors.map((v, i) => `
              <option value="${i}" ${i === activeHistIdx ? 'selected' : ''}>
                ${v.name} (${fmtDate(v.date)})
              </option>
            `).join("")}
          </select>

          <div id="historyDiffPanel">
            ${buildHistoryDiffHTML(activeHistIdx)}
          </div>
        ` : ""}
      </div>

      ${(m.terminalBench41 != null || m.frontierCode20 != null) ? `
        <div class="lg-sub rounded-3xl p-4 sm:p-5 space-y-3">
          <h4 class="text-xs font-bold uppercase tracking-wider t-muted">Coding benchmarks</h4>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            ${m.terminalBench41 != null ? `
              <div class="space-y-1.5">
                <div class="flex justify-between text-xs"><span class="t-secondary font-medium">Terminal-Bench 4.1</span><span class="font-mono font-bold">${m.terminalBench41.toFixed(1)}%</span></div>
                <div class="w-full h-2 rounded-full overflow-hidden" style="background:var(--track-bg)">
                  <div class="h-full rounded-full" style="width:${m.terminalBench41}%; background:${accentHex}"></div>
                </div>
              </div>
            ` : ''}
            ${m.frontierCode20 != null ? `
              <div class="space-y-1.5">
                <div class="flex justify-between text-xs"><span class="t-secondary font-medium">FrontierCode 2.0</span><span class="font-mono font-bold">${m.frontierCode20.toFixed(1)}%</span></div>
                <div class="w-full h-2 rounded-full overflow-hidden" style="background:var(--track-bg)">
                  <div class="h-full rounded-full" style="width:${m.frontierCode20}%; background:${accentHex}"></div>
                </div>
              </div>
            ` : ''}
          </div>
        </div>
      ` : ''}
    </div>
  `;

  const backdrop = document.getElementById("modelModalBackdrop");
  backdrop.classList.remove("hidden");
  backdrop.classList.add("flex");
  document.body.style.overflow = "hidden";
  requestAnimationFrame(() => backdrop.classList.add("open"));

  document.getElementById("closeModalBtn").addEventListener("click", closeModelModal);
  document.getElementById("modalCompareBtn").addEventListener("click", () => toggleCompareId(m.id));

  const histSel = document.getElementById("historyVersionSelect");
  if (histSel) {
    histSel.addEventListener("change", (e) => {
      const clamped = Math.max(0, Math.min(priors.length - 1, Number(e.target.value)));
      state.historyIndexByModel[m.id] = clamped;
      const panel = document.getElementById("historyDiffPanel");
      if (panel) panel.innerHTML = buildHistoryDiffHTML(clamped);
    });
  }

  document.getElementById("copyApiIdBtn").addEventListener("click", async () => {
    const iconWrap = document.getElementById("copyIconWrap");
    try {
      await navigator.clipboard.writeText(m.apiId);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = m.apiId;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    iconWrap.innerHTML = `<span class="text-neutral-950 dark:text-white font-semibold text-[11px]">Copied</span>`;
    setTimeout(() => {
      if (iconWrap) {
        iconWrap.innerHTML = `<svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M15.666 3.888A2.25 2.25 0 0 0 13.5 2.25h-3c-1.03 0-1.9.693-2.166 1.638m7.332 0c.055.194.084.4.084.612v0a.75.75 0 0 1-.75.75H9a.75.75 0 0 1-.75-.75v0c0-.212.03-.418.084-.612m7.332 0c.646.049 1.288.11 1.927.184 1.1.128 1.907 1.077 1.907 2.185V19.5a2.25 2.25 0 0 1-2.25 2.25H6.75A2.25 2.25 0 0 1 4.5 19.5V6.257c0-1.108.806-2.057 1.907-2.185a48.208 48.208 0 0 1 1.927-.184" /></svg>`;
      }
    }, 1400);
  });
}

function closeModelModal() {
  const backdrop = document.getElementById("modelModalBackdrop");
  if (!backdrop.classList.contains("open")) return;
  backdrop.classList.remove("open");
  state.activeModalId = null;
  document.body.style.overflow = "";
  setTimeout(() => {
    if (!state.activeModalId) {
      backdrop.classList.add("hidden");
      backdrop.classList.remove("flex");
    }
  }, 250);
}
