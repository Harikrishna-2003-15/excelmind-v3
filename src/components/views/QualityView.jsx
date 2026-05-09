"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, AlertCircle, Info, CheckCircle2, ShieldCheck, Sparkles, Loader2 } from "lucide-react";
import { detectErrors, summarizeFindings, groupFindingsByRow } from "@/lib/errorDetection";

const SEVERITY_META = {
  error: { icon: AlertCircle, color: "text-red-600", bg: "bg-red-50", border: "border-red-200" },
  warning: { icon: AlertTriangle, color: "text-amber-600", bg: "bg-amber-50", border: "border-amber-200" },
  info: { icon: Info, color: "text-blue-600", bg: "bg-blue-50", border: "border-blue-200" },
};

export default function QualityView({ rows, fields, onJumpToRow }) {
  const findings = useMemo(() => detectErrors(rows, fields), [rows, fields]);
  const summary = summarizeFindings(findings);
  const grouped = useMemo(() => groupFindingsByRow(findings), [findings]);

  const [filter, setFilter] = useState("all"); // all | error | warning | info
  const visible = filter === "all" ? findings : findings.filter((f) => f.severity === filter);

  if (!fields.length) return <div className="p-6 text-stone-500">No data to scan yet.</div>;

  const total = findings.length;
  const score = total === 0 ? 100 : Math.max(0, 100 - Math.round((summary.error * 5 + summary.warning * 2 + summary.info) / Math.max(1, rows.length) * 20));

  return (
    <div className="p-6 max-w-5xl">
      <div className="text-xs uppercase tracking-widest text-stone-500">Data Quality</div>
      <h2 className="font-serif text-3xl text-stone-900 mb-1">Error Detection</h2>
      <p className="text-stone-600 mb-6">Automated scan for type mismatches, outliers, duplicates, and inconsistencies.</p>

      {/* Score card */}
      <div className="mb-6 p-5 rounded-lg bg-gradient-to-br from-violet-50 to-fuchsia-50 border border-violet-200">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <div className="text-xs uppercase tracking-wider text-violet-700 mb-1">Quality Score</div>
            <div className="font-serif text-5xl text-stone-900">{score}<span className="text-2xl text-stone-400">/100</span></div>
            <div className="text-sm text-stone-600 mt-1">
              {total === 0 ? <span className="text-emerald-700 flex items-center gap-1"><CheckCircle2 className="w-4 h-4" /> Your data looks great.</span>
                : `${total} issue${total === 1 ? "" : "s"} found across ${Object.keys(grouped).length} row${Object.keys(grouped).length === 1 ? "" : "s"}`}
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {(["error", "warning", "info"]).map((s) => {
              const M = SEVERITY_META[s];
              return (
                <button key={s} onClick={() => setFilter(filter === s ? "all" : s)}
                  className={`px-3 py-2 rounded-lg border-2 transition ${filter === s ? M.border + " " + M.bg : "border-stone-200 bg-white hover:bg-stone-50"}`}>
                  <div className="flex items-center gap-1.5">
                    <M.icon className={`w-4 h-4 ${M.color}`} />
                    <span className="text-xs uppercase tracking-wide text-stone-500">{s === "error" ? "Errors" : s === "warning" ? "Warnings" : "Info"}</span>
                  </div>
                  <div className={`text-2xl font-serif mt-0.5 ${M.color}`}>{summary[s] || 0}</div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {filter !== "all" && (
        <div className="mb-3 text-sm text-stone-600">
          Showing {filter}s only · <button onClick={() => setFilter("all")} className="text-violet-600 hover:underline">show all</button>
        </div>
      )}

      {/* Findings list */}
      {visible.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-lg border border-stone-200">
          <ShieldCheck className="w-10 h-10 text-emerald-500 mx-auto mb-3" />
          <div className="text-stone-700 font-medium">All clear</div>
          <div className="text-sm text-stone-500 mt-1">No issues at this severity.</div>
        </div>
      ) : (
        <div className="space-y-2">
          {visible.slice(0, 200).map((f, i) => {
            const M = SEVERITY_META[f.severity];
            return (
              <div key={i} className={`p-3 rounded-lg border-l-4 bg-white border border-stone-200 flex items-start gap-3 ${M.border.replace("border", "border-l")}`}>
                <M.icon className={`w-4 h-4 ${M.color} mt-0.5 shrink-0`} />
                <div className="flex-1 min-w-0">
                  <div className="text-sm text-stone-900">
                    Row {f.rowIndex + 1}
                    {f.fieldName && <> · <span className="font-medium">{f.fieldName}</span></>}
                  </div>
                  <div className="text-sm text-stone-600 mt-0.5">{f.message}</div>
                </div>
                {onJumpToRow && (
                  <button onClick={() => onJumpToRow(f.rowIndex)}
                    className="text-xs px-2 py-1 rounded border border-stone-300 hover:bg-stone-50 whitespace-nowrap">
                    Jump to row
                  </button>
                )}
              </div>
            );
          })}
          {visible.length > 200 && (
            <div className="text-sm text-stone-500 text-center py-3">
              + {visible.length - 200} more issues not shown
            </div>
          )}
        </div>
      )}
    </div>
  );
}
