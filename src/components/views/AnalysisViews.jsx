"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from "recharts";
import { Search, CheckCircle2, Plus, X, Save, Loader2, Sparkles, Download, FileSpreadsheet } from "lucide-react";
import { applyFilters, opsForType, cleanData, exportCSV, exportXLSX, generateRuleInsights, profileSheet } from "@/lib/dataEngine";

const COLORS = ["#7c3aed", "#ec4899", "#06b6d4", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#3b82f6"];

/* ============= DataView ============= */

export function DataView({ rows, fields, types, profile, domain }) {
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState("");
  const pageSize = 25;
  const columns = fields.map((f) => f.name);

  const filtered = useMemo(() => {
    if (!search) return rows;
    const q = search.toLowerCase();
    return rows.filter((r) => columns.some((c) => String(r[c] ?? "").toLowerCase().includes(q)));
  }, [rows, columns, search]);

  const pageRows = filtered.slice(page * pageSize, (page + 1) * pageSize);
  const pages = Math.ceil(filtered.length / pageSize);

  return (
    <div className="p-6">
      <div className="flex items-baseline justify-between mb-6">
        <div>
          <div className="text-xs uppercase tracking-widest text-stone-500">Dataset</div>
          <h2 className="font-serif text-3xl text-stone-900">{rows.length.toLocaleString()} rows · {columns.length} columns</h2>
          {domain && <div className="mt-1 text-sm text-stone-600">Detected domain: <span className="px-2 py-0.5 rounded bg-violet-100 text-violet-800 font-medium">{domain}</span></div>}
        </div>
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
          <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); }}
            placeholder="Quick search…" className="pl-9 pr-3 py-2 rounded-md border border-stone-300 bg-white w-64 text-sm" />
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        {columns.slice(0, 8).map((c) => (
          <div key={c} className="p-3 rounded-lg bg-white border border-stone-200">
            <div className="flex items-center justify-between">
              <div className="font-medium text-stone-900 text-sm truncate">{c}</div>
              <span className={`text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded
                ${types[c] === "number" || types[c] === "currency" ? "bg-blue-100 text-blue-700" : types[c] === "date" ? "bg-amber-100 text-amber-700" : "bg-stone-100 text-stone-700"}`}>
                {types[c]}
              </span>
            </div>
            <div className="text-xs text-stone-500 mt-2 space-y-0.5">
              <div>{profile[c]?.unique} unique</div>
              {profile[c]?.missing > 0 && <div className="text-amber-600">{profile[c].missing} missing</div>}
              {profile[c]?.mean !== undefined && <div>μ {profile[c].mean.toFixed(2)}</div>}
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-lg border border-stone-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-stone-50 border-b border-stone-200">
              <tr>{columns.map((c) => (
                <th key={c} className="text-left px-3 py-2 font-medium text-stone-700 whitespace-nowrap">{c}</th>
              ))}</tr>
            </thead>
            <tbody>
              {pageRows.map((r, i) => (
                <tr key={i} className="border-b border-stone-100 hover:bg-stone-50">
                  {columns.map((c) => (
                    <td key={c} className="px-3 py-2 text-stone-700 whitespace-nowrap max-w-xs truncate">{String(r[c] ?? "")}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between p-3 border-t border-stone-200 text-sm text-stone-600">
          <div>Page {page + 1} of {pages || 1}</div>
          <div className="flex gap-2">
            <button disabled={page === 0} onClick={() => setPage(page - 1)} className="px-3 py-1 rounded border border-stone-300 disabled:opacity-40">Prev</button>
            <button disabled={page >= pages - 1} onClick={() => setPage(page + 1)} className="px-3 py-1 rounded border border-stone-300 disabled:opacity-40">Next</button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============= CleanView ============= */

export function CleanView({ rows, columns, types, onApply }) {
  const [opts, setOpts] = useState({ trim: true, normalizeDates: true, fillNulls: false, removeDuplicates: true });
  const [preview, setPreview] = useState(null);
  return (
    <div className="p-6 max-w-4xl">
      <div className="text-xs uppercase tracking-widest text-stone-500">Step 02</div>
      <h2 className="font-serif text-3xl text-stone-900 mb-1">Clean the data</h2>
      <p className="text-stone-600 mb-6">Pick which transformations to apply. Nothing is destructive — preview first.</p>

      <div className="grid grid-cols-2 gap-3 mb-6">
        {[
          { k: "trim", label: "Trim whitespace", d: "Remove leading/trailing spaces" },
          { k: "normalizeDates", label: "Normalize dates", d: "Convert to YYYY-MM-DD" },
          { k: "fillNulls", label: "Fill null values", d: "Numbers → 0, text → 'Unknown'" },
          { k: "removeDuplicates", label: "Remove duplicates", d: "Drop exact duplicate rows" },
        ].map((o) => (
          <label key={o.k} className={`p-4 rounded-lg border cursor-pointer transition
            ${opts[o.k] ? "bg-violet-50 border-violet-300" : "bg-white border-stone-200 hover:border-stone-300"}`}>
            <div className="flex items-center justify-between">
              <div className="font-medium text-stone-900">{o.label}</div>
              <input type="checkbox" checked={opts[o.k]} onChange={(e) => setOpts({ ...opts, [o.k]: e.target.checked })} />
            </div>
            <div className="text-sm text-stone-500 mt-1">{o.d}</div>
          </label>
        ))}
      </div>

      <div className="flex gap-3">
        <button onClick={() => setPreview(cleanData(rows, columns, types, opts))} className="px-4 py-2 rounded-md bg-stone-900 text-white text-sm hover:bg-stone-800">Preview changes</button>
        {preview && <button onClick={() => onApply(preview.cleaned)} className="px-4 py-2 rounded-md bg-violet-600 text-white text-sm hover:bg-violet-700">Apply cleaning</button>}
      </div>

      {preview && (
        <div className="mt-6 p-4 rounded-lg bg-stone-50 border border-stone-200">
          <div className="font-medium mb-2 flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> Preview</div>
          <ul className="text-sm text-stone-700 space-y-1">
            {preview.log.length ? preview.log.map((l, i) => <li key={i}>• {l}</li>) : <li className="text-stone-500">No changes needed.</li>}
          </ul>
          <div className="text-xs text-stone-500 mt-2">{rows.length} → {preview.cleaned.length} rows</div>
        </div>
      )}
    </div>
  );
}

/* ============= FilterView ============= */

export function FilterView({ rows, columns, types, filters, setFilters, globalLogic, setGlobalLogic, filtered, fileId, savedViews, refreshViews }) {
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);

  // Smart filter (AI natural language → filter rules)
  const [smartQuery, setSmartQuery] = useState("");
  const [smartLoading, setSmartLoading] = useState(false);
  const [smartExplanation, setSmartExplanation] = useState("");
  const [smartErr, setSmartErr] = useState("");

  const runSmartFilter = async () => {
    if (!smartQuery.trim()) return;
    setSmartLoading(true); setSmartErr(""); setSmartExplanation("");
    try {
      const colDefs = columns.map((c) => ({ name: c, type: types[c] || "text" }));
      const res = await fetch("/api/smart-filter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: smartQuery, columns: colDefs, sample: rows.slice(0, 10) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "AI request failed");
      if (data.filters?.length) {
        setFilters(data.filters);
        if (data.globalLogic) setGlobalLogic(data.globalLogic);
        setSmartExplanation(data.explanation || "");
      } else {
        setSmartErr(data.explanation || "No filter could be generated for that query.");
      }
    } catch (e) {
      setSmartErr(e.message);
    } finally { setSmartLoading(false); }
  };

  const save = async () => {
    if (!name.trim()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/filter-views", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileId, name: name.trim(), filters, globalLogic }),
      });
      if (res.ok) { setName(""); refreshViews(); }
    } finally { setSaving(false); }
  };

  const applyView = (v) => { setFilters(v.filters); setGlobalLogic(v.globalLogic); };
  const deleteView = async (id) => {
    if (!confirm("Delete this saved view?")) return;
    await fetch(`/api/filter-views/${id}`, { method: "DELETE" });
    refreshViews();
  };

  const addFilter = () => {
    const col = columns[0];
    setFilters([...filters, { id: Date.now(), column: col, op: opsForType(types[col])[0], value: "", value2: "" }]);
  };
  const update = (id, patch) => setFilters(filters.map((f) => f.id === id ? { ...f, ...patch } : f));
  const remove = (id) => setFilters(filters.filter((f) => f.id !== id));

  return (
    <div className="p-6 max-w-5xl">
      <div className="text-xs uppercase tracking-widest text-stone-500">Step 03</div>
      <h2 className="font-serif text-3xl text-stone-900 mb-1">Filter</h2>
      <p className="text-stone-600 mb-4">Stack any number of conditions. Charts and exports use the filtered set.</p>

      {/* AI Smart Filter */}
      <div className="mb-5 p-4 rounded-lg bg-gradient-to-br from-violet-50 to-fuchsia-50 border border-violet-200">
        <div className="text-xs uppercase tracking-wider text-violet-700 mb-2 flex items-center gap-1">
          <Sparkles className="w-3 h-3" /> AI Smart Filter
        </div>
        <div className="flex gap-2">
          <input
            value={smartQuery}
            onChange={(e) => setSmartQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && runSmartFilter()}
            placeholder='e.g. "Show only high priority deals worth over 50000" or "active employees in Sales"'
            className="flex-1 px-3 py-2 rounded border border-violet-300 bg-white text-sm placeholder:text-stone-400"
          />
          <button onClick={runSmartFilter} disabled={!smartQuery.trim() || smartLoading}
            className="px-4 py-2 rounded bg-violet-600 text-white text-sm hover:bg-violet-700 disabled:opacity-50 flex items-center gap-1 whitespace-nowrap">
            {smartLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            Apply
          </button>
        </div>
        {smartExplanation && <div className="mt-2 text-xs text-violet-700">✓ {smartExplanation}</div>}
        {smartErr && <div className="mt-2 text-xs text-red-600">⚠ {smartErr}</div>}
      </div>

      {savedViews.length > 0 && (
        <div className="mb-4">
          <div className="text-xs uppercase tracking-wider text-stone-500 mb-2">Saved views</div>
          <div className="flex flex-wrap gap-2">
            {savedViews.map((v) => (
              <div key={v.id} className="flex items-center gap-1 bg-violet-50 border border-violet-200 rounded-md text-sm">
                <button onClick={() => applyView(v)} className="px-3 py-1.5 text-violet-800 hover:bg-violet-100 rounded-l-md">{v.name}</button>
                <button onClick={() => deleteView(v.id)} className="px-1.5 py-1.5 text-violet-400 hover:text-red-500 hover:bg-red-50 rounded-r-md">
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-3">
        <div className="flex items-center gap-3">
          <span className="text-sm text-stone-600">Match</span>
          <select value={globalLogic} onChange={(e) => setGlobalLogic(e.target.value)} className="px-2 py-1 rounded border border-stone-300 text-sm bg-white">
            <option>AND</option><option>OR</option>
          </select>
          <span className="text-sm text-stone-600">of the following</span>
        </div>
        {filters.map((f) => {
          const ops = opsForType(types[f.column]);
          const needsValue = !["is_empty", "is_not_empty", "last_7_days", "last_30_days", "this_month"].includes(f.op);
          const needsValue2 = f.op === "between";
          return (
            <div key={f.id} className="flex items-center gap-2 flex-wrap p-3 rounded-lg bg-white border border-stone-200">
              <select value={f.column} onChange={(e) => { const c = e.target.value; update(f.id, { column: c, op: opsForType(types[c])[0] }); }}
                className="px-2 py-1.5 rounded border border-stone-300 text-sm bg-white min-w-[140px]">
                {columns.map((c) => <option key={c}>{c}</option>)}
              </select>
              <select value={f.op} onChange={(e) => update(f.id, { op: e.target.value })} className="px-2 py-1.5 rounded border border-stone-300 text-sm bg-white">
                {ops.map((o) => <option key={o} value={o}>{o.replace(/_/g, " ")}</option>)}
              </select>
              {needsValue && <input value={f.value} onChange={(e) => update(f.id, { value: e.target.value })} placeholder="value" className="px-2 py-1.5 rounded border border-stone-300 text-sm bg-white flex-1 min-w-[120px]" />}
              {needsValue2 && <input value={f.value2} onChange={(e) => update(f.id, { value2: e.target.value })} placeholder="and" className="px-2 py-1.5 rounded border border-stone-300 text-sm bg-white w-32" />}
              <button onClick={() => remove(f.id)} className="p-1.5 rounded hover:bg-stone-100"><X className="w-4 h-4 text-stone-500" /></button>
            </div>
          );
        })}
        <button onClick={addFilter} className="flex items-center gap-2 px-3 py-2 rounded-md text-sm border border-dashed border-stone-300 text-stone-600 hover:bg-stone-50">
          <Plus className="w-4 h-4" /> Add filter
        </button>
      </div>

      <div className="mt-6 p-4 rounded-lg bg-gradient-to-br from-violet-50 to-fuchsia-50 border border-violet-200 flex items-center justify-between gap-3 flex-wrap">
        <div>
          <div className="text-sm text-stone-600">Result</div>
          <div className="font-serif text-3xl text-stone-900">
            {filtered.length.toLocaleString()} <span className="text-stone-400 text-xl">/ {rows.length.toLocaleString()} rows</span>
          </div>
        </div>
        {filters.length > 0 && (
          <div className="flex items-center gap-2">
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Save view as…"
              className="px-3 py-1.5 rounded border border-stone-300 text-sm bg-white" />
            <button onClick={save} disabled={!name.trim() || saving}
              className="px-3 py-1.5 rounded bg-violet-600 text-white text-sm hover:bg-violet-700 disabled:opacity-50 flex items-center gap-1">
              <Save className="w-3 h-3" /> Save
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// DashboardView is now in its own file for maintainability
export { default as DashboardView } from "./DashboardView";

/* ============= InsightsView ============= */

export function InsightsView({ rows, fields, types, profile, domain, fileId }) {
  const [insights, setInsights] = useState(() => generateRuleInsights(rows, fields, profile, domain));
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [usedAI, setUsedAI] = useState(false);

  const askAI = async () => {
    setLoading(true); setErr("");
    try {
      const summary = {
        domain,
        rowCount: rows.length,
        columns: fields.map((f) => ({ name: f.name, type: f.type, stats: profile[f.name] })),
        sample: rows.slice(0, 5),
      };
      const res = await fetch("/api/insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ summary, question, fileId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Request failed");
      setInsights(data.insights); setUsedAI(true);
    } catch (e) {
      setErr(`AI call failed: ${e.message}. Showing rule-based insights instead.`);
      setInsights(generateRuleInsights(rows, fields, profile, domain));
      setUsedAI(false);
    } finally { setLoading(false); }
  };

  return (
    <div className="p-6 max-w-4xl">
      <div className="text-xs uppercase tracking-widest text-stone-500">Step 05</div>
      <h2 className="font-serif text-3xl text-stone-900 mb-1">AI Insights</h2>
      <p className="text-stone-600 mb-6">Ask anything about your data.</p>

      <div className="flex gap-2 mb-4">
        <input value={question} onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && askAI()}
          placeholder="e.g. Why did sales drop in Q3? Who's underperforming?"
          className="flex-1 px-3 py-2 rounded-md border border-stone-300 bg-white text-sm" />
        <button onClick={askAI} disabled={loading} className="px-4 py-2 rounded-md bg-violet-600 text-white text-sm hover:bg-violet-700 disabled:opacity-50 flex items-center gap-2">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />} Ask
        </button>
      </div>

      {usedAI && !err && (
        <div className="mb-4 p-2 rounded bg-violet-50 border border-violet-200 text-violet-800 text-xs flex items-center gap-2">
          <Sparkles className="w-3 h-3" /> Insights generated by Claude
        </div>
      )}
      {err && <div className="mb-4 p-3 rounded bg-amber-50 border border-amber-200 text-amber-800 text-sm">{err}</div>}

      <div className="space-y-3">
        {insights.map((ins, i) => (
          <div key={i} className={`p-4 rounded-lg border-l-4 bg-white border border-stone-200
            ${ins.kind === "warning" ? "border-l-amber-500" : ins.kind === "success" ? "border-l-emerald-500" : "border-l-violet-500"}`}>
            <div className="font-medium text-stone-900">{ins.title}</div>
            <div className="text-sm text-stone-600 mt-1">{ins.body}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============= ExportView ============= */

export function ExportView({ columns, filtered, fileId, isTemplateFile }) {
  return (
    <div className="p-6 max-w-3xl">
      <div className="text-xs uppercase tracking-widest text-stone-500">Step 06</div>
      <h2 className="font-serif text-3xl text-stone-900 mb-1">Export</h2>
      <p className="text-stone-600 mb-6">Download the data.</p>

      <div className="grid grid-cols-2 gap-4">
        <button onClick={() => exportCSV(filtered, columns, "excelmind-export.csv")}
          className="p-6 rounded-lg bg-white border border-stone-200 hover:border-violet-400 hover:bg-violet-50 transition text-left">
          <Download className="w-6 h-6 text-violet-600 mb-2" />
          <div className="font-medium text-stone-900">Current view as CSV</div>
          <div className="text-sm text-stone-500">{filtered.length.toLocaleString()} rows (filtered)</div>
        </button>
        <button onClick={() => exportXLSX(filtered, columns, "excelmind-export.xlsx")}
          className="p-6 rounded-lg bg-white border border-stone-200 hover:border-violet-400 hover:bg-violet-50 transition text-left">
          <FileSpreadsheet className="w-6 h-6 text-violet-600 mb-2" />
          <div className="font-medium text-stone-900">Current view as Excel</div>
          <div className="text-sm text-stone-500">{filtered.length.toLocaleString()} rows · single sheet</div>
        </button>
      </div>

      {isTemplateFile && (
        <div className="mt-6">
          <div className="text-xs uppercase tracking-wider text-stone-500 mb-2">Multi-sheet export</div>
          <a
            href={`/api/files/${fileId}/export`}
            className="block p-6 rounded-lg bg-gradient-to-br from-violet-50 to-fuchsia-50 border border-violet-200 hover:border-violet-400 transition"
          >
            <FileSpreadsheet className="w-6 h-6 text-violet-700 mb-2" />
            <div className="font-medium text-stone-900">Full file as Excel (all sheets)</div>
            <div className="text-sm text-stone-600 mt-1">Each sheet exported as a separate worksheet, preserving names and column structure.</div>
          </a>
        </div>
      )}
    </div>
  );
}
