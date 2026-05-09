"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, Trash2, ClipboardPaste, MessageSquare, Copy, MoreHorizontal, X } from "lucide-react";
import { validateCell, coerceCell } from "@/lib/validation";
import { parseTabularPaste } from "@/lib/dataEngine";
import { isFormula, evaluateFormula } from "@/lib/crossSheetFormula";
import { styleForCell, buildContextStats, styleToInline } from "@/lib/conditionalFormat";
import { formatNumber } from "@/lib/numberFormat";

function CellEditor({ field, value, onChange, formulaResult }) {
  const common = "w-full px-2 py-1 text-sm bg-transparent border-0 outline-none focus:ring-2 focus:ring-violet-300 rounded";
  const [editing, setEditing] = useState(false);

  // Formula display: show the result, but the input still holds the raw "=..." text
  if (isFormula(value)) {
    return (
      <div className="px-2 py-1 text-sm">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full bg-transparent border-0 outline-none text-violet-700 font-mono text-xs"
          title={`Formula → ${formulaResult}`}
        />
        <div className="text-[10px] text-stone-500 mt-0.5">= {String(formulaResult)}</div>
      </div>
    );
  }

  switch (field.type) {
    case "boolean":
      return (
        <input type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)}
          className="w-4 h-4 m-2" />
      );
    case "date":
      return <input type="date" value={value || ""} onChange={(e) => onChange(e.target.value)} className={common} />;
    case "number":
    case "currency": {
      // When not editing and value is non-empty, show formatted display
      if (!editing && value !== null && value !== undefined && value !== "") {
        return (
          <div onClick={() => setEditing(true)}
            className="px-2 py-1 text-sm cursor-text tabular-nums">
            {formatNumber(value, field.numberFormat || "default")}
          </div>
        );
      }
      return <input type="text" inputMode="decimal" autoFocus={editing}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        onBlur={() => setEditing(false)}
        className={common} placeholder="number or =formula" />;
    }
    case "email":
      return <input type="email" value={value ?? ""} onChange={(e) => onChange(e.target.value)} className={common} />;
    case "phone":
      return <input type="tel" value={value ?? ""} onChange={(e) => onChange(e.target.value)} className={common} />;
    case "dropdown":
      return (
        <select value={value ?? ""} onChange={(e) => onChange(e.target.value)} className={common}>
          <option value="">—</option>
          {(field.options || []).map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
      );
    case "text":
    default:
      return <input type="text" value={value ?? ""} onChange={(e) => onChange(e.target.value)} className={common} />;
  }
}

