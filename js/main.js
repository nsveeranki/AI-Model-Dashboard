// App entry point: renders everything and binds UI events.

function renderProviderChips() {
  const container = document.getElementById("providerChips");
  const filterBar = document.getElementById("filterBar");
  const searchSortRow = document.getElementById("searchSortRow");
  if (!container) return;

  // Show labs from the full 25 models when expanded, or from the top 10 initially
  const scope = state.showAllModels ? MODELS_DATA : MODELS_DATA.slice(0, INITIAL_VISIBLE_MODELS);
  const providers = [...new Set(scope.map(m => m.provider))];
  if (state.provider !== "All" && !providers.includes(state.provider)) {
    providers.push(state.provider);
  }

  // Switch cleanly between single-row capsule (collapsed) and full-width wrapped bar (expanded)
  const isExpandedBar = providers.length > 5;
  if (filterBar) {
    filterBar.className = isExpandedBar
      ? "flex flex-col gap-3 no-print"
      : "flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 no-print";
  }
  if (searchSortRow) {
    searchSortRow.className = isExpandedBar
      ? "flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5 w-full"
      : "flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full lg:w-auto shrink-0";
  }
  container.className = isExpandedBar
    ? "lg-surface rounded-2xl p-2 flex flex-wrap items-center gap-1.5 w-full"
    : "lg-surface rounded-full p-1.5 inline-flex flex-wrap items-center gap-1 self-start";

  const allActive = state.provider === "All";
  container.innerHTML = [
    `<button data-provider="All" class="provider-chip relative z-10 inline-flex items-center whitespace-nowrap px-3.5 py-1.5 rounded-full text-xs font-semibold ${allActive ? "lg-pill-active" : "t-secondary hover:text-current"} transition">All (${scope.length})</button>`,
    ...providers.map(prov => {
      const active = state.provider === prov;
      const slug = getBrandSlug(prov);
      const ringCls = slug === "openai" || slug === "moonshot" || slug === "spacex"
        ? "ring-1 ring-black/15 dark:ring-white/25"
        : "";
      return `<button data-provider="${prov}" class="provider-chip relative z-10 inline-flex items-center whitespace-nowrap px-3 py-1.5 rounded-full text-xs font-semibold ${active ? "lg-pill-active" : "t-secondary hover:text-current"} transition"><span data-brand="${slug}" class="brand-dot inline-block w-2 h-2 rounded-full mr-1.5 shrink-0 ${ringCls}"></span>${prov}</button>`;
    })
  ].join("");

  container.querySelectorAll(".provider-chip").forEach(btn => {
    btn.addEventListener("click", () => {
      state.provider = btn.dataset.provider;
      renderAll();
    });
  });
}

function renderAll() {
  const filtered = getFilteredAndSorted();
  const visible = getVisibleModels(filtered);
  renderProviderChips();
  renderKPIs(visible);
  renderTiles(filtered);
  renderCharts(visible);
  renderEstimator(visible);
}

function initTheme() {
  try {
    if (localStorage.getItem(THEME_STORAGE_KEY) === "light") {
      document.documentElement.classList.remove("dark");
    }
  } catch { }
}

function collapseToTop10() {
  state.showAllModels = false;
  state.provider = "All";
  renderAll();
  document.getElementById("tilesContainer")?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function bindEvents() {
  // Collapse back to top 10
  const collapseBtn = document.getElementById("toggleExpandBtn");
  if (collapseBtn) {
    collapseBtn.addEventListener("click", collapseToTop10);
  }

  // Search, sort, and chart metric controls
  document.getElementById("searchInput").addEventListener("input", (e) => {
    state.search = e.target.value;
    renderAll();
  });

  document.getElementById("sortSelect").addEventListener("change", (e) => {
    state.sort = e.target.value;
    renderAll();
  });

  document.getElementById("barMetricSelect").addEventListener("change", (e) => {
    state.barMetric = e.target.value;
    renderCharts(getVisibleModels(getFilteredAndSorted()));
  });

  document.querySelectorAll(".scale-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      state.scatterScale = btn.dataset.scale;
      document.querySelectorAll(".scale-btn").forEach(b => {
        const active = b.dataset.scale === state.scatterScale;
        b.className = active
          ? "scale-btn px-3 py-1 text-[11px] font-semibold rounded-full lg-pill-active transition"
          : "scale-btn px-3 py-1 text-[11px] font-semibold rounded-full t-muted transition";
      });
      renderCharts(getVisibleModels(getFilteredAndSorted()));
    });
  });

  // Monthly cost calculator sliders and presets
  ["reqSlider", "inSlider", "outSlider", "cacheSlider"].forEach(id => {
    document.getElementById(id).addEventListener("input", () => renderEstimator(getVisibleModels(getFilteredAndSorted())));
  });

  document.querySelectorAll(".preset-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const [r, i, o, c] = ESTIMATOR_PRESETS[btn.dataset.preset];
      document.getElementById("reqSlider").value = r;
      document.getElementById("inSlider").value = i;
      document.getElementById("outSlider").value = o;
      document.getElementById("cacheSlider").value = c;
      renderEstimator(getVisibleModels(getFilteredAndSorted()));
    });
  });

  // Light / dark toggle
  document.getElementById("themeToggle").addEventListener("click", () => {
    document.documentElement.classList.toggle("dark");
    try {
      localStorage.setItem(THEME_STORAGE_KEY, isDark() ? "dark" : "light");
    } catch { }
    renderAll();
    if (state.activeModalId) openModelModal(state.activeModalId);
  });

  // Modal backdrops and compare bar actions
  document.getElementById("modelModalBackdrop").addEventListener("click", (e) => {
    if (e.target.id === "modelModalBackdrop") closeModelModal();
  });
  document.getElementById("openCompareBtn").addEventListener("click", openCompareModal);
  document.getElementById("closeCompareModal").addEventListener("click", closeCompareModal);
  document.getElementById("compareModalBackdrop").addEventListener("click", (e) => {
    if (e.target.id === "compareModalBackdrop") closeCompareModal();
  });
  document.getElementById("clearCompareBtn").addEventListener("click", () => {
    state.selectedIds.clear();
    updateCompareBar();
    renderTiles(getFilteredAndSorted());
  });

  // CSV download
  document.getElementById("exportCsvBtn").addEventListener("click", exportCSV);

  // Tile pointer glare
  initTileGlare();

  // Keyboard shortcuts: Escape closes popups, Left/Right steps through models
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeModelModal();
      closeCompareModal();
    } else if (state.activeModalId && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
      const list = getVisibleModels(getFilteredAndSorted());
      const navList = list.some(x => x.id === state.activeModalId) ? list : MODELS_DATA;
      const idx = navList.findIndex(x => x.id === state.activeModalId);
      const step = e.key === "ArrowRight" ? 1 : -1;
      openModelModal(navList[(idx + step + navList.length) % navList.length].id);
    }
  });
}

initTheme();
bindEvents();
renderAll();
loadDashboardData().then((result) => {
  if (result.source === "json") {
    renderAll();
  }
});
