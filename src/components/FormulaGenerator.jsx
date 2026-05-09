"use client";

import { useState } from "react";
import { Sparkles, Loader2, Copy, Check, Calculator, X } from "lucide-react";

const DIALECTS = [
  { id: "excel", label: "Excel" },
  { id: "googlesheets", label: "Google Sheets" },
  { id: "vba", label: "VBA Macro" },
  { id: "python", label: "Python (pandas)" },
];

export default function FormulaGenerator({ fields, onClose }) {
  const [description, setDescription] = useState("");
  const [dialect, setDialect] = useState("excel");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const generate = async () => {
    if (!description.trim()) return;
    setLoading(true); setError(""); setResult(null);
    try {
      const res = await fetch("/api/formula", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          description,
          dialect,
          columns: fields.map((f) => ({ name: f.name, type: f.type })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setResult(data);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  };

  const copyFormula = (text) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="fixed inset-0 bg-black/40 z-50 grid place-items-center p-4" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[85vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-5 border-b border-stone-200">
          <div className="flex items-center gap-2">
            <Calculator className="w-5 h-5 text-violet-600" />
            <h3 className="font-serif text-xl text-stone-900">AI Formula Generator</h3>
          </div>
          <button onClick={onClose} className="p-1 rounded hover:bg-stone-100">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div>
            <label className="text-xs uppercase tracking-wider text-stone-500 mb-1 block">What do you want to calculate?</label>
            <textarea
              autoFocus
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g., 'Calculate the average sale price per region for deals worth more than 10000'"
              rows={3}
              className="w-full px-3 py-2 rounded border border-stone-300 text-sm bg-white"
            />
          </div>

          <div>
            <label className="text-xs uppercase tracking-wider text-stone-500 mb-2 block">Output format</label>
            <div className="flex gap-1 flex-wrap">
              {DIALECTS.map((d) => (
                <button key={d.id}
                  onClick={() => setDialect(d.id)}
                  className={`px-3 py-1.5 rounded text-sm border transition
                    ${dialect === d.id
                      ? "bg-violet-600 border-violet-600 text-white"
                      : "border-stone-300 bg-white hover:bg-stone-50 text-stone-700"}`}>
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          <button onClick={generate} disabled={!description.trim() || loading}
            className="w-full px-4 py-2.5 rounded bg-violet-600 text-white text-sm hover:bg-violet-700 disabled:opacity-50 flex items-center justify-center gap-2">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            Generate Formula
          </button>

          {error && <div className="p-3 rounded bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>}

          {result && (
            <div className="space-y-3 mt-4 pt-4 border-t border-stone-200">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs uppercase tracking-wider text-stone-500">Formula</label>
                  <button onClick={() => copyFormula(result.formula)}
                    className="text-xs flex items-center gap-1 text-violet-600 hover:text-violet-800">
                    {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    {copied ? "Copied!" : "Copy"}
                  </button>
                </div>
                <pre className="px-3 py-2 rounded bg-stone-900 text-emerald-300 text-xs font-mono overflow-x-auto whitespace-pre-wrap">{result.formula}</pre>
              </div>

              {result.explanation && (
                <div>
                  <div className="text-xs uppercase tracking-wider text-stone-500 mb-1">Explanation</div>
                  <div className="text-sm text-stone-700">{result.explanation}</div>
                </div>
              )}

              {result.example && (
                <div>
                  <div className="text-xs uppercase tracking-wider text-stone-500 mb-1">Example</div>
                  <div className="text-sm text-stone-700 italic">{result.example}</div>
                </div>
              )}

              {result.alternatives?.length > 0 && (
                <div>
                  <div className="text-xs uppercase tracking-wider text-stone-500 mb-2">Alternatives</div>
                  <div className="space-y-2">
                    {result.alternatives.map((alt, i) => (
                      <div key={i} className="p-2 rounded bg-stone-50 border border-stone-200">
                        <pre className="text-xs font-mono text-stone-800 overflow-x-auto whitespace-pre-wrap mb-1">{alt.formula}</pre>
                        <div className="text-xs text-stone-500">{alt.note}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
