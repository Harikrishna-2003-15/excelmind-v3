"use client";

import { Upload, Database, Filter, BarChart3, Sparkles, Download, Wand2, FileSpreadsheet, FolderOpen, LayoutTemplate, Edit3, ShieldCheck, TrendingUp, Table, Trello, Calendar as CalendarIcon, FileText } from "lucide-react";

export default function Sidebar({ view, setView, hasData, isTemplateFile }) {
  const items = [
    { id: "files", label: "My Files", icon: FolderOpen },
    { id: "templates", label: "New from Template", icon: LayoutTemplate },
    { id: "upload", label: "Upload", icon: Upload },
    { id: "data", label: "Data", icon: Database, gated: true },
    { id: "edit", label: "Edit Sheets", icon: Edit3, gated: true },
    { id: "clean", label: "Clean", icon: Wand2, gated: true },
    { id: "quality", label: "Quality Scan", icon: ShieldCheck, gated: true },
    { id: "filter", label: "Filter", icon: Filter, gated: true },
    { id: "kanban", label: "Kanban", icon: Trello, gated: true },
    { id: "calendar", label: "Calendar", icon: CalendarIcon, gated: true },
    { id: "pivot", label: "Pivot Table", icon: Table, gated: true },
    { id: "dashboard", label: "Dashboard", icon: BarChart3, gated: true },
    { id: "predict", label: "Forecast", icon: TrendingUp, gated: true },
    { id: "insights", label: "AI Insights", icon: Sparkles, gated: true },
    { id: "forms", label: "Public Forms", icon: FileText, gated: true },
    { id: "export", label: "Export", icon: Download, gated: true },
  ];

  return (
    <aside className="w-56 bg-stone-950 text-stone-200 min-h-screen flex flex-col border-r border-stone-800">
      <div className="p-5 border-b border-stone-800">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-md bg-gradient-to-br from-violet-500 to-fuchsia-500 grid place-items-center">
            <FileSpreadsheet className="w-4 h-4 text-white" />
          </div>
          <div>
            <div className="font-serif text-lg leading-none">ExcelMind</div>
            <div className="text-[10px] tracking-[0.2em] text-stone-500 uppercase">AI Enterprise</div>
          </div>
        </div>
      </div>
      <nav className="flex-1 p-3 space-y-1">
        {items.map((it) => {
          const disabledByGate = it.gated && !hasData;
          const disabledByMode = it.templateOnly && !isTemplateFile;
          const disabled = disabledByGate || disabledByMode;
          const active = view === it.id;
          return (
            <button
              key={it.id}
              disabled={disabled}
              onClick={() => setView(it.id)}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm transition
                ${active ? "bg-violet-500/20 text-violet-200 border border-violet-500/30" : "hover:bg-stone-900 border border-transparent"}
                ${disabled ? "opacity-40 cursor-not-allowed" : ""}`}
            >
              <it.icon className="w-4 h-4" />
              <span>{it.label}</span>
            </button>
          );
        })}
      </nav>
      <div className="p-3 border-t border-stone-800 text-xs text-stone-500">
        <div className="px-3 py-2 rounded-md bg-stone-900/50">
          <div className="text-stone-400 mb-1">Free plan</div>
          <button className="text-violet-400 hover:text-violet-300">Upgrade to Pro →</button>
        </div>
      </div>
    </aside>
  );
}
