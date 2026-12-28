// CSV download helper for the currently filtered models.

function exportCSV() {
  const rows = getFilteredAndSorted();
  const headers = ["Name", "Release_Date", "Effort", "Lab", "AA_Score", "Agent_Arena", "Text_Arena", "Cost_Per_Task_USD", "Time_Min", "TTFT_Sec", "Input_USD_1M", "Output_USD_1M", "Cache_USD_1M", "Context", "Release_URL", "Docs_URL"];
  const csv = [
    headers.join(","),
    ...rows.map(m => [
      `"${m.name}"`, m.releaseDate, m.effort, m.provider, m.aaIndex, m.agentArena ?? "", m.textArena ?? "",
      m.costPerTask, m.timeMin, m.ttftSec, m.inputPrice, m.outputPrice, m.cachePrice, m.contextLabel,
      `"${m.releaseUrl}"`, `"${m.docsUrl}"`
    ].join(","))
  ].join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "ai-models-top-25-dec-2026.csv";
  a.click();
  URL.revokeObjectURL(url);
}
