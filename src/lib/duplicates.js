/**
 * Duplicate detection.
 *
 * Solves the Excel pain: "I have a list of contacts/customers/leads and
 * suspect duplicates exist but Excel's Remove Duplicates is too crude
 * (case-sensitive, exact match only)."
 *
 * Strategies:
 *   - exact: identical cell value
 *   - normalized: case-insensitive, whitespace-trimmed, punctuation-stripped
 *   - phonetic: simple phonetic key (best-effort for names)
 */

function normalize(v) {
  if (v === null || v === undefined) return "";
  return String(v).toLowerCase().trim().replace(/[\s\-_,.]+/g, " ").replace(/[^\w\s@.]/g, "");
}

// Soundex-like phonetic key (works decently for English names)
function phoneticKey(v) {
  const s = normalize(v).replace(/\s/g, "");
  if (!s) return "";
  const first = s[0].toUpperCase();
  const rest = s.slice(1)
    .replace(/[bfpv]/g, "1")
    .replace(/[cgjkqsxz]/g, "2")
    .replace(/[dt]/g, "3")
    .replace(/[l]/g, "4")
    .replace(/[mn]/g, "5")
    .replace(/[r]/g, "6")
    .replace(/[aeiouhwy]/g, "");
  return (first + rest).slice(0, 4).padEnd(4, "0");
}

/**
 * Find duplicate row groups based on selected fields and strategy.
 * Returns array of groups: each is { key, rowIndexes }
 */
export function findDuplicates(rows, fields, strategy = "normalized") {
  if (!fields.length) return [];
  const keyOf = (row) => {
    return fields.map((f) => {
      const v = row[f];
      switch (strategy) {
        case "exact": return String(v ?? "");
        case "phonetic": return phoneticKey(v);
        case "normalized":
        default: return normalize(v);
      }
    }).join("‖");
  };

  const groups = new Map();
  rows.forEach((row, idx) => {
    const k = keyOf(row);
    if (!k.trim()) return; // skip empty keys
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(idx);
  });

  return [...groups.entries()]
    .filter(([, idxs]) => idxs.length > 1)
    .map(([key, rowIndexes]) => ({ key, rowIndexes }))
    .sort((a, b) => b.rowIndexes.length - a.rowIndexes.length);
}

/**
 * Merge duplicate rows in a group, keeping the first row but filling in
 * missing values from later rows. Returns a single merged row.
 */
export function mergeRows(rows) {
  const merged = {};
  for (const r of rows) {
    for (const [k, v] of Object.entries(r)) {
      if (merged[k] === undefined || merged[k] === null || merged[k] === "") {
        merged[k] = v;
      }
    }
  }
  return merged;
}
