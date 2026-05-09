"use client";

import { useMemo, useState } from "react";
import { Table, ChevronDown, X, Loader2, Sparkles, Download } from "lucide-react";

/**
 * Pivot table view.
 *
 * Solves the Excel pain: "Pivot tables are confusing — I never know which
 * field to drag where and the dialog is overwhelming." Our version uses
 * 3 simple dropdowns: Rows, Columns, Values, plus an aggregation function.
 */
export default function PivotView({ rows, fields, types }) {
  const numericCols = fields.filter((f) => f.type === "number" || f.type === "currency").map((f) => f.name);
  const groupableCols = fields.filter((f) => f.type === "text" || f.type === "dropdown" || f.type === "boolean").map((f) => f.name);

  const [rowField, setRowField] = useState(groupableCols[0] || "");
  const [colField, setColField] = useState("");
  const [valueField, setValueField] = useState(numericCols[0] || "");
  const [aggregation, setAggregation] = useState(numericCols.length ? "sum" : "count");

  const result = useMemo(() => {
    if (!rowField) return null;

    const numerize = (v) => typeof v === "string" ? Number(v.replace(/[^0-9.-]/g, "")) : Number(v);

    const rowKeys = new Set();
    const colKeys = new Set();
    const grid = {}; // grid[rowKey][colKey] = [values]

    for (const r of rows) {
      const rk = String(r[rowField] ?? "—").trim() || "—";
      const ck = colField ? (String(r[colField] ?? "—").trim() || "—") : "Total";
      rowKeys.add(rk); colKeys.add(ck);

      if (!grid[rk]) grid[rk] = {};
      if (!grid[rk][ck]) grid[rk][ck] = [];
      const v = aggregation === "count" ? 1 : (valueField ? numerize(r[valueField]) : null);
      if (v !== null && !isNaN(v)) grid[rk][ck].push(v);
    }

    const aggregate = (vals) => {
      if (!vals || !vals.length) return null;
      switch (aggregation) {
        case "sum": return vals.reduce((a, b) => a + b, 0);
        case "avg": return vals.reduce((a, b) => a + b, 0) / vals.length;
        case "min": return Math.min(...vals);
        case "max": return Math.max(...vals);
        case "count": return vals.length;
        default: return vals.reduce((a, b) => a + b, 0);
      }
    };

    const rowKeysArr = [...rowKeys].sort();
    const colKeysArr = [...colKeys].sort();

    // Compute totals per row, per col, and grand total
    const cells = {};
    const rowTotals = {};
    const colTotals = {};
    let grandTotalVals = [];

    for (const rk of rowKeysArr) {
      const rTotalVals = [];
      for (const ck of colKeysArr) {
        const vals = grid[rk]?.[ck] || [];
        cells[`${rk}|${ck}`] = aggregate(vals);
        rTotalVals.push(...vals);
        colTotals[ck] = (colTotals[ck] || []).concat(vals);
        grandTotalVals.push(...vals);
      }
      rowTotals[rk] = aggregate(rTotalVals);
    }

    const colTotalsAgg = {};
    for (const ck of colKeysArr) colTotalsAgg[ck] = aggregate(colTotals[ck] || []);
    const grandTotal = aggregate(grandTotalVals);

    return { rowKeys: rowKeysArr, colKeys: colKeysArr, cells, rowTotals, colTotals: colTotalsAgg, grandTotal };
  }, [rows, rowField, colField, valueField, aggregation]);

  const fmt = (n) => n === null || n === undefined ? "—" : Math.round(n * 100) / 100;

  const exportCSV = () => {
    if (!result) return;
    const headers = [rowField, ...result.colKeys, "Total"].map((h) => `"${h}"`).join(",");
    const lines = result.rowKeys.map((rk) => {
      const row = [`"${rk}"`];
      for (const ck of result.colKeys) row.push(fmt(result.cells[`${rk}|${ck}`]));
      row.push(fmt(result.rowTotals[rk]));
      return row.join(",");
    });
    const totalsRow = ["Total", ...result.colKeys.map((ck) => fmt(result.colTotals[ck])), fmt(result.grandTotal)].map((v) => typeof v === "string" && !v.match(/^[\d.-]+$/) ? `"${v}"` : v).join(",");
    const csv = [headers, ...lines, totalsRow].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "pivot.csv"; a.click();
    URL.revokeObjectURL(url);
  };

  if (!fields.length) return <div className="p-6 text-stone-500">No data to pivot yet.</div>;

  return (
    <div className="p-6 max-w-6xl">
      <div className="text-xs uppercase tracking-widest text-stone-500">Analyze</div>
      <h2 className="font-serif text-3xl text-stone-900 mb-1">Pivot Table</h2>
      <p className="text-stone-600 mb-6">Group, count, and summarize your data. No complex dialog — just three dropdowns.</p>

      {/* Config */}
      <div className="p-4 rounded-lg bg-white border border-stone-200 mb-5">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div>
            <label className="text-xs uppercase tracking-wider text-stone-500 mb-1 block">Rows</label>
            <select value={rowField} onChange={(e) => setRowField(e.target.value)}
              className="w-full px-2 py-1.5 rounded border border-stone-300 bg-white text-sm">
              <option value="">Select a column…</option>
              {groupableCols.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs uppercase tracking-wider text-stone-500 mb-1 block">Columns (optional)</label>
            <select value={colField} onChange={(e) => setColField(e.target.value)}
              className="w-full px-2 py-1.5 rounded border border-stone-300 bg-white text-sm">
              <option value="">— None —</option>
              {groupableCols.filter((c) => c !== rowField).map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs uppercase tracking-wider text-stone-500 mb-1 block">Value</label>
            <select value={valueField} onChange={(e) => setValueField(e.target.value)}
              disabled={aggregation === "count"}
              className="w-full px-2 py-1.5 rounded border border-stone-300 bg-white text-sm disabled:bg-stone-100">
              <option value="">— Count rows —</option>
              {numericCols.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs uppercase tracking-wider text-stone-500 mb-1 block">Aggregation</label>
            <select value={aggregation} onChange={(e) => setAggregation(e.target.value)}
              className="w-full px-2 py-1.5 rounded border border-stone-300 bg-white text-sm">
              <option value="sum">Sum</option>
              <option value="avg">Average</option>
              <option value="min">Min</option>
              <option value="max">Max</option>
              <option value="count">Count</option>
            </select>
          </div>
        </div>
      </div>

      {/* Result */}
      {!result || !rowField ? (
        <div className="p-12 text-center bg-white rounded-lg border border-stone-200">
          <Table className="w-10 h-10 text-stone-300 mx-auto mb-3" />
          <div className="text-stone-700">Pick a Rows column to start</div>
        </div>
      ) : (
        <>
          <div className="mb-3 flex items-center justify-between">
            <div className="text-sm text-stone-600">
              {result.rowKeys.length} row groups × {result.colKeys.length} column groups
            </div>
            <button onClick={exportCSV}
              className="text-xs px-2 py-1 rounded border border-stone-300 hover:bg-stone-50 flex items-center gap-1">
              <Download className="w-3 h-3" /> Export CSV
            </button>
          </div>

          <div className="bg-white rounded-lg border border-stone-200 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-stone-50 border-b border-stone-200 sticky top-0">
                <tr>
                  <th className="text-left px-3 py-2 font-medium text-stone-700 sticky left-0 bg-stone-50">{rowField}</th>
                  {result.colKeys.map((ck) => (
                    <th key={ck} className="text-right px-3 py-2 font-medium text-stone-700 whitespace-nowrap">{ck}</th>
                  ))}
                  <th className="text-right px-3 py-2 font-medium text-stone-900 bg-violet-50 whitespace-nowrap">Total</th>
                </tr>
              </thead>
              <tbody>
                {result.rowKeys.map((rk) => (
                  <tr key={rk} className="border-b border-stone-100 hover:bg-stone-50">
                    <td className="px-3 py-1.5 font-medium text-stone-900 sticky left-0 bg-white">{rk}</td>
                    {result.colKeys.map((ck) => {
                      const v = result.cells[`${rk}|${ck}`];
                      return <td key={ck} className="px-3 py-1.5 text-right text-stone-700 tabular-nums">{fmt(v)}</td>;
                    })}
                    <td className="px-3 py-1.5 text-right font-medium text-violet-700 bg-violet-50/50 tabular-nums">{fmt(result.rowTotals[rk])}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-violet-50 border-t-2 border-violet-200">
                <tr>
                  <td className="px-3 py-2 font-bold text-violet-900 sticky left-0 bg-violet-50">Total</td>
                  {result.colKeys.map((ck) => (
                    <td key={ck} className="px-3 py-2 text-right font-medium text-violet-900 tabular-nums">{fmt(result.colTotals[ck])}</td>
                  ))}
                  <td className="px-3 py-2 text-right font-bold text-violet-900 tabular-nums">{fmt(result.grandTotal)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
