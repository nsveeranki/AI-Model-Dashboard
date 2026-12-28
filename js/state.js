// Shared UI state and Chart.js instances.

const state = {
  provider: "All",
  search: "",
  sort: "aaIndex_desc",
  scatterScale: "logarithmic",
  barMetric: "aaIndex",
  selectedIds: new Set(),
  activeModalId: null,
  historyIndexByModel: {},
  showAllModels: false
};

let scatterChartInstance = null;
let barChartInstance = null;
