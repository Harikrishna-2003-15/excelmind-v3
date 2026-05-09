"use client";

import { useState } from "react";
import { Palette, Plus, X, ChevronDown, ChevronRight, Sparkles } from "lucide-react";
import { PRESET_KEYS, getPresetStyle, suggestDefaultRules } from "@/lib/conditionalFormat";

const OPS = {
  text: ["equals", "not_equals", "contains", "is_empty", "is_not_empty"],
  number: ["equals", "not_equals", "gt", "lt", "gte", "lte", "between", "above_avg", "below_avg", "top_n", "bottom_n", "is_empty"],
  date: ["equals", "is_empty", "is_not_empty"],
  dropdown: ["equals", "not_equals", "is_empty"],
};

const OP_LABELS = {
  equals: "equals",
  not_equals: "is not",
  contains: "contains",
  gt: ">",
  lt: "<",
  gte: "≥",
  lte: "≤",
  between: "between",
  is_empty: "is empty",
  is_not_empty: "is not empty",
  above_avg: "above average",
  below_avg: "below average",
  top_n: "top N",
  bottom_n: "bottom N",
};

const PRESET_LABELS = {
  red: "Red",
  green: "Green",
  amber: "Amber",
  blue: "Blue",
  violet: "Violet",
  bold_red: "Red (bold)",
  bold_green: "Green (bold)",
  strikethrough: "Strikethrough",
};

export default function ConditionalFormatPanel({ fields, rules, onChange }) {
  const [expanded, setExpanded] = useState(false);

  const addRule = () => {
    const f = fields[0];
    const opsForType = OPS[f.type] || OPS.text;
    onChange([...rules, {
      id: Date.now(),
      fieldName: f.name,
      op: opsForType[0],
      value: "",
      style: getPresetStyle("blue"),
      preset: "blue",
    }]);
  };

  const updateRule = (id, patch) => {
    onChange(rules.map((r) => r.id === id ? { ...r, ...patch } : r));
  };

  const removeRule = (id) => onChange(rules.filter((r) => r.id !== id));

  const setPreset = (id, preset) => {
    updateRule(id, { preset, style: getPresetStyle(preset) });
  };

  const autoSuggest = () => {
    const suggested = suggestDefaultRules(fields);
    if (!suggested.length) return alert("No automatic rules to suggest for this schema.");
    onChange([...rules, ...suggested.map((r) => ({ ...r, preset: r.style.bold ? "bold_green" : "green" }))]);
  };

  const opsForField = (fieldName) => {
    const f = fields.find((x) => x.name === fieldName);
    if (!f) return OPS.text;
    if (f.type === "number" || f.type === "currency") return OPS.number;
    return OPS[f.type] || OPS.text;
  };

  return (
    <div className="bg-white border border-stone-200 rounded-lg">
      <button onClick={() => setExpanded(!expanded)}
        className="w-full px-4 py-3 flex items-center justify-between text-sm font-medium text-stone-800 hover:bg-stone-50">
        <span className="flex items-center gap-2">
          {expanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          <Palette className="w-4 h-4 text-violet-600" />
          Conditional formatting ({rules.length})
        </span>
        <span className="text-xs text-stone-500">Color cells by value automatically</span>
      </button>

      {expanded && (
        <div className="border-t border-stone-200 p-3 space-y-2">
          {rules.length === 0 && (
            <div className="p-3 text-center text-xs text-stone-500 bg-stone-50 rounded">
              No rules yet. Cells render normally.
            </div>
          )}

          {rules.map((r) => {
            const ops = opsForField(r.fieldName);
            const needsValue = !["is_empty", "is_not_empty", "above_avg", "below_avg"].includes(r.op);
            const needsValue2 = r.op === "between";
            const isTopBottom = r.op === "top_n" || r.op === "bottom_n";

            return (
              <div key={r.id} className="p-2 rounded bg-stone-50 border border-stone-200 space-y-2">
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="text-stone-500">If</span>
                  <select value={r.fieldName} onChange={(e) => updateRule(r.id, { fieldName: e.target.value })}
                    className="px-1.5 py-1 rounded border border-stone-300 bg-white">
                    {fields.map((f) => <option key={f.name}>{f.name}</option>)}
                  </select>
                  <select value={r.op} onChange={(e) => updateRule(r.id, { op: e.target.value })}
                    className="px-1.5 py-1 rounded border border-stone-300 bg-white">
                    {ops.map((o) => <option key={o} value={o}>{OP_LABELS[o] || o}</option>)}
                  </select>
                  {needsValue && !needsValue2 && (
                    <input value={r.value} onChange={(e) => updateRule(r.id, { value: e.target.value })}
                      placeholder={isTopBottom ? "N (e.g. 5)" : "value"}
                      className="px-2 py-1 rounded border border-stone-300 bg-white w-24" />
                  )}
                  {needsValue2 && (
                    <>
                      <input value={r.value} onChange={(e) => updateRule(r.id, { value: e.target.value })}
                        placeholder="min" className="px-2 py-1 rounded border border-stone-300 bg-white w-20" />
                      <span>and</span>
                      <input value={r.value2} onChange={(e) => updateRule(r.id, { value2: e.target.value })}
                        placeholder="max" className="px-2 py-1 rounded border border-stone-300 bg-white w-20" />
                    </>
                  )}
                  <span className="text-stone-500">→ apply</span>
                  <button onClick={() => removeRule(r.id)} className="ml-auto p-1 rounded hover:bg-red-50">
                    <X className="w-3.5 h-3.5 text-red-500" />
                  </button>
                </div>
                {/* Color picker */}
                <div className="flex flex-wrap gap-1">
                  {PRESET_KEYS.map((key) => {
                    const style = getPresetStyle(key);
                    const active = r.preset === key;
                    return (
                      <button key={key} onClick={() => setPreset(r.id, key)}
                        title={PRESET_LABELS[key]}
                        className={`px-2 py-0.5 rounded text-[10px] border transition ${active ? "ring-2 ring-violet-400 border-violet-500" : "border-stone-300 hover:border-stone-400"}`}
                        style={{ color: style.color, backgroundColor: style.bg, fontWeight: style.bold ? 600 : 400, textDecoration: style.strike ? "line-through" : undefined }}>
                        {PRESET_LABELS[key]}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          <div className="grid grid-cols-2 gap-2">
            <button onClick={addRule}
              className="p-2 rounded border border-dashed border-stone-300 text-sm text-stone-600 hover:bg-stone-50 flex items-center justify-center gap-1">
              <Plus className="w-4 h-4" /> Add rule
            </button>
            <button onClick={autoSuggest}
              className="p-2 rounded border border-violet-300 bg-violet-50 text-sm text-violet-700 hover:bg-violet-100 flex items-center justify-center gap-1">
              <Sparkles className="w-4 h-4" /> Auto-suggest rules
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
