/**
 * Conditional formatting rules.
 *
 * Solves the Excel pain point: "I have to redo conditional formatting every time
 * I add new rows, and the rules break when I sort." Our rules are bound to the
 * sheet schema, not row positions, so they always work.
 *
 * Rule shape: {
 *   id, fieldName, op, value, value2?,
 *   style: { color, bg, bold, italic }
 * }
 *
 * Ops: "equals" | "not_equals" | "contains" | "gt" | "lt" | "between"
 *      "is_empty" | "is_not_empty" | "top_n" | "bottom_n" | "above_avg" | "below_avg"
 */

const PRESET_STYLES = {
  red: { color: "#991b1b", bg: "#fef2f2" },
  green: { color: "#166534", bg: "#f0fdf4" },
  amber: { color: "#92400e", bg: "#fffbeb" },
  blue: { color: "#1e40af", bg: "#eff6ff" },
  violet: { color: "#5b21b6", bg: "#faf5ff" },
  bold_red: { color: "#7f1d1d", bg: "#fee2e2", bold: true },
  bold_green: { color: "#14532d", bg: "#dcfce7", bold: true },
  strikethrough: { color: "#a8a29e", strike: true },
};

export const PRESET_KEYS = Object.keys(PRESET_STYLES);

export function getPresetStyle(key) {
  return PRESET_STYLES[key] || PRESET_STYLES.blue;
}

/**
 * Evaluate which rule (if any) matches a given cell value, returning its style.
 * @param value cell value
 * @param fieldName the column name
 * @param fieldType type for proper coercion
 * @param rules array of all rules for the sheet
 * @param contextStats optional precomputed numeric stats per field for percentile/avg checks
 */
export function styleForCell(value, fieldName, fieldType, rules, contextStats = {}) {
  for (const rule of rules) {
    if (rule.fieldName !== fieldName) continue;
    if (matches(value, fieldType, rule, contextStats[fieldName])) {
      return rule.style || {};
    }
  }
  return null;
}

function numerize(v) {
  if (typeof v === "number") return v;
  if (typeof v === "string") return Number(v.replace(/[^0-9.-]/g, ""));
  return NaN;
}

function matches(rawValue, fieldType, rule, stats) {
  const empty = rawValue === null || rawValue === undefined || rawValue === "";
  const isNum = fieldType === "number" || fieldType === "currency";
  const num = isNum ? numerize(rawValue) : null;
  const ruleNum = isNum ? numerize(rule.value) : null;
  const ruleNum2 = isNum ? numerize(rule.value2) : null;

  switch (rule.op) {
    case "is_empty": return empty;
    case "is_not_empty": return !empty;
    case "equals":
      if (isNum) return num === ruleNum;
      return String(rawValue ?? "").toLowerCase() === String(rule.value ?? "").toLowerCase();
    case "not_equals":
      if (isNum) return num !== ruleNum;
      return String(rawValue ?? "").toLowerCase() !== String(rule.value ?? "").toLowerCase();
    case "contains":
      return String(rawValue ?? "").toLowerCase().includes(String(rule.value ?? "").toLowerCase());
    case "gt":
      return isNum && !isNaN(num) && num > ruleNum;
    case "lt":
      return isNum && !isNaN(num) && num < ruleNum;
    case "gte":
      return isNum && !isNaN(num) && num >= ruleNum;
    case "lte":
      return isNum && !isNaN(num) && num <= ruleNum;
    case "between":
      return isNum && !isNaN(num) && num >= Math.min(ruleNum, ruleNum2) && num <= Math.max(ruleNum, ruleNum2);
    case "above_avg":
      if (!isNum || !stats?.mean) return false;
      return !isNaN(num) && num > stats.mean;
    case "below_avg":
      if (!isNum || !stats?.mean) return false;
      return !isNaN(num) && num < stats.mean;
    case "top_n": {
      if (!isNum || !stats?.sorted || isNaN(num)) return false;
      const n = Number(rule.value) || 5;
      const threshold = stats.sorted[Math.max(0, stats.sorted.length - n)];
      return num >= threshold;
    }
    case "bottom_n": {
      if (!isNum || !stats?.sorted || isNaN(num)) return false;
      const n = Number(rule.value) || 5;
      const threshold = stats.sorted[Math.min(stats.sorted.length - 1, n - 1)];
      return num <= threshold;
    }
    default: return false;
  }
}

/**
 * Pre-compute stats once per render so we can evaluate rules quickly.
 */
export function buildContextStats(rows, fields) {
  const stats = {};
  for (const f of fields) {
    if (f.type !== "number" && f.type !== "currency") continue;
    const nums = rows.map((r) => numerize(r[f.name])).filter((n) => !isNaN(n));
    if (!nums.length) continue;
    const sorted = [...nums].sort((a, b) => a - b);
    stats[f.name] = {
      sorted,
      min: sorted[0],
      max: sorted[sorted.length - 1],
      mean: nums.reduce((a, b) => a + b, 0) / nums.length,
    };
  }
  return stats;
}

/**
 * Convert a style object to inline CSS for cell rendering.
 */
export function styleToInline(s) {
  if (!s) return {};
  const css = {};
  if (s.color) css.color = s.color;
  if (s.bg) css.backgroundColor = s.bg;
  if (s.bold) css.fontWeight = 600;
  if (s.italic) css.fontStyle = "italic";
  if (s.strike) css.textDecoration = "line-through";
  return css;
}

/**
 * Default starter rules suggested for new sheets.
 */
export function suggestDefaultRules(fields) {
  const rules = [];
  let id = 0;
  // Status fields → color codes
  for (const f of fields) {
    if (f.type === "dropdown" && f.options) {
      const opts = f.options.map((o) => o.toLowerCase());
      if (opts.some((o) => /done|completed|paid|approved|active|won|delivered/i.test(o))) {
        const positive = f.options.find((o) => /done|completed|paid|approved|active|won|delivered/i.test(o));
        if (positive) rules.push({ id: ++id, fieldName: f.name, op: "equals", value: positive, style: getPresetStyle("green") });
      }
      if (opts.some((o) => /failed|rejected|overdue|cancelled|lost|defaulted/i.test(o))) {
        const negative = f.options.find((o) => /failed|rejected|overdue|cancelled|lost|defaulted/i.test(o));
        if (negative) rules.push({ id: ++id, fieldName: f.name, op: "equals", value: negative, style: getPresetStyle("bold_red") });
      }
    }
  }
  return rules;
}
