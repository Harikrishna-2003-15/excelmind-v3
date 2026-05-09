"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { UserButton, useUser } from "@clerk/nextjs";
import { Loader2, Settings as SettingsIcon, Search } from "lucide-react";

import Sidebar from "./Sidebar";
import NotificationBell from "./NotificationBell";
import GlobalSearchModal from "./GlobalSearchModal";
import OnboardingTour from "./OnboardingTour";
import KeyboardShortcutsModal from "./KeyboardShortcutsModal";
import FilesView from "./views/FilesView";
import UploadView from "./views/UploadView";
import TemplatesView from "./views/TemplatesView";
import EditSheetsView from "./views/EditSheetsView";
import QualityView from "./views/QualityView";
import PredictiveView from "./views/PredictiveView";
import PivotView from "./views/PivotView";
import KanbanView from "./views/KanbanView";
import CalendarView from "./views/CalendarView";
import FormsView from "./views/FormsView";
import { DataView, CleanView, FilterView, DashboardView, InsightsView, ExportView } from "./views/AnalysisViews";

import { applyFilters, profileSheet } from "@/lib/dataEngine";

export default function App() {
  const { user: clerkUser, isLoaded } = useUser();
  const [view, setView] = useState("files");
  const [data, setData] = useState(null);
  // data shape: { file, sheets: [...] } where each sheet has { id, name, fields, rows }

  const [currentSheetId, setCurrentSheetId] = useState(null);
  const [filters, setFilters] = useState([]);
  const [globalLogic, setGlobalLogic] = useState("AND");
  const [savedViews, setSavedViews] = useState([]);
  const [savedDashboards, setSavedDashboards] = useState([]);
  const [error, setError] = useState("");
  const [highlightedRow, setHighlightedRow] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [loading, setLoading] = useState(false);

  // Active sheet (the one Filter/Dashboard/Insights operate on)
  const currentSheet = useMemo(() => {
    if (!data) return null;
    return data.sheets.find((s) => s.id === currentSheetId) || data.sheets[0] || null;
  }, [data, currentSheetId]);

  // Derive types and profile from the current sheet
  const { types, profile } = useMemo(() => {
    if (!currentSheet) return { types: {}, profile: {} };
    return profileSheet(currentSheet.rows, currentSheet.fields);
  }, [currentSheet]);

  const filtered = useMemo(() => {
    if (!currentSheet) return [];
    return applyFilters(currentSheet.rows, filters, types, globalLogic);
  }, [currentSheet, filters, types, globalLogic]);

  const refreshViews = useCallback(async () => {
    if (!data?.file?.id) return;
    const [vRes, dRes] = await Promise.all([
      fetch(`/api/filter-views?fileId=${data.file.id}`),
      fetch(`/api/dashboards?fileId=${data.file.id}`),
    ]);
    if (vRes.ok) { const d = await vRes.json(); setSavedViews(d.views); }
    if (dRes.ok) { const d = await dRes.json(); setSavedDashboards(d.dashboards); }
  }, [data?.file?.id]);

  useEffect(() => { refreshViews(); }, [refreshViews]);

  // Check onboarding state on first load
  useEffect(() => {
    fetch("/api/onboarding")
      .then((r) => r.ok ? r.json() : null)
      .then((d) => {
        if (d?.state && !d.state.tourCompleted) setShowOnboarding(true);
      })
      .catch(() => {});
  }, []);

  // Cmd/Ctrl+K opens global search; Cmd/Ctrl+/ opens shortcuts panel
  useEffect(() => {
    const handler = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      } else if ((e.metaKey || e.ctrlKey) && e.key === "/") {
        e.preventDefault();
        setShortcutsOpen(true);
      } else if (e.key === "Escape") {
        if (searchOpen) setSearchOpen(false);
        if (shortcutsOpen) setShortcutsOpen(false);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [searchOpen, shortcutsOpen]);

  /* ---------- file actions ---------- */

  const openFile = useCallback(async (fileId) => {
    setLoading(true); setError("");
    try {
      const res = await fetch(`/api/files/${fileId}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not open file");

      setData({ file: json.file, sheets: json.sheets, _domain: json.domain });
      setCurrentSheetId(json.sheets[0]?.id || null);
      setSavedViews(json.filterViews || []);
      setSavedDashboards(json.dashboards || []);
      setFilters([]);

      // For TEMPLATE files default to the editor; for uploaded files, show data view
      setView(json.file.source === "TEMPLATE" ? "edit" : "data");
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, []);

  const uploadFile = useCallback(async (file) => {
    if (!file) return;
    setLoading(true); setError("");
    try {
      const fd = new FormData(); fd.append("file", file);
      const res = await fetch("/api/files/upload", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Upload failed");

      // After upload, re-fetch the canonical shape (with sheets array) for consistency
      await openFile(json.file.id);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, [openFile]);

  const reloadCurrentFile = useCallback(async () => {
    if (data?.file?.id) await openFile(data.file.id);
  }, [data?.file?.id, openFile]);

  // After EditSheetsView modifies sheets (add/rename/delete/edit), re-pull canonical state
  const handleSheetsChanged = useCallback(async () => {
    if (!data?.file?.id) return;
    const res = await fetch(`/api/files/${data.file.id}`);
    if (res.ok) {
      const json = await res.json();
      setData((d) => ({ ...d, sheets: json.sheets }));
    }
  }, [data?.file?.id]);

  const closeFile = () => {
    setData(null); setCurrentSheetId(null); setFilters([]); setSavedViews([]); setSavedDashboards([]);
    setView("files");
  };

  /* ---------- in-memory clean (uploads only — template sheets edit via grid) ---------- */
  const applyClean = (cleanedRows) => {
    if (!data || !currentSheet) return;
    setData((d) => ({
      ...d,
      sheets: d.sheets.map((s) => s.id === currentSheet.id ? { ...s, rows: cleanedRows } : s),
    }));
  };

  if (!isLoaded) {
    return <div className="min-h-screen grid place-items-center"><Loader2 className="w-8 h-8 text-violet-600 animate-spin" /></div>;
  }

  const isTemplateFile = data?.file?.source === "TEMPLATE";
  const fields = currentSheet?.fields || [];
  const columns = fields.map((f) => f.name);
  const rows = currentSheet?.rows || [];

  return (
    <div className="min-h-screen bg-stone-100 flex">
      <Sidebar view={view} setView={setView} hasData={!!data} isTemplateFile={isTemplateFile} />

      <main className="flex-1 overflow-auto flex flex-col">
        <div className="h-14 bg-white border-b border-stone-200 px-6 flex items-center justify-between shrink-0">
          <div className="text-sm text-stone-600 truncate">
            {data
              ? <>
                  Working on <span className="font-medium text-stone-900">{data.file.filename}</span>
                  {currentSheet && <> · sheet <span className="font-medium">{currentSheet.name}</span></>}
                  {!isTemplateFile && <> · {filtered.length.toLocaleString()} of {rows.length.toLocaleString()} rows</>}
                </>
              : <>Welcome, <span className="font-medium text-stone-900">{clerkUser?.firstName || clerkUser?.emailAddresses?.[0]?.emailAddress}</span></>}
          </div>
          <div className="flex gap-2 items-center">
            {data && <button onClick={closeFile} className="text-sm px-3 py-1.5 rounded border border-stone-300 hover:bg-stone-50">Close file</button>}
            <button onClick={() => setSearchOpen(true)}
              className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-md border border-stone-300 hover:bg-stone-50 text-sm text-stone-500 min-w-[200px]"
              title="Search (Ctrl+K)">
              <Search className="w-4 h-4" />
              <span>Search files…</span>
              <kbd className="ml-auto px-1.5 py-0.5 rounded bg-stone-100 border border-stone-200 text-[10px]">⌘K</kbd>
            </button>
            <button onClick={() => setSearchOpen(true)}
              className="md:hidden p-2 rounded-md hover:bg-stone-100 text-stone-600" title="Search">
              <Search className="w-5 h-5" />
            </button>
            <NotificationBell />
            <button onClick={() => window.location.href = "/settings/plan"}
              className="p-2 rounded-md hover:bg-stone-100 text-stone-600" title="Settings">
              <SettingsIcon className="w-5 h-5" />
            </button>
            <UserButton afterSignOutUrl="/sign-in" />
          </div>
        </div>

        {/* For template files, when on Filter/Dashboard/Insights, also show a sheet picker */}
        {data && data.sheets?.length > 1 && ["filter", "dashboard", "insights", "data", "export", "clean", "quality", "predict", "pivot", "kanban", "calendar", "forms"].includes(view) && (
          <div className="bg-stone-50 border-b border-stone-200 px-6 py-2 flex items-center gap-2 text-sm">
            <span className="text-stone-500">Sheet:</span>
            <select
              value={currentSheetId || ""}
              onChange={(e) => setCurrentSheetId(e.target.value)}
              className="px-2 py-1 rounded border border-stone-300 bg-white"
            >
              {data.sheets.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
        )}

        <div className="flex-1 min-h-0">
          {view === "files" && <FilesView onOpen={openFile} />}
          {view === "templates" && <TemplatesView onCreateFile={openFile} />}
          {view === "upload" && <UploadView onLoad={uploadFile} error={error} loading={loading} />}

          {data && view === "edit" && (
            <EditSheetsView
              file={data.file}
              sheets={data.sheets}
              onSheetsChange={handleSheetsChanged}
              onReload={reloadCurrentFile}
              highlightedRow={highlightedRow}
              clearHighlight={() => setHighlightedRow(null)}
            />
          )}

          {data && currentSheet && view === "data" && (
            <DataView rows={rows} fields={fields} types={types} profile={profile} domain={data._domain} />
          )}
          {data && currentSheet && view === "clean" && (
            <CleanView rows={rows} columns={columns} types={types} onApply={applyClean} />
          )}
          {data && currentSheet && view === "quality" && (
            <QualityView
              rows={rows}
              fields={fields}
              onJumpToRow={(idx) => {
                setHighlightedRow(idx);
                if (isTemplateFile) setView("edit");
                else setView("data");
              }}
            />
          )}
          {data && currentSheet && view === "filter" && (
            <FilterView
              rows={rows} columns={columns} types={types}
              filters={filters} setFilters={setFilters}
              globalLogic={globalLogic} setGlobalLogic={setGlobalLogic}
              filtered={filtered} fileId={data.file.id}
              savedViews={savedViews} refreshViews={refreshViews}
            />
          )}
          {data && currentSheet && view === "dashboard" && (
            <DashboardView
              rows={filtered}
              fields={fields}
              types={types}
              fileId={data.file.id}
              savedDashboards={savedDashboards}
              onDashboardSaved={refreshViews}
              onSetDrillFilter={(column, value) => {
                setFilters([{ id: Date.now(), column, op: "equals", value, value2: "" }]);
                setGlobalLogic("AND");
                setView("filter");
              }}
            />
          )}
          {data && currentSheet && view === "predict" && (
            <PredictiveView rows={filtered.length > 0 ? filtered : rows} fields={fields} types={types} />
          )}
          {data && currentSheet && view === "pivot" && (
            <PivotView rows={filtered.length > 0 ? filtered : rows} fields={fields} types={types} />
          )}
          {data && currentSheet && view === "kanban" && (
            <KanbanView
              rows={filtered.length > 0 ? filtered : rows}
              fields={fields}
              types={types}
              onUpdateRow={async (rowIdx, newRow) => {
                const updatedRows = [...currentSheet.rows];
                updatedRows[rowIdx] = newRow;
                await fetch(`/api/sheets/${currentSheet.id}`, {
                  method: "PATCH", headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ rows: updatedRows }),
                });
                handleSheetsChanged();
              }}
            />
          )}
          {data && currentSheet && view === "calendar" && (
            <CalendarView rows={filtered.length > 0 ? filtered : rows} fields={fields} />
          )}
          {data && currentSheet && view === "forms" && (
            <FormsView currentSheet={currentSheet} file={data.file} />
          )}
          {data && currentSheet && view === "insights" && (
            <InsightsView rows={filtered} fields={fields} types={types} profile={profile} domain={data._domain} fileId={data.file.id} />
          )}
          {data && currentSheet && view === "export" && (
            <ExportView columns={columns} filtered={filtered} fileId={data.file.id} isTemplateFile={isTemplateFile} />
          )}
        </div>
      </main>

      {searchOpen && (
        <GlobalSearchModal
          onClose={() => setSearchOpen(false)}
          onPick={(r) => {
            openFile(r.fileId).then(() => {
              if (r.kind === "row" && r.rowIndex !== undefined) {
                setHighlightedRow(r.rowIndex);
              }
            });
          }}
        />
      )}

      {shortcutsOpen && <KeyboardShortcutsModal onClose={() => setShortcutsOpen(false)} />}

      {showOnboarding && <OnboardingTour onComplete={() => setShowOnboarding(false)} />}
    </div>
  );
}