export default function DataGrid({
  fields,
  rows,
  onChange,
  /* optional cross-sheet integration */
  allSheets,
  /* optional comments */
  sheetId,
  comments = [],
  onAddComment,
  /* optional bulk ops */
  onBulkDelete,
  onBulkDuplicate,
  /* optional row jump (used by Quality View) */
  highlightedRow,
  /* optional conditional formatting */
  formatRules = [],
}) {
  const [errors, setErrors] = useState({});
  const [selectedRows, setSelectedRows] = useState(new Set());
  const [activeCommentRow, setActiveCommentRow] = useState(null);

  // Pre-compute stats once for conditional-format rules that need them (top_n, above_avg, etc.)
  const contextStats = useMemo(
    () => formatRules.length > 0 ? buildContextStats(rows, fields) : {},
    [rows, fields, formatRules.length]
  );

  // Auto-scroll to highlighted row when changed
  useEffect(() => {
    if (highlightedRow !== undefined && highlightedRow !== null) {
      const el = document.getElementById(`grid-row-${highlightedRow}`);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [highlightedRow]);

  // Comments grouped by row
  const commentsByRow = useMemo(() => {
    const acc = {};
    for (const c of comments) (acc[c.rowIndex] = acc[c.rowIndex] || []).push(c);
    return acc;
  }, [comments]);

  const updateCell = (rowIdx, fieldName, raw) => {
    const field = fields.find((f) => f.name === fieldName);
    // Formulas are stored verbatim as strings; don't coerce
    const value = isFormula(raw) ? raw : coerceCell(raw, field);
    const next = rows.map((r, i) => i === rowIdx ? { ...r, [fieldName]: value } : r);
    onChange(next);

    if (!isFormula(raw)) {
      const v = validateCell(value, field);
      setErrors((e) => {
        const key = `${rowIdx}:${fieldName}`;
        const copy = { ...e };
        if (v.ok) delete copy[key]; else copy[key] = v.error;
        return copy;
      });
    }
  };

  const addRow = () => {
    const empty = {};
    for (const f of fields) {
      empty[f.name] = f.defaultValue !== undefined ? f.defaultValue : f.type === "boolean" ? false : "";
    }
    onChange([...rows, empty]);
  };

  const removeRow = (idx) => {
    onChange(rows.filter((_, i) => i !== idx));
    setSelectedRows((s) => {
      const c = new Set(); for (const i of s) if (i < idx) c.add(i); else if (i > idx) c.add(i - 1);
      return c;
    });
  };

  const handleBulkPaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) return alert("Clipboard is empty.");
      const parsed = parseTabularPaste(text);
      const firstLooksLikeHeader = parsed[0]?.length === fields.length &&
        parsed[0].every((cell, i) => cell.toLowerCase() === fields[i].name.toLowerCase());
      const dataRows = firstLooksLikeHeader ? parsed.slice(1) : parsed;
      const newRows = dataRows.map((cols) => {
        const row = {};
        fields.forEach((f, i) => row[f.name] = coerceCell(cols[i] ?? "", f));
        return row;
      });
      onChange([...rows, ...newRows]);
      alert(`Pasted ${newRows.length} rows.`);
    } catch (e) { alert("Could not read clipboard. " + e.message); }
  };

  /* ---------- selection ---------- */
  const toggleRow = (idx) => {
    setSelectedRows((s) => {
      const c = new Set(s); c.has(idx) ? c.delete(idx) : c.add(idx); return c;
    });
  };
  const toggleAll = () => {
    setSelectedRows((s) => s.size === rows.length ? new Set() : new Set(rows.map((_, i) => i)));
  };
  const clearSelection = () => setSelectedRows(new Set());

  const errorCount = Object.keys(errors).length;
  const allSelected = selectedRows.size > 0 && selectedRows.size === rows.length;

  return (
    <div className="bg-white rounded-lg border border-stone-200 overflow-hidden">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-stone-200 bg-stone-50">
        <div className="text-xs text-stone-600">
          {rows.length} rows · {fields.length} fields
          {errorCount > 0 && <span className="ml-2 text-amber-600">· {errorCount} validation issue{errorCount !== 1 ? "s" : ""}</span>}
          {selectedRows.size > 0 && <span className="ml-2 text-violet-700 font-medium">· {selectedRows.size} selected</span>}
        </div>
        <div className="flex gap-2">
          {selectedRows.size > 0 ? (
            <>
              {onBulkDuplicate && (
                <button onClick={() => { onBulkDuplicate([...selectedRows]); clearSelection(); }}
                  className="text-xs px-2 py-1 rounded border border-stone-300 hover:bg-white flex items-center gap-1">
                  <Copy className="w-3 h-3" /> Duplicate
                </button>
              )}
              {onBulkDelete && (
                <button onClick={() => {
                  if (confirm(`Delete ${selectedRows.size} row${selectedRows.size === 1 ? "" : "s"}?`)) {
                    onBulkDelete([...selectedRows]); clearSelection();
                  }
                }}
                  className="text-xs px-2 py-1 rounded border border-red-300 text-red-700 hover:bg-red-50 flex items-center gap-1">
                  <Trash2 className="w-3 h-3" /> Delete
                </button>
              )}
              <button onClick={clearSelection}
                className="text-xs px-2 py-1 rounded border border-stone-300 hover:bg-white flex items-center gap-1">
                <X className="w-3 h-3" /> Clear
              </button>
            </>
          ) : (
            <>
              <button onClick={handleBulkPaste} className="text-xs px-2 py-1 rounded border border-stone-300 hover:bg-white flex items-center gap-1">
                <ClipboardPaste className="w-3 h-3" /> Paste from Excel
              </button>
              <button onClick={addRow} className="text-xs px-2 py-1 rounded bg-violet-600 text-white hover:bg-violet-700 flex items-center gap-1">
                <Plus className="w-3 h-3" /> Add row
              </button>
            </>
          )}
        </div>
      </div>

      {/* Grid */}
      <div className="overflow-x-auto max-h-[60vh] overflow-y-auto">
        <table className="w-full text-sm">
          <thead className="bg-stone-50 border-b border-stone-200 sticky top-0 z-10">
            <tr>
              <th className="w-8 px-1 py-2">
                <input type="checkbox" checked={allSelected} onChange={toggleAll}
                  className="cursor-pointer" />
              </th>
              <th className="w-10 px-2 py-2 text-stone-400 text-xs">#</th>
              {fields.map((f) => (
                <th key={f.name} className="text-left px-3 py-2 font-medium text-stone-700 whitespace-nowrap min-w-[140px]">
                  {f.name}
                  {f.required && <span className="text-red-500 ml-0.5">*</span>}
                  <div className="text-[10px] uppercase tracking-wider text-stone-400 font-normal">{f.type}</div>
                </th>
              ))}
              <th className="w-10"></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, idx) => {
              const isSelected = selectedRows.has(idx);
              const isHighlighted = highlightedRow === idx;
              const rowComments = commentsByRow[idx] || [];
              return (
                <tr key={idx}
                  id={`grid-row-${idx}`}
                  className={`border-b border-stone-100 transition
                    ${isSelected ? "bg-violet-50" : isHighlighted ? "bg-amber-50" : "hover:bg-stone-50/50"}`}>
                  <td className="px-1 py-1 text-center">
                    <input type="checkbox" checked={isSelected} onChange={() => toggleRow(idx)}
                      className="cursor-pointer" />
                  </td>
                  <td className="px-2 py-1 text-xs text-stone-400 text-center relative">
                    {idx + 1}
                    {rowComments.length > 0 && (
                      <button onClick={() => setActiveCommentRow(activeCommentRow === idx ? null : idx)}
                        className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-violet-500 text-white text-[9px] grid place-items-center hover:bg-violet-700"
                        title={`${rowComments.length} comment${rowComments.length === 1 ? "" : "s"}`}>
                        {rowComments.length}
                      </button>
                    )}
                  </td>
                  {fields.map((f) => {
                    const errKey = `${idx}:${f.name}`;
                    const err = errors[errKey];
                    const cellValue = row[f.name];
                    let formulaResult;
                    if (isFormula(cellValue) && allSheets) {
                      formulaResult = evaluateFormula(cellValue, allSheets);
                    }
                    // Apply conditional format style
                    const condStyle = formatRules.length > 0
                      ? styleForCell(cellValue, f.name, f.type, formatRules, contextStats)
                      : null;
                    const inlineStyle = condStyle && !err ? styleToInline(condStyle) : undefined;
                    return (
                      <td key={f.name}
                        className={`p-0 align-top ${err ? "bg-red-50" : ""}`}
                        style={inlineStyle}>
                        <CellEditor field={f} value={cellValue}
                          onChange={(v) => updateCell(idx, f.name, v)}
                          formulaResult={formulaResult} />
                        {err && <div className="px-2 pb-1 text-[10px] text-red-600">{err}</div>}
                      </td>
                    );
                  })}
                  <td className="px-2 py-1 text-center">
                    <div className="flex items-center justify-center gap-0.5">
                      {onAddComment && (
                        <button
                          onClick={() => setActiveCommentRow(activeCommentRow === idx ? null : idx)}
                          className="p-1 rounded hover:bg-stone-100"
                          title="Comment on this row">
                          <MessageSquare className={`w-3.5 h-3.5 ${rowComments.length ? "text-violet-600" : "text-stone-400"}`} />
                        </button>
                      )}
                      <button onClick={() => removeRow(idx)} className="p-1 rounded hover:bg-red-50">
                        <Trash2 className="w-3.5 h-3.5 text-red-500" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr>
                <td colSpan={fields.length + 3} className="px-3 py-12 text-center text-stone-400 text-sm">
                  No rows yet. Click <span className="text-violet-600 font-medium">+ Add row</span> or paste from Excel.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Comment panel */}
      {activeCommentRow !== null && (
        <CommentPanel
          rowIndex={activeCommentRow}
          comments={commentsByRow[activeCommentRow] || []}
          onAdd={onAddComment}
          onClose={() => setActiveCommentRow(null)}
        />
      )}

      {/* Formula tip */}
      {allSheets && allSheets.length > 1 && (
        <div className="px-3 py-2 border-t border-stone-100 text-[11px] text-stone-500 bg-stone-50/50">
          💡 Cross-sheet formulas: <code className="text-violet-700">=SUM(SheetName.FieldName)</code>{" · "}
          <code className="text-violet-700">=COUNTIF(...)</code>{" · "}
          <code className="text-violet-700">=LOOKUP(...)</code>
        </div>
      )}
    </div>
  );
}

