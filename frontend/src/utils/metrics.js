export function formatPercent(value, decimals = 2) {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return `${(value * 100).toFixed(decimals)}%`;
}

export function formatScore(value, decimals = 4) {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return Number(value).toFixed(decimals);
}

export function formatDuration(seconds) {
  if (!seconds && seconds !== 0) return "—";
  const mins = Math.floor(seconds / 60);
  const secs = Math.round(seconds % 60);
  return `${mins}m ${secs}s (${seconds.toFixed(1)}s)`;
}

export function formatNumber(num) {
  if (num === null || num === undefined) return "—";
  return Number(num).toLocaleString();
}

export function computeSessionModelMetrics(history, modelKey) {
  if (!history || history.length === 0) {
    return {
      totalRuns: 0,
      labeledCount: 0,
      accuracy: null,
      precision: null,
      recall: null,
      f1: null,
      avgConfidence: null,
      avgLatencyMs: null,
      correctCount: 0,
      confusion: { tp: 0, tn: 0, fp: 0, fn: 0 },
    };
  }

  let confSum = 0;
  let latSum = 0;
  let tp = 0;
  let tn = 0;
  let fp = 0;
  let fn = 0;
  let labeledCount = 0;

  for (const entry of history) {
    const pred = entry.predictions?.[modelKey];
    if (!pred) continue;
    confSum += pred.confidence ?? 0;
    latSum += pred.latency_ms ?? 0;

    if (entry.true_label !== null && entry.true_label !== undefined) {
      labeledCount += 1;
      const p = pred.predicted_label;
      const t = entry.true_label;
      if (p === 1 && t === 1) tp += 1;
      else if (p === 0 && t === 0) tn += 1;
      else if (p === 1 && t === 0) fp += 1;
      else if (p === 0 && t === 1) fn += 1;
    }
  }

  const totalRuns = history.length;
  const correctCount = tp + tn;
  const accuracy = labeledCount > 0 ? correctCount / labeledCount : null;
  const precision =
    labeledCount > 0 ? (tp + fp > 0 ? tp / (tp + fp) : 0) : null;
  const recall =
    labeledCount > 0 ? (tp + fn > 0 ? tp / (tp + fn) : 0) : null;
  const f1 =
    precision !== null && recall !== null && precision + recall > 0
      ? (2 * precision * recall) / (precision + recall)
      : labeledCount > 0
        ? 0
        : null;

  return {
    totalRuns,
    labeledCount,
    correctCount,
    accuracy,
    precision,
    recall,
    f1,
    avgConfidence: confSum / totalRuns,
    avgLatencyMs: latSum / totalRuns,
    confusion: { tp, tn, fp, fn },
  };
}
