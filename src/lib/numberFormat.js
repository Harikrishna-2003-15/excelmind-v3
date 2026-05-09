/**
 * Number format presets.
 *
 * Excel pain: getting cell formatting right (decimal places, currency symbols,
 * thousand separators, percentages) is fiddly. Here we apply formatting at
 * display time based on a preset stored on the field.
 */

export const FORMAT_PRESETS = {
  default: { label: "Default", decimals: null },
  integer: { label: "Integer (1234)", decimals: 0 },
  decimal_2: { label: "Decimal (1234.56)", decimals: 2 },
  decimal_4: { label: "Decimal (1234.5678)", decimals: 4 },
  thousands: { label: "Thousands (1,234)", decimals: 0, thousands: true },
  thousands_2: { label: "Thousands (1,234.56)", decimals: 2, thousands: true },
  usd: { label: "USD ($1,234.56)", decimals: 2, thousands: true, prefix: "$" },
  eur: { label: "EUR (€1,234.56)", decimals: 2, thousands: true, prefix: "€" },
  gbp: { label: "GBP (£1,234.56)", decimals: 2, thousands: true, prefix: "£" },
  inr: { label: "INR (₹1,23,456)", decimals: 2, indianGrouping: true, prefix: "₹" },
  percent: { label: "Percent (12.34%)", decimals: 2, suffix: "%" },
  percent_int: { label: "Percent (12%)", decimals: 0, suffix: "%" },
  scientific: { label: "Scientific (1.23E+3)", scientific: true, decimals: 2 },
  accounting: { label: "Accounting ($1,234.00)", decimals: 2, thousands: true, prefix: "$", parensNegative: true },
};

export const FORMAT_KEYS = Object.keys(FORMAT_PRESETS);

/**
 * Apply a format preset to a numeric value.
 */
export function formatNumber(value, presetKey = "default") {
  if (value === null || value === undefined || value === "") return "";
  const num = typeof value === "number" ? value : Number(String(value).replace(/[^0-9.-]/g, ""));
  if (isNaN(num)) return String(value);

  const preset = FORMAT_PRESETS[presetKey] || FORMAT_PRESETS.default;
  if (presetKey === "default" && preset.decimals === null) return String(value);

  let n = num;
  if (preset.scientific) return n.toExponential(preset.decimals).toUpperCase();

  let formatted;
  if (preset.indianGrouping) {
    // Indian numbering: 1,23,456.78
    const parts = n.toFixed(preset.decimals).split(".");
    let intPart = parts[0];
    const negative = intPart.startsWith("-");
    if (negative) intPart = intPart.slice(1);
    const last3 = intPart.slice(-3);
    const rest = intPart.slice(0, -3);
    const restGrouped = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",");
    formatted = (negative ? "-" : "") + (rest ? restGrouped + "," : "") + last3;
    if (parts[1]) formatted += "." + parts[1];
  } else if (preset.thousands) {
    formatted = n.toLocaleString("en-US", {
      minimumFractionDigits: preset.decimals,
      maximumFractionDigits: preset.decimals,
    });
  } else if (preset.decimals !== null && preset.decimals !== undefined) {
    formatted = n.toFixed(preset.decimals);
  } else {
    formatted = String(n);
  }

  // Accounting: wrap negatives in parentheses
  if (preset.parensNegative && n < 0) {
    formatted = formatted.replace("-", "");
    formatted = `(${formatted})`;
  }

  return `${preset.prefix || ""}${formatted}${preset.suffix || ""}`;
}
