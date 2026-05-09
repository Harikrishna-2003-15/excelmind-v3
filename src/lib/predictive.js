/**
 * Pure-JS predictive analytics. No external libraries.
 *
 * Provides:
 *  - linearRegression(points) → { slope, intercept, r2 }
 *  - forecast(timeSeries, periodsAhead) → projected values
 *  - movingAverage(values, window) → smoothed series
 *  - growthRate(values) → period-over-period % change
 */

export function linearRegression(points) {
  // points: [{x, y}]
  const n = points.length;
  if (n < 2) return { slope: 0, intercept: 0, r2: 0 };
  const sumX = points.reduce((s, p) => s + p.x, 0);
  const sumY = points.reduce((s, p) => s + p.y, 0);
  const sumXY = points.reduce((s, p) => s + p.x * p.y, 0);
  const sumXX = points.reduce((s, p) => s + p.x * p.x, 0);
  const meanY = sumY / n;
  const denom = n * sumXX - sumX * sumX;
  if (denom === 0) return { slope: 0, intercept: meanY, r2: 0 };
  const slope = (n * sumXY - sumX * sumY) / denom;
  const intercept = (sumY - slope * sumX) / n;
  // R²
  const ssTot = points.reduce((s, p) => s + (p.y - meanY) ** 2, 0);
  const ssRes = points.reduce((s, p) => {
    const yHat = slope * p.x + intercept;
    return s + (p.y - yHat) ** 2;
  }, 0);
  const r2 = ssTot === 0 ? 1 : 1 - ssRes / ssTot;
  return { slope, intercept, r2 };
}

/**
 * Forecast the next N periods of a time series using linear regression.
 * @param series Array of { name, value } where name is a sortable label (e.g. "2024-01")
 */
export function forecast(series, periodsAhead = 3) {
  if (!series.length) return { history: [], projection: [], confidence: 0 };
  const sorted = [...series].sort((a, b) => a.name.localeCompare(b.name));
  const points = sorted.map((p, i) => ({ x: i, y: Number(p.value) || 0 }));
  const { slope, intercept, r2 } = linearRegression(points);

  const history = sorted.map((p, i) => ({
    name: p.name,
    actual: p.value,
    trend: slope * i + intercept,
  }));

  const lastIdx = sorted.length - 1;
  const lastDate = parseLabel(sorted[lastIdx]?.name);
  const projection = [];
  for (let i = 1; i <= periodsAhead; i++) {
    const x = lastIdx + i;
    const projectedValue = slope * x + intercept;
    projection.push({
      name: lastDate ? formatLabel(addMonths(lastDate, i)) : `+${i}`,
      projected: Math.max(0, projectedValue),
      trend: projectedValue,
    });
  }

  return { history, projection, confidence: r2, slope };
}

export function movingAverage(values, window = 3) {
  if (values.length < window) return values;
  const out = [];
  for (let i = 0; i < values.length; i++) {
    const start = Math.max(0, i - window + 1);
    const slice = values.slice(start, i + 1);
    out.push(slice.reduce((a, b) => a + b, 0) / slice.length);
  }
  return out;
}

export function growthRate(values) {
  if (values.length < 2) return 0;
  const first = values[0];
  const last = values[values.length - 1];
  if (first === 0) return 0;
  return ((last - first) / Math.abs(first)) * 100;
}

/**
 * Build a date-indexed time series from rows + a date column + a metric column.
 * Aggregates by month (YYYY-MM).
 */
export function buildTimeSeries(rows, dateField, metricField) {
  const acc = {};
  for (const r of rows) {
    const d = new Date(r[dateField]);
    if (isNaN(d)) continue;
    const k = d.toISOString().slice(0, 7);
    const v = typeof r[metricField] === "string"
      ? Number(r[metricField].replace(/[^0-9.-]/g, ""))
      : Number(r[metricField]);
    if (isNaN(v)) continue;
    acc[k] = (acc[k] || 0) + v;
  }
  return Object.entries(acc)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/* ───── helpers ───── */
function parseLabel(label) {
  // expects YYYY-MM
  if (!label) return null;
  const [y, m] = label.split("-").map(Number);
  if (!y || !m) return null;
  return new Date(y, m - 1, 1);
}
function addMonths(date, n) {
  const d = new Date(date);
  d.setMonth(d.getMonth() + n);
  return d;
}
function formatLabel(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}
