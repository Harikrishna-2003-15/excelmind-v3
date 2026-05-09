/**
 * Lightweight cross-sheet formula engine.
 *
 * Supported syntax (cells starting with "="):
 *   =SUM(SheetName.FieldName)
 *   =AVG(SheetName.FieldName)
 *   =COUNT(SheetName.FieldName)
 *   =MIN(SheetName.FieldName)
 *   =MAX(SheetName.FieldName)
 *   =COUNTIF(SheetName.FieldName, "value")
 *   =SUMIF(SheetName.FieldName, "criteria", SheetName.SumField)
 *   =LOOKUP(SheetName, KeyField, lookupValue, ReturnField)
 *
 * Sheet names with spaces use single quotes: ='Sales Pipeline'.Total
 */

const FN_PATTERN = /^=\s*([A-Z]+)\s*\((.+)\)\s*$/;

export function isFormula(value) {
  return typeof value === "string" && value.trim().startsWith("=");
}

/**
 * Evaluate a formula given the full set of sheets in the file.
 * @param formula  The cell text starting with "="
 * @param sheets   Array of { name, fields, rows }
 * @returns the computed value, or "#ERR" / "#REF!" on failure
 */
export function evaluateFormula(formula, sheets) {
  try {
    const trimmed = formula.trim();
    const match = trimmed.match(FN_PATTERN);
    if (!match) return "#SYNTAX";
    const fn = match[1].toUpperCase();
    const argsRaw = splitArgs(match[2]);

    switch (fn) {
      case "SUM":   return aggregateOne(sheets, argsRaw, (vals) => vals.reduce((a, b) => a + b, 0));
      case "AVG":   return aggregateOne(sheets, argsRaw, (vals) => vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0);
      case "COUNT": return aggregateOne(sheets, argsRaw, (vals) => vals.length);
      case "MIN":   return aggregateOne(sheets, argsRaw, (vals) => vals.length ? Math.min(...vals) : 0);
      case "MAX":   return aggregateOne(sheets, argsRaw, (vals) => vals.length ? Math.max(...vals) : 0);

      case "COUNTIF": {
        if (argsRaw.length < 2) return "#ARGS";
        const ref = parseRef(argsRaw[0]);
        const criterion = stripQuotes(argsRaw[1]);
        const sheet = sheets.find((s) => s.name === ref.sheet);
        if (!sheet) return "#REF!";
        return sheet.rows.filter((r) => String(r[ref.field] ?? "") === criterion).length;
      }

      case "SUMIF": {
        if (argsRaw.length < 3) return "#ARGS";
        const ref = parseRef(argsRaw[0]);
        const criterion = stripQuotes(argsRaw[1]);
        const sumRef = parseRef(argsRaw[2]);
        const sheet = sheets.find((s) => s.name === ref.sheet);
        if (!sheet) return "#REF!";
        let total = 0;
        for (const r of sheet.rows) {
          if (String(r[ref.field] ?? "") === criterion) {
            const n = numerize(r[sumRef.field]);
            if (!isNaN(n)) total += n;
          }
        }
        return total;
      }

      case "LOOKUP": {
        // =LOOKUP(SheetName, KeyField, lookupValue, ReturnField)
        if (argsRaw.length < 4) return "#ARGS";
        const sheetName = stripQuotes(argsRaw[0]);
        const keyField = stripQuotes(argsRaw[1]);
        const lookupVal = stripQuotes(argsRaw[2]);
        const returnField = stripQuotes(argsRaw[3]);
        const sheet = sheets.find((s) => s.name === sheetName);
        if (!sheet) return "#REF!";
        const found = sheet.rows.find((r) => String(r[keyField] ?? "") === lookupVal);
        return found ? (found[returnField] ?? "") : "#N/A";
      }

      default:
        return "#FN?";
    }
  } catch (e) {
    return "#ERR";
  }
}

/* ───── helpers ───── */

function aggregateOne(sheets, argsRaw, reducer) {
  if (!argsRaw.length) return "#ARGS";
  const ref = parseRef(argsRaw[0]);
  const sheet = sheets.find((s) => s.name === ref.sheet);
  if (!sheet) return "#REF!";
  const values = sheet.rows
    .map((r) => numerize(r[ref.field]))
    .filter((n) => !isNaN(n));
  return Math.round(reducer(values) * 100) / 100;
}

function parseRef(arg) {
  // 'Sheet Name'.Field  OR  SheetName.Field
  const trimmed = arg.trim();
  const quoted = trimmed.match(/^'([^']+)'\.(.+)$/);
  if (quoted) return { sheet: quoted[1], field: quoted[2].trim() };
  const idx = trimmed.indexOf(".");
  if (idx === -1) return { sheet: "", field: trimmed };
  return { sheet: trimmed.slice(0, idx), field: trimmed.slice(idx + 1).trim() };
}

function stripQuotes(s) {
  const t = s.trim();
  if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) {
    return t.slice(1, -1);
  }
  return t;
}

function numerize(v) {
  if (typeof v === "number") return v;
  if (typeof v === "string") return Number(v.replace(/[^0-9.-]/g, ""));
  return NaN;
}

// Split comma-separated arguments while respecting quoted strings
function splitArgs(input) {
  const args = [];
  let depth = 0;
  let inQuote = null;
  let buf = "";
  for (const ch of input) {
    if (inQuote) {
      buf += ch;
      if (ch === inQuote) inQuote = null;
    } else if (ch === "'" || ch === '"') {
      buf += ch;
      inQuote = ch;
    } else if (ch === "(") { depth++; buf += ch; }
    else if (ch === ")") { depth--; buf += ch; }
    else if (ch === "," && depth === 0) {
      args.push(buf); buf = "";
    } else buf += ch;
  }
  if (buf.trim()) args.push(buf);
  return args.map((a) => a.trim());
}
