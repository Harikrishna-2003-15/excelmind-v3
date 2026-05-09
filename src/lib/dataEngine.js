"use client";

import * as XLSX from "xlsx";
import Papa from "papaparse";

/* ---------- Filter engine ---------- */
export const TEXT_OPS = ["contains", "equals", "not_equals", "starts_with", "ends_with", "is_empty", "is_not_empty"];
export const NUM_OPS = ["equals", "not_equals", "gt", "lt", "gte", "lte", "between", "is_empty", "is_not_empty"];
export const DATE_OPS = ["equals", "before", "after", "between", "last_7_days", "last_30_days", "this_month", "is_empty"];

export function opsForType(t) {
  if (t === "number" || t === "currency") return NUM_OPS;
  if (t === "date") return DATE_OPS;
  return TEXT_OPS;
}

export function applyFilter(rows, filter, types) {
  const { column, op, value, value2 } = filter;
  const t = types[column];
  const numVal = (v) => typeof v === "string" ? Number(v.replace(/[^0-9.-]/g, "")) : Number(v);

  return rows.filter((row) => {
    const cell = row[column];
    const empty = cell === null || cell === undefined || cell === "";
    switch (op) {
      case "is_empty": return empty;
      case "is_not_empty": return !empty;
      case "contains": return String(cell ?? "").toLowerCase().includes(String(value).toLowerCase());
      case "equals":
        if (t === "number" || t === "currency") return numVal(cell) === Number(value);
        return String(cell ?? "").toLowerCase() === String(value).toLowerCase();
      case "not_equals":
        if (t === "number" || t === "currency") return numVal(cell) !== Number(value);
        return String(cell ?? "").toLowerCase() !== String(value).toLowerCase();
      case "starts_with": return String(cell ?? "").toLowerCase().startsWith(String(value).toLowerCase());
      case "ends_with": return String(cell ?? "").toLowerCase().endsWith(String(value).toLowerCase());
      case "gt": return numVal(cell) > Number(value);
      case "lt": return numVal(cell) < Number(value);
      case "gte": return numVal(cell) >= Number(value);
      case "lte": return numVal(cell) <= Number(value);
      case "between": return numVal(cell) >= Number(value) && numVal(cell) <= Number(value2);
      case "before": return new Date(cell) < new Date(value);
      case "after": return new Date(cell) > new Date(value);
      case "last_7_days": { const d = new Date(cell), now = new Date(); return !isNaN(d) && (now - d) / 86400000 <= 7 && d <= now; }
      case "last_30_days": { const d = new Date(cell), now = new Date(); return !isNaN(d) && (now - d) / 86400000 <= 30 && d <= now; }
      case "this_month": { const d = new Date(cell), now = new Date(); return !isNaN(d) && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear(); }
      default: return true;
    }
  });
}

export function applyFilters(rows, filters, types, globalLogic = "AND") {
  if (!filters.length) return rows;
  if (globalLogic === "AND") return filters.reduce((acc, f) => applyFilter(acc, f, types), rows);
  const set = new Set();
  for (const f of filters) for (const r of applyFilter(rows, f, types)) set.add(r);
  return [...set];
}

/* ---------- Cleaning ---------- */
export function cleanData(rows, columns, types, options) {
  let cleaned = rows.map((r) => ({ ...r }));
  const log = [];
  if (options.trim) {
    cleaned = cleaned.map((r) => { const out = {}; for (const k of columns) out[k] = typeof r[k] === "string" ? r[k].trim() : r[k]; return out; });
    log.push("Trimmed whitespace from text fields");
  }
  if (options.normalizeDates) {
    let count = 0;
    cleaned = cleaned.map((r) => { const out = { ...r }; for (const c of columns) if (types[c] === "date" && r[c]) { const d = new Date(r[c]); if (!isNaN(d)) { out[c] = d.toISOString().split("T")[0]; count++; } } return out; });
    if (count) log.push(`Normalized ${count} date values to YYYY-MM-DD`);
  }
  if (options.fillNulls) {
    let count = 0;
    cleaned = cleaned.map((r) => { const out = { ...r }; for (const c of columns) { if (out[c] === null || out[c] === undefined || out[c] === "") { if (types[c] === "number" || types[c] === "currency") { out[c] = 0; count++; } else if (types[c] === "text") { out[c] = "Unknown"; count++; } } } return out; });
    if (count) log.push(`Filled ${count} null values`);
  }
  if (options.removeDuplicates) {
    const seen = new Set(); const before = cleaned.length;
    cleaned = cleaned.filter((r) => { const key = JSON.stringify(r); if (seen.has(key)) return false; seen.add(key); return true; });
    const removed = before - cleaned.length;
    if (removed) log.push(`Removed ${removed} duplicate rows`);
  }
  return { cleaned, log };
}

