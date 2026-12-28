// Renders the model grid (top 3 large cards + lower compact cards) and pointer glare.

function renderTiles(allFiltered) {
  const container = document.getElementById("tilesContainer");
  const showMoreTile = shouldLimitVisible() && allFiltered.length > INITIAL_VISIBLE_MODELS;
  const models = showMoreTile ? allFiltered.slice(0, INITIAL_VISIBLE_MODELS) : allFiltered;
  const remainingCount = allFiltered.length - models.length;

  const badge = document.getElementById("tileCountBadge");
  badge.textContent = showMoreTile
    ? `${models.length} of ${allFiltered.length} models`
    : `${allFiltered.length} model${allFiltered.length === 1 ? "" : "s"}`;

  const collapseBtn = document.getElementById("toggleExpandBtn");
  const canCollapse = state.showAllModels && state.provider === "All" && !state.search.trim() && allFiltered.length > INITIAL_VISIBLE_MODELS;
  if (collapseBtn) {
    collapseBtn.classList.toggle("hidden", !canCollapse);
  }

  if (!models.length) {
    container.innerHTML = `<div class="lg-surface rounded-[28px] p-12 text-center text-sm t-muted">No models match your search. Clear the box or pick another lab.</div>`;
    return;
  }

  const heroModels = models.slice(0, 3);
  const restModels = models.slice(3);

  const renderHeroTile = (m, idx) => {
    const accentHex = getBrandColor(m.provider);
    const brandGlow = getBrandGlow(m.provider);
    const medal = RANK_MEDALS[idx] || { label: `#${idx + 1}`, cls: "lg-sub" };
    const selected = state.selectedIds.has(m.id);
    const valueText = m.costPerTask != null ? `${(m.aaIndex / m.costPerTask).toFixed(1)} pts/$` : null;

    return `
      <article
        class="lg-surface lg-tile lg-tile-hero rounded-[32px] p-6 flex flex-col justify-between gap-5 min-h-[296px]"
        data-model-id="${m.id}"
        tabindex="0"
        role="button"
        aria-label="Open ${m.name} details"
      >
        <div class="tile-glow" style="background:${brandGlow}"></div>

        <!-- Top Row: Rank + Provider + Compare Toggle -->
        <div class="relative z-10 flex items-center justify-between gap-2">
          <div class="flex items-center gap-2 min-w-0 flex-wrap">
            <span class="text-[11px] font-bold px-2.5 py-1 rounded-full border backdrop-blur-md ${medal.cls}">${medal.label}</span>
            ${renderBrandPill(m.provider, "text-[11px] font-semibold px-2.5 py-1 rounded-full")}
          </div>
          <button
            type="button"
            data-compare-id="${m.id}"
            class="tile-compare-btn shrink-0 px-2.5 py-1 rounded-full text-[11px] font-semibold transition ${selected ? 'lg-pill-active' : 'lg-pill'}"
            title="Pick up to 3 models to compare"
          >
            ${selected ? 'Added' : 'Compare'}
          </button>
        </div>

        <!-- Center: Title + Release Date + Score Ring -->
        <div class="relative z-10 flex items-center justify-between gap-4">
          <div class="min-w-0 flex-1">
            <div class="flex items-baseline gap-2 flex-wrap">
              <h3 class="text-xl sm:text-[22px] font-extrabold tracking-tight leading-tight">${m.name}</h3>
              <span class="text-[10px] font-mono px-2 py-0.5 rounded-full lg-sub t-muted">${m.effort}</span>
            </div>
            <div class="text-[11px] font-mono t-muted mt-1">Released ${fmtDate(m.releaseDate)}</div>
            <p class="text-xs t-secondary mt-2 leading-relaxed line-clamp-3">${m.highlight}</p>
          </div>
          ${buildScoreRingSVG(m.aaIndex, accentHex, 31, 6, 78)}
        </div>

        <!-- Sub Metrics -->
        <div class="relative z-10 grid grid-cols-3 gap-2">
          <div class="lg-sub rounded-2xl px-2.5 py-2 text-center">
            <div class="text-[10px] t-muted">Cost</div>
            <div class="font-mono font-bold text-xs sm:text-sm mt-0.5">${fmtUSD(m.costPerTask)}</div>
          </div>
          <div class="lg-sub rounded-2xl px-2.5 py-2 text-center">
            <div class="text-[10px] t-muted">Agent</div>
            <div class="font-mono font-bold text-xs sm:text-sm mt-0.5">${m.agentArena != null ? fmtNum(m.agentArena) : '—'}</div>
          </div>
          <div class="lg-sub rounded-2xl px-2.5 py-2 text-center">
            <div class="text-[10px] t-muted">Time</div>
            <div class="font-mono font-bold text-xs sm:text-sm mt-0.5">${m.timeMin != null ? `${m.timeMin.toFixed(1)}m` : '—'}</div>
          </div>
        </div>

        <!-- Footer -->
        <div class="relative z-10 flex items-center justify-between text-[11px] pt-1 border-t border-[var(--divider)]">
          <span class="font-mono t-secondary">
            ${fmtUSD(m.inputPrice)}/${fmtUSD(m.outputPrice)} <span class="t-muted">/1M &middot; ${m.contextLabel}</span>
          </span>
          <span class="font-semibold flex items-center gap-1" style="color:${accentHex}">
            ${valueText ? `${valueText} &middot; ` : ''}Specs
            <svg class="w-3 h-3" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M4.5 19.5l15-15m0 0H8.25m11.25 0v11.25" />
            </svg>
          </span>
        </div>
      </article>
    `;
  };

  const renderCompactTile = (m, idx) => {
    const accentHex = getBrandColor(m.provider);
    const brandGlow = getBrandGlow(m.provider);
    const selected = state.selectedIds.has(m.id);
    const pct = Math.max(10, Math.min(100, Math.round(((m.aaIndex - 20) / 50) * 100)));

    return `
      <article
        class="lower-tile-item lg-surface lg-tile rounded-[26px] p-4 sm:p-5 flex flex-col justify-between gap-3.5 min-h-[224px]"
        data-model-id="${m.id}"
        tabindex="0"
        role="button"
        aria-label="Open ${m.name} details"
      >
        <div class="tile-glow" style="background:${brandGlow}"></div>

        <!-- Header -->
        <div class="relative z-10 flex items-center justify-between gap-2">
          <div class="flex items-center gap-1.5">
            <span class="text-[11px] font-mono font-bold px-2 py-0.5 rounded-full lg-sub">#${idx + 1}</span>
            ${renderBrandPill(m.provider, "text-[10px] font-semibold px-2 py-0.5 rounded-full")}
          </div>
          <button
            type="button"
            data-compare-id="${m.id}"
            class="tile-compare-btn h-7 w-7 rounded-full flex items-center justify-center text-xs font-bold transition ${selected ? 'lg-pill-active' : 'lg-pill'}"
            title="${selected ? 'Remove from comparison' : 'Add to comparison (max 3)'}"
            aria-label="Toggle compare for ${m.name}"
          >
            ${selected ? '✓' : '+'}
          </button>
        </div>

        <!-- Model Title + Release Date + Score Meter -->
        <div class="relative z-10">
          <div class="flex items-baseline justify-between gap-2">
            <h3 class="text-base font-bold tracking-tight truncate">${m.name}</h3>
            <span class="font-mono font-extrabold text-xl shrink-0" style="color:${accentHex}">${m.aaIndex}</span>
          </div>
          <div class="flex items-center justify-between gap-2 mt-0.5 text-[10px] font-mono t-muted">
            <span>${fmtDate(m.releaseDate)}</span>
            <span>${m.effort}</span>
          </div>
          <div class="flex items-center gap-2 mt-2">
            <div class="flex-1 h-1.5 rounded-full overflow-hidden" style="background:var(--track-bg)">
              <div class="h-full rounded-full" style="width:${pct}%; background:${accentHex}; box-shadow:0 0 8px ${accentHex}88"></div>
            </div>
          </div>
        </div>

        <!-- Compact 2x2 Sub-metrics -->
        <div class="relative z-10 grid grid-cols-2 gap-1.5 text-[11px]">
          <div class="lg-sub rounded-xl px-2.5 py-1.5 flex justify-between items-center">
            <span class="t-muted">Cost</span>
            <span class="font-mono font-semibold">${fmtUSD(m.costPerTask)}</span>
          </div>
          <div class="lg-sub rounded-xl px-2.5 py-1.5 flex justify-between items-center">
            <span class="t-muted">Time</span>
            <span class="font-mono font-semibold">${m.timeMin != null ? `${m.timeMin.toFixed(1)}m` : '—'}</span>
          </div>
          <div class="lg-sub rounded-xl px-2.5 py-1.5 flex justify-between items-center">
            <span class="t-muted">TTFT</span>
            <span class="font-mono font-semibold">${m.ttftSec != null ? `${m.ttftSec.toFixed(0)}s` : '—'}</span>
          </div>
          <div class="lg-sub rounded-xl px-2.5 py-1.5 flex justify-between items-center">
            <span class="t-muted">Agent</span>
            <span class="font-mono font-semibold">${m.agentArena != null ? fmtNum(m.agentArena) : '—'}</span>
          </div>
        </div>

        <!-- Footer -->
        <div class="relative z-10 flex items-center justify-between text-[11px] pt-1 border-t border-[var(--divider)]">
          <span class="font-mono t-muted truncate">
            ${fmtUSD(m.inputPrice)}/${fmtUSD(m.outputPrice)} &middot; ${m.contextLabel}
            ${m.longContextThreshold ? '<span class="text-neutral-950 dark:text-white font-bold ml-0.5">*</span>' : ''}
          </span>
          <span class="font-semibold shrink-0 ml-2 t-secondary flex items-center gap-0.5">
            Specs
            <svg class="w-3 h-3" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
            </svg>
          </span>
        </div>
      </article>
    `;
  };

  const heroGridClass =
    heroModels.length === 1 ? "grid grid-cols-1 max-w-xl mx-auto gap-5" :
      heroModels.length === 2 ? "grid grid-cols-1 md:grid-cols-2 gap-5" :
        "grid grid-cols-1 md:grid-cols-3 gap-5";

  const renderMoreTile = () => `
    <article
      id="expandMoreTile"
      class="lower-tile-item lg-surface lg-tile rounded-[26px] p-5 flex flex-col items-center justify-center gap-3 min-h-[224px] text-center border border-dashed border-[var(--divider)]"
      tabindex="0"
      role="button"
      aria-label="Show ${remainingCount} more models"
    >
      <div class="h-12 w-12 rounded-full lg-sub flex items-center justify-center">
        <svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
        </svg>
      </div>
      <div>
        <h3 class="text-base font-bold tracking-tight">More</h3>
        <p class="text-xs t-muted mt-1">Show ${remainingCount} more (${allFiltered.length} total)</p>
      </div>
    </article>
  `;

  const renderShowLessTile = () => `
    <article
      id="collapseLessTile"
      class="lower-tile-item lg-surface lg-tile rounded-[26px] p-5 flex flex-col items-center justify-center gap-3 min-h-[224px] text-center border border-dashed border-[var(--divider)]"
      tabindex="0"
      role="button"
      aria-label="Show less and return to top 10 models"
    >
      <div class="h-12 w-12 rounded-full lg-sub flex items-center justify-center">
        <svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M5 12h14" />
        </svg>
      </div>
      <div>
        <h3 class="text-base font-bold tracking-tight">Show less</h3>
        <p class="text-xs t-muted mt-1">Back to top ${INITIAL_VISIBLE_MODELS}</p>
      </div>
    </article>
  `;

  container.innerHTML = `
    <div class="${heroGridClass}">
      ${heroModels.map((m, idx) => renderHeroTile(m, idx)).join("")}
    </div>
    ${(restModels.length || showMoreTile || canCollapse) ? `
      <div class="lower-tiles-grid pt-1">
        ${restModels.map((m, idx) => renderCompactTile(m, idx + 3)).join("")}
        ${showMoreTile ? renderMoreTile() : ""}
        ${canCollapse ? renderShowLessTile() : ""}
      </div>
    ` : ""}
  `;

  // Bind model tile click & keyboard open
  container.querySelectorAll(".lg-tile[data-model-id]").forEach(tile => {
    tile.addEventListener("click", () => openModelModal(tile.dataset.modelId));
    tile.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openModelModal(tile.dataset.modelId);
      }
    });
  });

  // Bind "More" expansion tile
  const moreTile = document.getElementById("expandMoreTile");
  if (moreTile) {
    const expandAll = () => {
      state.showAllModels = true;
      renderAll();
    };
    moreTile.addEventListener("click", expandAll);
    moreTile.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        expandAll();
      }
    });
  }

  // Bind "Show less" collapse tile
  const lessTile = document.getElementById("collapseLessTile");
  if (lessTile) {
    lessTile.addEventListener("click", collapseToTop10);
    lessTile.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        collapseToTop10();
      }
    });
  }

  // Bind quick compare pills
  container.querySelectorAll(".tile-compare-btn").forEach(btn => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleCompareId(btn.dataset.compareId);
    });
  });
}

function initTileGlare() {
  document.getElementById("tilesContainer").addEventListener("pointermove", (e) => {
    const tile = e.target.closest(".lg-tile");
    if (!tile) return;
    const rect = tile.getBoundingClientRect();
    tile.style.setProperty("--mx", `${((e.clientX - rect.left) / rect.width) * 100}%`);
    tile.style.setProperty("--my", `${((e.clientY - rect.top) / rect.height) * 100}%`);
  });
}
