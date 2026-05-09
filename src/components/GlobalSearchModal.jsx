"use client";

import { useEffect, useRef, useState } from "react";
import { Search, X, FileSpreadsheet, Layers, Database, Loader2, Users } from "lucide-react";

const KIND_META = {
  file: { icon: FileSpreadsheet, label: "File", color: "text-violet-600" },
  sheet: { icon: Layers, label: "Sheet", color: "text-blue-600" },
  row: { icon: Database, label: "Row", color: "text-stone-600" },
};

export default function GlobalSearchModal({ onClose, onPick }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [counts, setCounts] = useState(null);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef();

  useEffect(() => { inputRef.current?.focus(); }, []);

  // Debounced search
  useEffect(() => {
    if (query.trim().length < 2) {
      setResults([]); setCounts(null);
      return;
    }
    setLoading(true);
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
        const data = await res.json();
        setResults(data.results || []);
        setCounts(data.counts);
      } catch {} finally { setLoading(false); }
    }, 250);
    return () => clearTimeout(t);
  }, [query]);

  const highlight = (text) => {
    if (!query) return text;
    const idx = text.toLowerCase().indexOf(query.toLowerCase());
    if (idx === -1) return text;
    return (
      <>
        {text.slice(0, idx)}
        <mark className="bg-violet-200 text-violet-900 rounded px-0.5">{text.slice(idx, idx + query.length)}</mark>
        {text.slice(idx + query.length)}
      </>
    );
  };

  const pick = (r) => {
    onPick?.(r);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/40 z-50 grid place-items-start pt-[10vh] p-4" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="px-4 py-3 border-b border-stone-200 flex items-center gap-3">
          <Search className="w-5 h-5 text-stone-400" />
          <input ref={inputRef} value={query} onChange={(e) => setQuery(e.target.value)}
            placeholder="Search across all your files, sheets, and rows…"
            className="flex-1 outline-none text-sm" />
          {loading && <Loader2 className="w-4 h-4 animate-spin text-violet-600" />}
          <button onClick={onClose} className="p-1 rounded hover:bg-stone-100">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto">
          {!query.trim() ? (
            <div className="p-8 text-center text-sm text-stone-500">
              <Search className="w-8 h-8 mx-auto mb-2 text-stone-300" />
              <div>Type at least 2 characters to search</div>
              <div className="text-xs text-stone-400 mt-2">Tip: press <kbd className="px-1.5 py-0.5 rounded bg-stone-100 border border-stone-200 text-[10px]">Ctrl+K</kbd> anywhere in the app to open this</div>
            </div>
          ) : results.length === 0 && !loading ? (
            <div className="p-8 text-center text-sm text-stone-500">
              No results for "{query}"
            </div>
          ) : (
            <>
              {counts && (
                <div className="px-4 py-2 text-xs text-stone-500 border-b border-stone-100">
                  {counts.files + counts.sheets + counts.rows} matches
                  {counts.files > 0 && <> · {counts.files} file{counts.files === 1 ? "" : "s"}</>}
                  {counts.sheets > 0 && <> · {counts.sheets} sheet{counts.sheets === 1 ? "" : "s"}</>}
                  {counts.rows > 0 && <> · {counts.rows} row{counts.rows === 1 ? "" : "s"}</>}
                </div>
              )}
              {results.map((r, i) => {
                const M = KIND_META[r.kind] || KIND_META.file;
                return (
                  <button key={i} onClick={() => pick(r)}
                    className="w-full text-left px-4 py-3 border-b border-stone-100 hover:bg-stone-50 transition flex items-start gap-3">
                    <M.icon className={`w-4 h-4 mt-0.5 shrink-0 ${M.color}`} />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-stone-900 truncate">
                        {highlight(r.snippet)}
                      </div>
                      <div className="text-xs text-stone-500 mt-0.5 flex items-center gap-1.5 flex-wrap">
                        <span className="px-1.5 py-0.5 rounded bg-stone-100">{M.label}</span>
                        <span className="truncate">{r.fileName}</span>
                        {r.sheetName && r.sheetName !== r.fileName && <><span>·</span><span>{r.sheetName}</span></>}
                        {r.fieldName && <><span>·</span><span>{r.fieldName}</span></>}
                        {r.rowIndex !== undefined && <><span>·</span><span>row {r.rowIndex + 1}</span></>}
                        {r.workspaceName && <span className="px-1.5 py-0.5 rounded bg-violet-50 text-violet-700 flex items-center gap-1"><Users className="w-2.5 h-2.5" /> {r.workspaceName}</span>}
                      </div>
                    </div>
                  </button>
                );
              })}
            </>
          )}
        </div>

        <div className="px-4 py-2 border-t border-stone-200 bg-stone-50 text-[10px] text-stone-400 flex items-center justify-between">
          <span>Searches across all files you can access</span>
          <span><kbd className="px-1 py-0.5 rounded bg-white border border-stone-300">esc</kbd> to close</span>
        </div>
      </div>
    </div>
  );
}
