/**
 * Pure client-side error detection.
 * Scans a sheet's rows for data quality issues and returns a list of findings.
 */

import { validateCell } from "./validation";

/**
 * @returns {Array<{ rowIndex, fieldName?, severity, code, message }>}
 */
export function detectErrors(rows, fields) {
  const findings = [];
  if (!Array.isArray(rows) || !rows.length) return findings;

  // 1. Per-cell validation
  rows.forEach((row, rowIndex) => {
    for (const f of fields) {
      const r = validateCell(row[f.name], f);
      if (!r.ok) {
        findings.push({
          rowIndex, fieldName: f.name,
          severity: f.required ? "error" : "warning",
          code: "validation",
          message: r.error,
        });
      }
    }
  });

  // 2. Statistical outliers per numeric column (IQR method)
  for (const f of fields) {
    if (f.type !== "number" && f.type !== "currency") continue;
    const values = rows.map((r) => {
      const v = r[f.name];
      const n = typeof v === "string" ? Number(v.replace(/[^0-9.-]/g, "")) : Number(v);
      return isNaN(n) ? null : n;
    });
    const valid = values.filter((v) => v !== null).sort((a, b) => a - b);
    if (valid.length < 8) continue;
    const q1 = valid[Math.floor(valid.length * 0.25)];
    const q3 = valid[Math.floor(valid.length * 0.75)];
    const iqr = q3 - q1;
    const lo = q1 - 1.5 * iqr;
    const hi = q3 + 1.5 * iqr;
    values.forEach((v, rowIndex) => {
      if (v !== null && (v < lo || v > hi)) {
        findings.push({
          rowIndex, fieldName: f.name,
          severity: "info",
          code: "outlier",
          message: `Value ${v.toLocaleString()} is outside the typical range ${lo.toFixed(1)}–${hi.toFixed(1)}`,
        });
      }
    });
  }

  // 3. Duplicate rows (exact match on identity-style fields)
  const idCandidate = fields.find((f) =>
    /\b(id|number|code|sku|key)\b/i.test(f.name) && f.type === "text"
  );
  if (idCandidate) {
    const counts = {};
    rows.forEach((row, idx) => {
      const v = String(row[idCandidate.name] ?? "").trim();
      if (!v) return;
      (counts[v] = counts[v] || []).push(idx);
    });
    for (const [val, indices] of Object.entries(counts)) {
      if (indices.length > 1) {
        for (const rowIndex of indices) {
          findings.push({
            rowIndex, fieldName: idCandidate.name,
            severity: "warning",
            code: "duplicate_id",
            message: `Duplicate ${idCandidate.name} value "${val}" appears in ${indices.length} rows`,
          });
        }
      }
    }
  }

  // 4. Inconsistent capitalization for low-cardinality text columns
  for (const f of fields) {
    if (f.type !== "text") continue;
    const uniqueLowered = {};
    rows.forEach((row, rowIndex) => {
      const raw = String(row[f.name] ?? "").trim();
      if (!raw) return;
      const lower = raw.toLowerCase();
      if (!uniqueLowered[lower]) uniqueLowered[lower] = new Set();
      uniqueLowered[lower].add(raw);
    });
    for (const variants of Object.values(uniqueLowered)) {
      if (variants.size > 1) {
        rows.forEach((row, rowIndex) => {
          const raw = String(row[f.name] ?? "").trim();
          if (!raw) return;
          if (uniqueLowered[raw.toLowerCase()].size > 1) {
            findings.push({
              rowIndex, fieldName: f.name,
              severity: "info",
              code: "inconsistent_case",
              message: `"${raw}" — appears in ${variants.size} casing variants: ${[...variants].slice(0, 4).join(", ")}`,
            });
          }
        });
        break; // log only once per column
      }
    }
  }

  // 5. Date sanity check (future dates in historical fields, very old dates)
  for (const f of fields) {
    if (f.type !== "date") continue;
    const isFutureField = /\b(due|expiry|deadline|expected|target|end|to)\b/i.test(f.name);
    rows.forEach((row, rowIndex) => {
      const raw = row[f.name];
      if (!raw) return;
      const d = new Date(raw);
      if (isNaN(d)) return;
      const now = new Date();
      const yearsAgo = (now - d) / (365.25 * 24 * 3600 * 1000);
      if (!isFutureField && yearsAgo < -2) {
        findings.push({
          rowIndex, fieldName: f.name,
          severity: "info",
          code: "far_future",
          message: `Date is far in the future (${d.toISOString().slice(0, 10)})`,
        });
      } else if (yearsAgo > 100) {
        findings.push({
          rowIndex, fieldName: f.name,
          severity: "warning",
          code: "implausible_date",
          message: `Date looks implausible (${d.toISOString().slice(0, 10)})`,
        });
      }
    });
  }

  return findings;
}

/**
 * Group findings by row for compact display.
 */
export function groupFindingsByRow(findings) {
  const out = {};
  for (const f of findings) {
    (out[f.rowIndex] = out[f.rowIndex] || []).push(f);
  }
  return out;
}

/**
 * Findings summary by severity.
 */
export function summarizeFindings(findings) {
  return findings.reduce((acc, f) => {
    acc[f.severity] = (acc[f.severity] || 0) + 1;
    return acc;
  }, { error: 0, warning: 0, info: 0 });
}