function CommentPanel({ rowIndex, comments, onAdd, onClose }) {
  const [text, setText] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const submit = async () => {
    if (!text.trim() || !onAdd) return;
    setSubmitting(true);
    try { await onAdd(rowIndex, text.trim()); setText(""); }
    finally { setSubmitting(false); }
  };

  return (
    <div className="border-t border-stone-200 bg-violet-50/40 p-3">
      <div className="flex items-center justify-between mb-2">
        <div className="text-xs font-medium text-violet-900">
          Comments on row {rowIndex + 1}
          {comments.length > 0 && <span className="ml-1 text-stone-500">({comments.length})</span>}
        </div>
        <button onClick={onClose} className="p-0.5 rounded hover:bg-stone-200">
          <X className="w-3 h-3" />
        </button>
      </div>
      <div className="space-y-2 max-h-40 overflow-y-auto mb-2">
        {comments.map((c) => (
          <div key={c.id} className={`p-2 rounded border ${c.resolved ? "bg-stone-100 border-stone-200 opacity-60" : "bg-white border-violet-200"}`}>
            <div className="flex items-baseline justify-between gap-2 text-xs text-stone-500">
              <span className="font-medium text-stone-700">{c.user?.name || c.user?.email || "User"}</span>
              <span>{new Date(c.createdAt).toLocaleString()}</span>
            </div>
            <div className="text-sm text-stone-800 mt-0.5">{c.text}</div>
          </div>
        ))}
      </div>
      {onAdd && (
        <div className="flex gap-2">
          <input value={text} onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && submit()}
            placeholder="Add a comment…"
            className="flex-1 px-2 py-1.5 rounded border border-stone-300 text-sm bg-white" />
          <button onClick={submit} disabled={!text.trim() || submitting}
            className="px-3 py-1.5 rounded bg-violet-600 text-white text-xs hover:bg-violet-700 disabled:opacity-50">
            Post
          </button>
        </div>
      )}
    </div>
  );
}
