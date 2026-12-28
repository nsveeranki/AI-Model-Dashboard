// App entry point: renders everything and binds UI events.

function renderAll() {
  const filtered = getFilteredAndSorted();
  renderKPIs(filtered);
  renderTiles(filtered);
  renderCharts(filtered);
  renderEstimator(filtered);
}

function initTheme() {
  try {
    if (localStorage.getItem(THEME_STORAGE_KEY) === "light") {
      document.documentElement.classList.remove("dark");
    }
  } catch { }
}

function bindEvents() {
  // Lab filter pills
  document.querySelectorAll(".provider-chip").forEach(btn => {
    btn.addEventListener("click", () => {
      state.provider = btn.dataset.provider;
      document.querySelectorAll(".provider-chip").forEach(b => {
        const active = b.dataset.provider === state.provider;
        b.className = active
          ? "provider-chip relative z-10 px-4 py-1.5 rounded-full text-xs font-semibold lg-pill-active transition"
          : "provider-chip relative z-10 px-3.5 py-1.5 rounded-full text-xs font-semibold t-secondary hover:text-current transition";
      });
      renderAll();
    });
  });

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
    renderCharts(getFilteredAndSorted());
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
      renderCharts(getFilteredAndSorted());
    });
  });

  // Monthly cost calculator sliders and presets
  ["reqSlider", "inSlider", "outSlider", "cacheSlider"].forEach(id => {
    document.getElementById(id).addEventListener("input", () => renderEstimator(getFilteredAndSorted()));
  });

  document.querySelectorAll(".preset-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const [r, i, o, c] = ESTIMATOR_PRESETS[btn.dataset.preset];
      document.getElementById("reqSlider").value = r;
      document.getElementById("inSlider").value = i;
      document.getElementById("outSlider").value = o;
      document.getElementById("cacheSlider").value = c;
      renderEstimator(getFilteredAndSorted());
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
      const list = getFilteredAndSorted();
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
