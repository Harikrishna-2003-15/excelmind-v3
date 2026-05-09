"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2, AlertCircle, FileSpreadsheet, Search, Download } from "lucide-react";

export default function PublicFilePage({ params }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [activeSheetId, setActiveSheetId] = useState(null);
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetch(`/api/public/files/${params.token}`)
      .then((r) => r.json().then((d) => ({ ok: r.ok, data: d })))
      .then(({ ok, data }) => {
        if (!ok) setError(data.error);
        else {
          setData(data);
          setActiveSheetId(data.sheets[0]?.id);
        }
      })
      .catch((e) => setError(e.message));
  }, [params.token]);

  const sheet = data?.sheets?.find((s) => s.id === activeSheetId);

  const filtered = useMemo(() => {
    if (!sheet || !search.trim()) return sheet?.rows || [];
    const q = search.toLowerCase();
    return sheet.rows.filter((row) =>
      sheet.fields.some((f) => String(row[f.name] ?? "").toLowerCase().includes(q))
    );
  }, [sheet, search]);

  if (error) {
    return (
      <div className="min-h-screen grid place-items-center bg-stone-100 p-4">
        <div className="max-w-md text-center bg-white rounded-lg border border-stone-200 p-8">
          <AlertCircle className="w-10 h-10 text-red-500 mx-auto mb-3" />
          <h1 className="font-serif text-2xl text-stone-900 mb-2">File unavailable</h1>
          <p className="text-sm text-stone-600">{error}</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return <div className="min-h-screen grid place-items-center"><Loader2 className="w-6 h-6 animate-spin text-violet-600" /></div>;
  }

  const exportCSV = () => {
    if (!sheet) return;
    const cols = sheet.fields.map((f) => f.name);
    const csv = [cols.join(",")].concat(
      sheet.rows.map((r) => cols.map((c) => {
        const v = String(r[c] ?? "");
        return v.includes(",") || v.includes('"') ? `"${v.replace(/"/g, '""')}"` : v;
      }).join(","))
    ).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `${sheet.name}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-stone-100">
      <div className="bg-white border-b border-stone-200">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between flex-wrap gap-3">
          <div>
            <div className="text-xs uppercase tracking-widest text-stone-500">Shared file (read-only)</div>
            <h1 className="font-serif text-2xl text-stone-900 flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-violet-600" />
              {data.file.filename}
            </h1>
            <div className="text-xs text-stone-500 mt-0.5">
              Shared by <span className="font-medium">{data.file.sharedBy}</span>
              {data.file.detectedDomain && <> · {data.file.detectedDomain}</>}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={exportCSV}
              className="text-sm px-3 py-1.5 rounded border border-stone-300 hover:bg-stone-50 flex items-center gap-1">
              <Download className="w-3.5 h-3.5" /> Download CSV
            </button>
            <a href="/" className="text-sm text-violet-600 hover:text-violet-800">ExcelMind AI →</a>
          </div>
        </div>
      </div>

      {/* Sheet tabs (if multiple) */}
      {data.sheets.length > 1 && (
        <div className="bg-white border-b border-stone-200">
          <div className="max-w-7xl mx-auto px-6 flex">
            {data.sheets.map((s) => (
              <button key={s.id} onClick={() => setActiveSheetId(s.id)}
                className={`px-4 py-2 text-sm border-r border-stone-200
                  ${s.id === activeSheetId ? "bg-violet-50 text-violet-900 font-medium border-t-2 border-t-violet-500 -mb-px" : "text-stone-600 hover:bg-stone-50"}`}>
                {s.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-6 py-6">
        <div className="mb-3 flex items-center justify-between flex-wrap gap-2">
          <div className="text-sm text-stone-600">
            {filtered.length.toLocaleString()} rows · {sheet?.fields.length || 0} columns
          </div>
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
            <input value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder="Search…"
              className="pl-9 pr-3 py-1.5 rounded border border-stone-300 bg-white text-sm w-64" />
          </div>
        </div>

        {sheet && (
          <div className="bg-white rounded-lg border border-stone-200 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-stone-50 border-b border-stone-200 sticky top-0">
                <tr>
                  {sheet.fields.map((f) => (
                    <th key={f.name} className="text-left px-3 py-2 font-medium text-stone-700 whitespace-nowrap">
                      {f.name}
                      <div className="text-[10px] uppercase tracking-wider text-stone-400 font-normal">{f.type}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.slice(0, 500).map((row, idx) => (
                  <tr key={idx} className="border-b border-stone-100 hover:bg-stone-50">
                    {sheet.fields.map((f) => (
                      <td key={f.name} className="px-3 py-1.5 whitespace-nowrap max-w-xs truncate text-stone-700">
                        {String(row[f.name] ?? "")}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            {filtered.length > 500 && (
              <div className="p-3 text-center text-xs text-stone-500 border-t border-stone-200">
                Showing 500 of {filtered.length.toLocaleString()} rows
              </div>
            )}
          </div>
        )}

        <div className="text-xs text-stone-400 text-center mt-6">
          This is a read-only view. Sign up to create your own files at{" "}
          <a href="/" className="text-violet-600 hover:underline">ExcelMind AI</a>
        </div>
      </div>
    </div>
  );
}
