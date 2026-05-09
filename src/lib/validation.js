/**
 * Validates a single cell value against a field definition.
 * Returns { ok: true } or { ok: false, error: "..." }.
 */
export function validateCell(value, field) {
  const empty = value === null || value === undefined || value === "";

  if (empty) {
    if (field.required) return { ok: false, error: `${field.name} is required` };
    return { ok: true };
  }

  switch (field.type) {
    case "number":
    case "currency": {
      const n = typeof value === "string" ? Number(value.replace(/[^0-9.-]/g, "")) : Number(value);
      if (isNaN(n)) return { ok: false, error: `${field.name} must be a number` };
      if (field.min !== undefined && n < field.min) return { ok: false, error: `${field.name} must be at least ${field.min}` };
      if (field.max !== undefined && n > field.max) return { ok: false, error: `${field.name} must be at most ${field.max}` };
      return { ok: true };
    }
    case "date": {
      const d = new Date(value);
      if (isNaN(d)) return { ok: false, error: `${field.name} must be a valid date` };
      return { ok: true };
    }
    case "email": {
      const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!re.test(String(value))) return { ok: false, error: `${field.name} must be a valid email` };
      return { ok: true };
    }
    case "phone": {
      const digits = String(value).replace(/\D/g, "");
      if (digits.length < 7) return { ok: false, error: `${field.name} must be a valid phone` };
      return { ok: true };
    }
    case "dropdown": {
      if (Array.isArray(field.options) && !field.options.includes(String(value))) {
        return { ok: false, error: `${field.name} must be one of: ${field.options.join(", ")}` };
      }
      return { ok: true };
    }
    case "boolean":
      return { ok: true }; // booleans coerce freely
    case "text":
    default:
      return { ok: true };
  }
}

/**
 * Validates a whole row against a list of fields.
 * Returns { ok, errors: { fieldName: error } }
 */
export function validateRow(row, fields) {
  const errors = {};
  for (const f of fields) {
    const r = validateCell(row[f.name], f);
    if (!r.ok) errors[f.name] = r.error;
  }
  return { ok: Object.keys(errors).length === 0, errors };
}

/**
 * Coerces a raw input string into the right runtime type for the field.
 * Used by the data-entry grid as the user types.
 */
export function coerceCell(value, field) {
  if (value === "" || value === null || value === undefined) return field.defaultValue ?? "";
  switch (field.type) {
    case "number":
    case "currency": {
      const n = typeof value === "string" ? Number(value.replace(/[^0-9.-]/g, "")) : Number(value);
      return isNaN(n) ? value : n;
    }
    case "boolean":
      if (typeof value === "boolean") return value;
      if (typeof value === "string") return ["true", "yes", "1", "y"].includes(value.toLowerCase());
      return Boolean(value);
    case "date":
      return value; // keep as string YYYY-MM-DD; the date input handles it
    default:
      return value;
  }
}
