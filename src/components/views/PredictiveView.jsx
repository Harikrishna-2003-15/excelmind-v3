"use client";

import { useMemo, useState } from "react";
import { LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine } from "recharts";
import { TrendingUp, TrendingDown, Minus, Sparkles } from "lucide-react";
import { buildTimeSeries, forecast, growthRate, movingAverage } from "@/lib/predictive";

export default function PredictiveView({ rows, fields, types }) {
  const numericCols = fields.filter((f) => f.type === "number" || f.type === "currency").map((f) => f.name);
  const dateCols = fields.filter((f) => f.type === "date").map((f) => f.name);

  const [metric, setMetric] = useState(numericCols[0] || "");
  const [dateField, setDateField] = useState(dateCols[0] || "");
  const [periods, setPeriods] = useState(3);

  const series = useMemo(() => {
    if (!metric || !dateField) return [];
    return buildTimeSeries(rows, dateField, metric);
  }, [rows, metric, dateField]);

  const result = useMemo(() => {
    if (series.length < 3) return null;
    return forecast(series, periods);
  }, [series, periods]);

  const ma3 = useMemo(() => series.length ? movingAverage(series.map((p) => p.value), 3) : [], [series]);

  const merged = useMemo(() => {
    if (!result) return [];
    const history = result.history.map((p, i) => ({
      name: p.name,
      actual: p.actual,
      trend: p.trend,
      moving: ma3[i],
    }));
    const projection = result.projection.map((p) => ({
      name: p.name,
      projected: p.projected,
      trend: p.trend,
    }));
    return [...history, ...projection];
  }, [result, ma3]);

  const growth = useMemo(() => series.length ? growthRate(series.map((p) => p.value)) : 0, [series]);

  if (!fields.length) return <div className="p-6 text-stone-500">No data yet.</div>;
  if (!numericCols.length || !dateCols.length) {
    return (
      <div className="p-6 max-w-3xl">
        <h2 className="font-serif text-3xl text-stone-900 mb-1">Predictive Analytics</h2>
        <div className="p-12 text-center bg-white rounded-lg border border-stone-200 mt-4">
          <div className="text-stone-700">Predictions need both a numeric field and a date field.</div>
          <div className="text-sm text-stone-500 mt-1">Your data has {numericCols.length} numeric and {dateCols.length} date columns.</div>
        </div>
      </div>
    );
  }

  const TrendIcon = growth > 5 ? TrendingUp : growth < -5 ? TrendingDown : Minus;
  const trendColor = growth > 5 ? "text-emerald-600" : growth < -5 ? "text-red-600" : "text-stone-500";

  return (
    <div className="p-6 max-w-5xl">
      <div className="text-xs uppercase tracking-widest text-stone-500">Predictive Analytics</div>
      <h2 className="font-serif text-3xl text-stone-900 mb-1">Forecast</h2>
      <p className="text-stone-600 mb-6">Linear-regression projections with trend lines and confidence scores.</p>

      <div className="p-4 rounded-lg bg-white border border-stone-200 mb-5">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="text-xs text-stone-500 uppercase tracking-wider block mb-1">Metric</label>
            <select value={metric} onChange={(e) => setMetric(e.target.value)}
              className="w-full px-2 py-1.5 rounded border border-stone-300 bg-white text-sm">
              {numericCols.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs text-stone-500 uppercase tracking-wider block mb-1">Date field</label>
            <select value={dateField} onChange={(e) => setDateField(e.target.value)}
              className="w-full px-2 py-1.5 rounded border border-stone-300 bg-white text-sm">
              {dateCols.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs text-stone-500 uppercase tracking-wider block mb-1">Periods to forecast</label>
            <select value={periods} onChange={(e) => setPeriods(Number(e.target.value))}
              className="w-full px-2 py-1.5 rounded border border-stone-300 bg-white text-sm">
              {[3, 6, 12, 24].map((n) => <option key={n} value={n}>{n} months ahead</option>)}
            </select>
          </div>
        </div>
      </div>

      {!result || series.length < 3 ? (
        <div className="p-12 text-center bg-white rounded-lg border border-stone-200">
          <div className="text-stone-700">Need at least 3 months of data to forecast.</div>
          <div className="text-sm text-stone-500 mt-1">Currently have {series.length} time period{series.length === 1 ? "" : "s"}.</div>
        </div>
      ) : (
        <>
          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
            <div className="p-3 rounded-lg bg-white border border-stone-200">
              <div className="text-[10px] uppercase tracking-wider text-stone-500">History</div>
              <div className="font-serif text-2xl text-stone-900 mt-0.5">{series.length}</div>
              <div className="text-xs text-stone-500">data points</div>
            </div>
            <div className="p-3 rounded-lg bg-white border border-stone-200">
              <div className="text-[10px] uppercase tracking-wider text-stone-500">Total Growth</div>
              <div className={`font-serif text-2xl mt-0.5 flex items-center gap-1 ${trendColor}`}>
                <TrendIcon className="w-5 h-5" />
                {growth >= 0 ? "+" : ""}{growth.toFixed(1)}%
              </div>
            </div>
            <div className="p-3 rounded-lg bg-white border border-stone-200">
              <div className="text-[10px] uppercase tracking-wider text-stone-500">R² Confidence</div>
              <div className="font-serif text-2xl text-stone-900 mt-0.5">{(result.confidence * 100).toFixed(0)}%</div>
              <div className="text-xs text-stone-500">{result.confidence > 0.7 ? "Strong fit" : result.confidence > 0.4 ? "Moderate fit" : "Weak fit"}</div>
            </div>
            <div className="p-3 rounded-lg bg-white border border-stone-200">
              <div className="text-[10px] uppercase tracking-wider text-stone-500">Forecast Slope</div>
              <div className="font-serif text-2xl text-stone-900 mt-0.5">{result.slope >= 0 ? "+" : ""}{result.slope.toFixed(1)}</div>
              <div className="text-xs text-stone-500">per period</div>
            </div>
          </div>

          {/* Forecast chart */}
          <div className="p-4 rounded-lg bg-white border border-stone-200 mb-5">
            <div className="font-medium text-stone-900 mb-2">{metric} forecast — next {periods} periods</div>
            <ResponsiveContainer width="100%" height={320}>
              <AreaChart data={merged}>
                <defs>
                  <linearGradient id="histGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#7c3aed" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="projGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ec4899" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#ec4899" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} angle={-30} textAnchor="end" height={60} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <ReferenceLine x={result.history[result.history.length - 1]?.name} stroke="#a8a29e" strokeDasharray="3 3" label={{ value: "Today", fontSize: 10, fill: "#78716c" }} />
                <Area type="monotone" dataKey="actual" name="Actual" stroke="#7c3aed" fill="url(#histGrad)" strokeWidth={2} connectNulls={false} />
                <Area type="monotone" dataKey="projected" name="Projected" stroke="#ec4899" fill="url(#projGrad)" strokeWidth={2} strokeDasharray="6 4" connectNulls={false} />
                <Line type="monotone" dataKey="trend" name="Trend line" stroke="#78716c" strokeWidth={1} strokeDasharray="3 3" dot={false} />
              </AreaChart>
            </ResponsiveContainer>
            {result.confidence < 0.4 && (
              <div className="mt-2 p-2 rounded bg-amber-50 border border-amber-200 text-xs text-amber-700">
                ⚠ Low confidence (R² = {(result.confidence * 100).toFixed(0)}%). Linear forecast may not fit your data well — consider checking for seasonality or external factors.
              </div>
            )}
          </div>

          {/* Projection table */}
          <div className="p-4 rounded-lg bg-white border border-stone-200">
            <div className="font-medium text-stone-900 mb-3 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-violet-600" />
              Period-by-period projection
            </div>
            <table className="w-full text-sm">
              <thead className="border-b border-stone-200">
                <tr><th className="text-left py-1.5 text-stone-600 text-xs uppercase tracking-wider">Period</th>
                  <th className="text-right py-1.5 text-stone-600 text-xs uppercase tracking-wider">Projected {metric}</th></tr>
              </thead>
              <tbody>
                {result.projection.map((p, i) => (
                  <tr key={i} className="border-b border-stone-100 last:border-0">
                    <td className="py-1.5 text-stone-700">{p.name}</td>
                    <td className="py-1.5 text-stone-900 text-right font-medium">{p.projected.toLocaleString(undefined, { maximumFractionDigits: 2 })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
