// Chart.js score-vs-cost scatter plot and rankings bar chart.

function renderCharts(models) {
  const dark = isDark();
  const gridColor = dark ? "rgba(255, 255, 255, 0.11)" : "rgba(0, 0, 0, 0.10)";
  const tickColor = dark ? "rgba(220, 220, 220, 0.85)" : "#404040";

  if (scatterChartInstance) scatterChartInstance.destroy();
  const frontier = computePareto(models);
  const activeProviders = [...new Set(models.filter(m => m.costPerTask != null).map(m => m.provider))];
  const datasets = activeProviders.map(prov => ({
    label: prov,
    data: models.filter(m => m.provider === prov && m.costPerTask != null).map(m => ({ x: m.costPerTask, y: m.aaIndex, model: m })),
    backgroundColor: getBrandColor(prov) + "ee",
    borderColor: dark ? "rgba(255, 255, 255, 0.72)" : "#ffffff",
    borderWidth: 2,
    pointRadius: 8,
    pointHoverRadius: 11
  }));

  if (frontier.length > 1) {
    datasets.push({
      label: "Best for price",
      type: "line",
      data: frontier.map(m => ({ x: m.costPerTask, y: m.aaIndex, model: m })),
      borderColor: dark ? "rgba(255, 255, 255, 0.85)" : "rgba(17, 17, 17, 0.85)",
      borderWidth: 2,
      borderDash: [5, 5],
      pointRadius: 0,
      fill: false,
      tension: 0.15,
      order: 10
    });
  }

  scatterChartInstance = new Chart(document.getElementById("scatterChart"), {
    type: "scatter",
    data: { datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "nearest", intersect: false },
      onClick: (_e, elements) => {
        if (!elements.length) return;
        const el = elements[0];
        const pt = scatterChartInstance.data.datasets[el.datasetIndex].data[el.index];
        if (pt && pt.model) openModelModal(pt.model.id);
      },
      plugins: {
        legend: {
          position: "bottom",
          labels: { color: tickColor, boxWidth: 10, usePointStyle: true, font: { size: 11 } }
        },
        tooltip: {
          backgroundColor: dark ? "rgba(18, 18, 18, 0.96)" : "rgba(10, 10, 10, 0.94)",
          borderColor: "rgba(255, 255, 255, 0.25)",
          borderWidth: 1,
          cornerRadius: 12,
          padding: 10,
          callbacks: {
            title: (items) => {
              const m = items[0]?.raw?.model;
              return m ? `${m.name} (${m.effort})` : "";
            },
            label: (ctx) => {
              const m = ctx.raw?.model;
              if (!m) return "";
              return [
                `Lab: ${m.provider}`,
                `AA score: ${m.aaIndex}`,
                `Cost / task: ${fmtUSD(m.costPerTask)}`,
                `Time / task: ${m.timeMin != null ? `${m.timeMin.toFixed(1)} min` : "—"}`,
                `Price: ${fmtUSD(m.inputPrice)}/${fmtUSD(m.outputPrice)} per 1M`
              ];
            }
          }
        }
      },
      scales: {
        x: {
          type: state.scatterScale,
          title: { display: true, text: `Cost per task (USD, ${state.scatterScale === "logarithmic" ? "log" : "linear"})`, color: tickColor, font: { size: 11 } },
          min: state.scatterScale === "logarithmic" ? 0.1 : 0,
          grid: { color: gridColor },
          ticks: { color: tickColor, callback: (val) => "$" + val }
        },
        y: {
          title: { display: true, text: "AA score", color: tickColor, font: { size: 11 } },
          suggestedMin: models.length ? Math.min(...models.map(m => m.aaIndex), 44) - 4 : 0,
          suggestedMax: 68,
          grid: { color: gridColor },
          ticks: { color: tickColor }
        }
      }
    }
  });

  if (barChartInstance) barChartInstance.destroy();
  const meta = BAR_METRIC_META[state.barMetric];
  document.getElementById("barSubtitle").textContent = meta.label;

  const barModels = models
    .filter(m => m[state.barMetric] != null)
    .sort((a, b) => meta.asc ? a[state.barMetric] - b[state.barMetric] : b[state.barMetric] - a[state.barMetric]);

  barChartInstance = new Chart(document.getElementById("barChart"), {
    type: "bar",
    data: {
      labels: barModels.map(m => m.name.replace("Gemini 4 ", "G4 ").replace("Claude ", "C. ")),
      datasets: [{
        data: barModels.map(m => m[state.barMetric]),
        backgroundColor: barModels.map(m => getBrandColor(m.provider) + "d8"),
        borderColor: barModels.map(m => dark ? "rgba(255, 255, 255, 0.36)" : "rgba(0, 0, 0, 0.22)"),
        borderWidth: 1,
        borderRadius: 8,
        barThickness: barModels.length > 14 ? 12 : 18
      }]
    },
    options: {
      indexAxis: "y",
      responsive: true,
      maintainAspectRatio: false,
      onClick: (_e, elements) => {
        if (!elements.length) return;
        const m = barModels[elements[0].index];
        if (m) openModelModal(m.id);
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: dark ? "rgba(18, 18, 18, 0.96)" : "rgba(10, 10, 10, 0.94)",
          borderColor: "rgba(255, 255, 255, 0.25)",
          borderWidth: 1,
          cornerRadius: 12,
          callbacks: {
            title: (items) => barModels[items[0].dataIndex]?.name || "",
            label: (ctx) => meta.fmt(ctx.parsed.x)
          }
        }
      },
      scales: {
        x: {
          grid: { color: gridColor },
          ticks: { color: tickColor, font: { size: 10 } },
          suggestedMin: state.barMetric === "textArena" ? 1460 : (state.barMetric === "agentArena" ? 1200 : 0)
        },
        y: {
          grid: { display: false },
          ticks: { color: tickColor, font: { size: 11 } }
        }
      }
    }
  });
}
