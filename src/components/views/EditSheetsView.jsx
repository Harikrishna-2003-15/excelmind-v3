"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { Save, Bookmark, Loader2, Check, Download, Calculator, History, RotateCcw, X, Palette } from "lucide-react";
import SheetTabs from "../SheetTabs";
import FieldCustomizer from "../FieldCustomizer";
import DataGrid from "../DataGrid";
import FormulaGenerator from "../FormulaGenerator";
import ConditionalFormatPanel from "../ConditionalFormatPanel";

export default function EditSheetsView({ file, sheets: initialSheets, onSheetsChange, highlightedRow, clearHighlight }) {
  const [sheets, setSheets] = useState(initialSheets);
  const [currentId, setCurrentId] = useState(initialSheets[0]?.id);
  const [savingSheetId, setSavingSheetId] = useState(null);
  const [savedAt, setSavedAt] = useState(null);
  const [busy, setBusy] = useState(false);
  const [showSaveTpl, setShowSaveTpl] = useState(false);
  const [showFormula, setShowFormula] = useState(false);
  const [showVersions, setShowVersions] = useState(false);
  const [comments, setComments] = useState([]);

  useEffect(() => {
    setSheets(initialSheets);
    if (!initialSheets.find((s) => s.id === currentId)) {
      setCurrentId(initialSheets[0]?.id);
    }
  }, [initialSheets]); // eslint-disable-line react-hooks/exhaustive-deps

  const current = sheets.find((s) => s.id === currentId);

  /* ---------- Load comments when active sheet changes ---------- */
  useEffect(() => {
    if (!currentId) return;
    if (currentId.startsWith("virtual-")) { setComments([]); return; }
    fetch(`/api/comments?sheetId=${currentId}`)
      .then((r) => r.ok ? r.json() : { comments: [] })
      .then((d) => setComments(d.comments || []))
      .catch(() => setComments([]));
  }, [currentId]);

  /* ---------- Debounced save ---------- */
  const saveTimers = useRef({});

  const scheduleSave = (sheetId, patch) => {
    clearTimeout(saveTimers.current[sheetId]);
    saveTimers.current[sheetId] = setTimeout(async () => {
      setSavingSheetId(sheetId);
      try {
        const res = await fetch(`/api/sheets/${sheetId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(patch),
        });
        if (res.ok) {
          setSavedAt(new Date());
          onSheetsChange?.();
        }
      } finally {
        setSavingSheetId(null);
      }
    }, 800);
  };

  const updateCurrentSheet = (patch) => {
    setSheets((prev) => prev.map((s) => (s.id === currentId ? { ...s, ...patch } : s)));
    scheduleSave(currentId, patch);
  };

  /* ---------- Sheet ops ---------- */
  const addSheet = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/sheets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileId: file.id }),
      });
      const data = await res.json();
      if (res.ok) { setSheets((p) => [...p, data.sheet]); setCurrentId(data.sheet.id); onSheetsChange?.(); }
    } finally { setBusy(false); }
  };

  const renameSheet = async (id, name) => {
    setSheets((p) => p.map((s) => s.id === id ? { ...s, name } : s));
    await fetch(`/api/sheets/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name }) });
    onSheetsChange?.();
  };

  const duplicateSheet = async (id) => {
    setBusy(true);
    try {
      const res = await fetch("/api/sheets", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileId: file.id, copyFromSheetId: id }),
      });
      const data = await res.json();
      if (res.ok) { setSheets((p) => [...p, data.sheet]); setCurrentId(data.sheet.id); onSheetsChange?.(); }
    } finally { setBusy(false); }
  };

  const deleteSheet = async (id) => {
    const res = await fetch(`/api/sheets/${id}`, { method: "DELETE" });
    if (!res.ok) { const d = await res.json(); return alert(d.error || "Could not delete"); }
    const remaining = sheets.filter((s) => s.id !== id);
    setSheets(remaining);
    if (currentId === id) setCurrentId(remaining[0]?.id);
    onSheetsChange?.();
  };

  /* ---------- Bulk operations ---------- */
  const bulkOp = useCallback(async (op, rowIndices, extra = {}) => {
    if (!current) return;
    const res = await fetch(`/api/sheets/${current.id}/bulk`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ op, rowIndices, ...extra }),
    });
    if (res.ok) {
      const data = await res.json();
      setSheets((prev) => prev.map((s) => s.id === current.id ? { ...s, rows: data.sheet.rows } : s));
      onSheetsChange?.();
    } else {
      const d = await res.json(); alert(d.error || "Bulk op failed");
    }
  }, [current, onSheetsChange]);

  /* ---------- Comments ---------- */
  const addComment = async (rowIndex, text) => {
    const res = await fetch("/api/comments", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sheetId: current.id, rowIndex, text }),
    });
    if (res.ok) {
      const data = await res.json();
      setComments((c) => [...c, data.comment]);
    }
  };

  /* ---------- Versions ---------- */
  const snapshotVersion = async () => {
    const label = prompt("Label this version (optional):", "");
    if (label === null) return; // cancelled
    setBusy(true);
    try {
      const res = await fetch(`/api/sheets/${current.id}/versions`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label: label || null }),
      });
      if (res.ok) alert("Version snapshot saved.");
    } finally { setBusy(false); }
  };

  /* ---------- Export ---------- */
  const exportXLSX = () => { window.location.href = `/api/files/${file.id}/export`; };

  /* ---------- Save as template ---------- */
  const saveAsTemplate = async (templateName, sector) => {
    if (!current) return;
    const res = await fetch("/api/templates", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: templateName, sector: sector || "Custom",
        description: `Saved from sheet "${current.name}"`,
        fields: current.fields,
      }),
    });
    if (res.ok) {
      setShowSaveTpl(false);
      alert("Template saved!");
    } else { const d = await res.json(); alert("Failed: " + d.error); }
  };

  if (!current) return <div className="p-6 text-stone-500">Loading sheet…</div>;

  return (
    <div className="flex flex-col h-full">
      <SheetTabs
        sheets={sheets}
        currentSheetId={currentId}
        onSelect={setCurrentId}
        onAdd={addSheet}
        onRename={renameSheet}
        onDuplicate={duplicateSheet}
        onDelete={deleteSheet}
        busy={busy}
      />

      {/* Action bar */}
      <div className="flex items-center justify-between px-6 py-3 bg-violet-50/50 border-b border-violet-200 flex-wrap gap-2">
        <div className="text-sm text-stone-700 flex items-center gap-3 flex-wrap">
          <span>
            Editing <span className="font-medium">{current.name}</span>
            {current.templateName && (
              <span className="ml-2 text-xs px-2 py-0.5 rounded bg-violet-100 text-violet-700">from {current.templateName}</span>
            )}
          </span>
          {savingSheetId === current.id && (
            <span className="text-xs text-stone-500 flex items-center gap-1">
              <Loader2 className="w-3 h-3 animate-spin" /> Saving…
            </span>
          )}
          {savedAt && savingSheetId !== current.id && (
            <span className="text-xs text-emerald-600 flex items-center gap-1">
              <Check className="w-3 h-3" /> Saved
            </span>
          )}
        </div>
        <div className="flex gap-2 flex-wrap">
          <button onClick={() => setShowFormula(true)}
            className="text-sm px-3 py-1.5 rounded border border-stone-300 bg-white hover:bg-stone-50 flex items-center gap-1">
            <Calculator className="w-3.5 h-3.5" /> Formula
          </button>
          <button onClick={snapshotVersion} disabled={busy}
            className="text-sm px-3 py-1.5 rounded border border-stone-300 bg-white hover:bg-stone-50 flex items-center gap-1">
            <Save className="w-3.5 h-3.5" /> Snapshot
          </button>
          <button onClick={() => setShowVersions(true)}
            className="text-sm px-3 py-1.5 rounded border border-stone-300 bg-white hover:bg-stone-50 flex items-center gap-1">
            <History className="w-3.5 h-3.5" /> History
          </button>
          <button onClick={() => setShowSaveTpl(true)}
            className="text-sm px-3 py-1.5 rounded border border-stone-300 bg-white hover:bg-stone-50 flex items-center gap-1">
            <Bookmark className="w-3.5 h-3.5" /> Save as template
          </button>
          <button onClick={exportXLSX}
            className="text-sm px-3 py-1.5 rounded bg-stone-900 text-white hover:bg-stone-800 flex items-center gap-1">
            <Download className="w-3.5 h-3.5" /> Export Excel
          </button>
        </div>
      </div>

      {showFormula && <FormulaGenerator fields={current.fields} onClose={() => setShowFormula(false)} />}
      {showVersions && <VersionHistoryModal sheetId={current.id} onClose={() => setShowVersions(false)} onRestore={() => { setShowVersions(false); onSheetsChange?.(); }} />}
      {showSaveTpl && <SaveTemplateModal onSave={saveAsTemplate} onCancel={() => setShowSaveTpl(false)} initialName={current.templateName || current.name} />}

      <div className="flex-1 overflow-auto p-6 space-y-4">
        <FieldCustomizer
          fields={current.fields}
          onChange={(fields) => updateCurrentSheet({ fields })}
          sheetName={current.name}
        />

        <ConditionalFormatPanel
          fields={current.fields}
          rules={current.formatRules || []}
          onChange={(formatRules) => updateCurrentSheet({ formatRules })}
        />

        <DataGrid
          fields={current.fields}
          rows={current.rows}
          onChange={(rows) => updateCurrentSheet({ rows })}
          allSheets={sheets}
          sheetId={current.id}
          comments={comments}
          onAddComment={addComment}
          onBulkDelete={(idxs) => bulkOp("delete", idxs)}
          onBulkDuplicate={(idxs) => bulkOp("duplicate", idxs)}
          highlightedRow={highlightedRow}
          formatRules={current.formatRules || []}
        />

        {highlightedRow !== undefined && highlightedRow !== null && (
          <div className="fixed bottom-4 right-4 px-3 py-2 rounded-lg bg-stone-900 text-white text-sm flex items-center gap-2 shadow-lg">
            Jumped to row {highlightedRow + 1}
            <button onClick={clearHighlight} className="ml-1 p-0.5 rounded hover:bg-stone-700">
              <X className="w-3 h-3" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function SaveTemplateModal({ onSave, onCancel, initialName }) {
  const [name, setName] = useState(initialName || "");
  const [sector, setSector] = useState("Custom");
  return (
    <div className="fixed inset-0 bg-black/40 grid place-items-center z-50 p-4" onClick={onCancel}>
      <div className="bg-white rounded-lg shadow-xl p-5 max-w-md w-full" onClick={(e) => e.stopPropagation()}>
        <h3 className="font-serif text-xl text-stone-900 mb-1">Save as template</h3>
        <p className="text-sm text-stone-600 mb-4">Reuse this sheet's structure on future files.</p>
        <div className="space-y-3">
          <div>
            <label className="text-xs text-stone-500 uppercase tracking-wider">Template name</label>
            <input autoFocus value={name} onChange={(e) => setName(e.target.value)}
              className="w-full mt-1 px-3 py-2 rounded border border-stone-300 text-sm" />
          </div>
          <div>
            <label className="text-xs text-stone-500 uppercase tracking-wider">Sector</label>
            <input value={sector} onChange={(e) => setSector(e.target.value)}
              className="w-full mt-1 px-3 py-2 rounded border border-stone-300 text-sm" placeholder="e.g. HR, Sales, Custom" />
          </div>
        </div>
        <div className="flex justify-end gap-2 mt-5">
          <button onClick={onCancel} className="px-4 py-2 rounded border border-stone-300 text-sm">Cancel</button>
          <button onClick={() => onSave(name.trim(), sector.trim())} disabled={!name.trim()}
            className="px-4 py-2 rounded bg-violet-600 text-white text-sm disabled:opacity-50">Save template</button>
        </div>
      </div>
    </div>
  );
}

function VersionHistoryModal({ sheetId, onClose, onRestore }) {
  const [versions, setVersions] = useState(null);
  const [restoring, setRestoring] = useState(null);

  useEffect(() => {
    fetch(`/api/sheets/${sheetId}/versions`)
      .then((r) => r.json())
      .then((d) => setVersions(d.versions || []))
      .catch(() => setVersions([]));
  }, [sheetId]);

  const restore = async (versionId) => {
    if (!confirm("Restore this version? Current state will be auto-snapshotted first so you can undo.")) return;
    setRestoring(versionId);
    try {
      const res = await fetch(`/api/sheets/${sheetId}/versions/${versionId}/restore`, { method: "POST" });
      if (res.ok) onRestore();
      else alert("Restore failed");
    } finally { setRestoring(null); }
  };

  return (
    <div className="fixed inset-0 bg-black/40 grid place-items-center z-50 p-4" onClick={onClose}>
      <div className="bg-white rounded-lg shadow-xl max-w-lg w-full max-h-[80vh] overflow-hidden flex flex-col" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-5 border-b border-stone-200">
          <div className="flex items-center gap-2">
            <History className="w-5 h-5 text-violet-600" />
            <h3 className="font-serif text-xl text-stone-900">Version History</h3>
          </div>
          <button onClick={onClose} className="p-1 rounded hover:bg-stone-100"><X className="w-4 h-4" /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-5">
          {!versions ? (
            <div className="text-center py-8"><Loader2 className="w-5 h-5 animate-spin inline text-violet-600" /></div>
          ) : versions.length === 0 ? (
            <div className="text-center py-8 text-stone-500 text-sm">No versions saved yet. Use the Snapshot button to save one.</div>
          ) : (
            <div className="space-y-2">
              {versions.map((v) => (
                <div key={v.id} className="p-3 rounded-lg border border-stone-200 hover:border-violet-300 transition">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-stone-900">
                        {v.label || `Snapshot — ${new Date(v.createdAt).toLocaleString()}`}
                      </div>
                      <div className="text-xs text-stone-500 mt-1">
                        {v.rowCount} rows · by {v.user?.name || v.user?.email || "User"} · {new Date(v.createdAt).toLocaleString()}
                      </div>
                    </div>
                    <button onClick={() => restore(v.id)} disabled={restoring === v.id}
                      className="px-3 py-1.5 rounded border border-violet-300 text-violet-700 text-xs hover:bg-violet-50 disabled:opacity-50 flex items-center gap-1 whitespace-nowrap">
                      {restoring === v.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <RotateCcw className="w-3 h-3" />}
                      Restore
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