/* ---------- Profile / domain (for AI summaries on template data) ---------- */
export function profileSheet(rows, fields) {
  const profile = {};
  const types = {};
  for (const f of fields) {
    types[f.name] = f.type;
    const values = rows.map((r) => r[f.name]);
    const nonNull = values.filter((v) => v !== null && v !== undefined && v !== "");
    const unique = new Set(nonNull.map(String));
    const p = {
      type: f.type,
      total: values.length,
      missing: values.length - nonNull.length,
      unique: unique.size,
      missingPct: values.length ? ((values.length - nonNull.length) / values.length) * 100 : 0,
    };
    if (f.type === "number" || f.type === "currency") {
      const nums = nonNull.map((v) => typeof v === "string" ? Number(v.replace(/[^0-9.-]/g, "")) : Number(v)).filter((n) => !isNaN(n));
      if (nums.length) {
        const sorted = [...nums].sort((a, b) => a - b);
        p.min = sorted[0]; p.max = sorted[sorted.length - 1];
        p.mean = nums.reduce((a, b) => a + b, 0) / nums.length;
        p.median = sorted[Math.floor(sorted.length / 2)];
        p.sum = nums.reduce((a, b) => a + b, 0);
      }
    }
    profile[f.name] = p;
  }
  return { types, profile };
}

export function generateRuleInsights(rows, fields, profile, domain) {
  const insights = [];
  for (const f of fields) {
    if (profile[f.name]?.missingPct > 20) insights.push({ kind: "warning", title: `High missing data in "${f.name}"`, body: `${profile[f.name].missingPct.toFixed(1)}% of rows are empty.` });
  }
  for (const f of fields) {
    if (f.type !== "number" && f.type !== "currency") continue;
    const nums = rows.map((r) => Number(r[f.name])).filter((n) => !isNaN(n)).sort((a, b) => a - b);
    if (nums.length < 8) continue;
    const q1 = nums[Math.floor(nums.length * 0.25)], q3 = nums[Math.floor(nums.length * 0.75)];
    const iqr = q3 - q1, lo = q1 - 1.5 * iqr, hi = q3 + 1.5 * iqr;
    const out = nums.filter((n) => n < lo || n > hi);
    if (out.length) insights.push({ kind: "info", title: `${out.length} potential outliers in "${f.name}"`, body: `Values outside ${lo.toFixed(2)} – ${hi.toFixed(2)}.` });
  }
  if (domain) insights.push({ kind: "success", title: `Domain: ${domain}`, body: `Schema looks like ${domain.toLowerCase()} data.` });
  return insights;
}

/* ---------- Export ---------- */
export function exportCSV(rows, columns, name = "export.csv") {
  const csv = Papa.unparse({ fields: columns, data: rows.map((r) => columns.map((c) => r[c])) });
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
}

export function exportXLSX(rows, columns, name = "export.xlsx") {
  const ws = XLSX.utils.json_to_sheet(rows, { header: columns });
  const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, "Data");
  XLSX.writeFile(wb, name);
}

/* ---------- Bulk paste (from clipboard) ---------- */
export function parseTabularPaste(text) {
  // Naive TSV parser — Excel/Google Sheets paste tab-separated.
  // Returns array of arrays (no header assumption).
  return text
    .split(/\r?\n/)
    .filter((line) => line.length > 0)
    .map((line) => line.split("\t"));
}
