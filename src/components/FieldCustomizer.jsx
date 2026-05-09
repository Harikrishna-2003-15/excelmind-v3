"use client";

import { useState } from "react";
import { Plus, X, GripVertical, ChevronDown, ChevronRight, Sparkles, Loader2, Check } from "lucide-react";
import { FORMAT_PRESETS, FORMAT_KEYS } from "@/lib/numberFormat";

const TYPES = ["text", "number", "currency", "date", "dropdown", "boolean", "email", "phone"];

export default function FieldCustomizer({ fields, onChange, sheetName }) {
  const [expanded, setExpanded] = useState(false);
  const [draggingIdx, setDraggingIdx] = useState(null);
  const [suggesting, setSuggesting] = useState(false);
  const [suggestions, setSuggestions] = useState(null);

  const addField = () => {
    onChange([...fields, { name: `Column ${fields.length + 1}`, type: "text" }]);
  };

  const aiSuggest = async () => {
    setSuggesting(true);
    setSuggestions(null);
    try {
      const res = await fetch("/api/suggest-fields", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sheetName,
          existingFields: fields.map((f) => ({ name: f.name, type: f.type })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setSuggestions(data.suggestions || []);
      setExpanded(true);
    } catch (e) {
      alert("Suggestion failed: " + e.message);
    } finally {
      setSuggesting(false);
    }
  };

  const acceptSuggestion = (s) => {
    const next = [...fields, {
      name: s.name,
      type: s.type,
      required: s.required || false,
      ...(s.options ? { options: s.options } : {}),
    }];
    onChange(next);
    setSuggestions((prev) => prev.filter((x) => x.name !== s.name));
  };

  const updateField = (idx, patch) => {
    const next = fields.map((f, i) => (i === idx ? { ...f, ...patch } : f));
    onChange(next);
  };

  const removeField = (idx) => {
    if (fields.length <= 1) return alert("Sheets need at least one field.");
    onChange(fields.filter((_, i) => i !== idx));
  };

  const moveField = (from, to) => {
    if (from === to) return;
    const next = [...fields];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onChange(next);
  };

  return (
    <div className="bg-white border border-stone-200 rounded-lg">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full px-4 py-3 flex items-center justify-between text-sm font-medium text-stone-800 hover:bg-stone-50"
      >
        <span className="flex items-center gap-2">
          {expanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          Customize fields ({fields.length})
        </span>
        <span className="text-xs text-stone-500">Add, rename, reorder, change types</span>
      </button>

      {expanded && (
        <div className="border-t border-stone-200 p-3 space-y-2">
          {fields.map((f, idx) => (
            <div
              key={idx}
              draggable
              onDragStart={() => setDraggingIdx(idx)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => { if (draggingIdx !== null) moveField(draggingIdx, idx); setDraggingIdx(null); }}
              className={`flex items-center gap-2 p-2 rounded border ${draggingIdx === idx ? "opacity-50" : ""} bg-stone-50 border-stone-200`}
            >
              <GripVertical className="w-4 h-4 text-stone-400 cursor-grab" />
              <input
                value={f.name}
                onChange={(e) => updateField(idx, { name: e.target.value })}
                placeholder="Field name"
                className="flex-1 px-2 py-1 rounded border border-stone-300 text-sm bg-white"
              />
              <select
                value={f.type}
                onChange={(e) => updateField(idx, { type: e.target.value })}
                className="px-2 py-1 rounded border border-stone-300 text-sm bg-white"
              >
                {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
              {(f.type === "number" || f.type === "currency") && (
                <select
                  value={f.numberFormat || "default"}
                  onChange={(e) => updateField(idx, { numberFormat: e.target.value })}
                  className="px-2 py-1 rounded border border-stone-300 text-xs bg-white max-w-[180px]"
                  title="Number format"
                >
                  {FORMAT_KEYS.map((k) => (
                    <option key={k} value={k}>{FORMAT_PRESETS[k].label}</option>
                  ))}
                </select>
              )}
              {f.type === "dropdown" && (
                <input
                  value={(f.options || []).join(", ")}
                  onChange={(e) => updateField(idx, { options: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })}
                  placeholder="Options, comma-separated"
                  className="flex-1 px-2 py-1 rounded border border-stone-300 text-sm bg-white min-w-[180px]"
                />
              )}
              <label className="flex items-center gap-1 text-xs text-stone-600 whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={!!f.required}
                  onChange={(e) => updateField(idx, { required: e.target.checked })}
                />
                Required
              </label>
              <button onClick={() => removeField(idx)} className="p-1 rounded hover:bg-red-50">
                <X className="w-4 h-4 text-red-500" />
              </button>
            </div>
          ))}
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={addField}
              className="p-2 rounded border border-dashed border-stone-300 text-sm text-stone-600 hover:bg-stone-50 flex items-center justify-center gap-1"
            >
              <Plus className="w-4 h-4" /> Add blank field
            </button>
            <button
              onClick={aiSuggest}
              disabled={suggesting}
              className="p-2 rounded border border-violet-300 bg-violet-50 text-sm text-violet-700 hover:bg-violet-100 disabled:opacity-50 flex items-center justify-center gap-1"
            >
              {suggesting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              AI Suggest fields
            </button>
          </div>

          {suggestions && suggestions.length > 0 && (
            <div className="mt-2 p-3 rounded-lg bg-violet-50 border border-violet-200">
              <div className="text-xs uppercase tracking-wider text-violet-700 mb-2 flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> AI suggestions ({suggestions.length})
              </div>
              <div className="space-y-1.5">
                {suggestions.map((s, i) => (
                  <div key={i} className="flex items-center justify-between gap-2 p-2 rounded bg-white border border-violet-100">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm text-stone-900">{s.name}</span>
                        <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-stone-100 text-stone-600">{s.type}</span>
                        {s.required && <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-red-100 text-red-700">required</span>}
                      </div>
                      <div className="text-xs text-stone-500 mt-0.5">{s.why}</div>
                    </div>
                    <button onClick={() => acceptSuggestion(s)}
                      className="px-2 py-1 rounded bg-violet-600 text-white text-xs hover:bg-violet-700 flex items-center gap-1 whitespace-nowrap">
                      <Check className="w-3 h-3" /> Add
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
          {suggestions && suggestions.length === 0 && (
            <div className="mt-2 p-2 rounded text-xs text-stone-500 bg-stone-50 border border-stone-200">
              No new suggestions — your schema looks complete.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
