"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Sector,
} from "recharts";
import {
  Save, Download, Plus, Trash2, Loader2, FileText, BarChart3, TrendingUp,
  PieChart as PieIcon, Check, ChevronDown, ArrowLeft, Sparkles, Share2, Link2, Copy
} from "lucide-react";
import ShareMenu from "../ShareMenu";

const PALETTE = ["#7c3aed", "#ec4899", "#06b6d4", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#3b82f6", "#84cc16", "#f97316"];

/* ─── helpers ─── */
function numVal(v) {
  return typeof v === "string" ? Number(v.replace(/[^0-9.-]/g, "")) : Number(v);
}
function fmt(n, isCurrency = false) {
  if (isNaN(n)) return "—";
  if (isCurrency) return n.toLocaleString("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
  if (Math.abs(n) >= 1_000_000) return (n / 1_000_000).toFixed(1) + "M";
  if (Math.abs(n) >= 1_000) return (n / 1_000).toFixed(1) + "K";
  return n.toLocaleString(undefined, { maximumFractionDigits: 2 });
}

/* ─── chart type options ─── */
const CHART_TYPES = [
  { id: "bar", label: "Bar", icon: BarChart3 },
  { id: "line", label: "Line", icon: TrendingUp },
  { id: "area", label: "Area", icon: TrendingUp },
  { id: "pie", label: "Pie", icon: PieIcon },
];

/* ─── Custom active shape for pie drill-down ─── */
function ActivePieShape(props) {
  const { cx, cy, innerRadius, outerRadius, startAngle, endAngle, fill, payload, percent, value } = props;
  return (
    <g>
      <text x={cx} y={cy - 10} dy={8} textAnchor="middle" fill="#1c1917" fontWeight="600" fontSize={14}>{payload.name}</text>
      <text x={cx} y={cy + 12} textAnchor="middle" fill="#78716c" fontSize={12}>{fmt(value)}</text>
      <text x={cx} y={cy + 28} textAnchor="middle" fill="#78716c" fontSize={11}>{(percent * 100).toFixed(1)}%</text>
      <Sector cx={cx} cy={cy} innerRadius={innerRadius} outerRadius={outerRadius + 8} startAngle={startAngle} endAngle={endAngle} fill={fill} />
    </g>
  );
}

export default function DashboardView({
  rows,
  fields,
  types,
  fileId,
  savedDashboards = [],
  onDashboardSaved,
  onSetDrillFilter,    // (column, value) → sets a quick filter in the parent
}) {
  const numericCols = fields.filter((f) => f.type === "number" || f.type === "currency").map((f) => f.name);
  const textCols = fields.filter((f) => f.type === "text" || f.type === "dropdown").map((f) => f.name);
  const dateCols = fields.filter((f) => f.type === "date").map((f) => f.name);

  // Config state
  const [groupBy, setGroupBy] = useState(textCols[0] || dateCols[0] || fields[0]?.name || "");
  const [metric, setMetric] = useState(numericCols[0] || "");
  const [chartType, setChartType] = useState("bar");
  const [colorIdx, setColorIdx] = useState(0);
  const [activePieIdx, setActivePieIdx] = useState(0);

  // Persistence
  const [dashName, setDashName] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [activeDashId, setActiveDashId] = useState(null);

  // PDF
  const [pdfLoading, setPdfLoading] = useState(false);

  // Share
  const [shareOpen, setShareOpen] = useState(false);
  const [shareLoading, setShareLoading] = useState(false);
  const [shareLink, setShareLink] = useState(null);

  // Auto-generate dashboards
  const [autoLoading, setAutoLoading] = useState(false);
  const [suggestions, setSuggestions] = useState(null);

  const autoGenerate = async () => {
    setAutoLoading(true); setSuggestions(null);
    try {
      const res = await fetch("/api/auto-dashboard", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fields: fields.map((f) => ({ name: f.name, type: f.type })),
          sample: rows.slice(0, 10),
          rowCount: rows.length,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setSuggestions(data.dashboards || []);
    } catch (e) { alert("Auto-generate failed: " + e.message); }
    finally { setAutoLoading(false); }
  };

  const applySuggestion = (s) => {
    setGroupBy(s.groupBy);
    setMetric(s.metric);
    if (s.chartType) setChartType(s.chartType);
    setDashName(s.name);
    setSuggestions(null);
  };

  const chartColor = PALETTE[colorIdx % PALETTE.length];

  /* ─── bar/area/line data ─── */
  const groupData = useMemo(() => {
    if (!groupBy || !metric) return [];
    const acc = {};
    for (const r of rows) {
      const k = String(r[groupBy] ?? "—").trim() || "—";
      const v = numVal(r[metric]);
      if (!isNaN(v)) acc[k] = (acc[k] || 0) + v;
    }
    return Object.entries(acc)
      .map(([name, value]) => ({ name, value: Math.round(value * 100) / 100 }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 12);
  }, [rows, groupBy, metric]);

  /* ─── date-series data ─── */
  const dateData = useMemo(() => {
    const dc = dateCols[0];
    if (!dc || !metric) return [];
    const acc = {};
    for (const r of rows) {
      const d = new Date(r[dc]);
      if (isNaN(d)) continue;
      const k = d.toISOString().slice(0, 7); // YYYY-MM
      const v = numVal(r[metric]);
      if (!isNaN(v)) acc[k] = (acc[k] || 0) + v;
    }
    return Object.entries(acc).map(([name, value]) => ({ name, value })).sort((a, b) => a.name.localeCompare(b.name));
  }, [rows, dateCols, metric]);

  /* ─── KPIs ─── */
  const kpis = useMemo(() => {
    const base = [{ label: "Total Records", value: rows.length.toLocaleString() }];
    if (!metric) return base;
    const nums = rows.map((r) => numVal(r[metric])).filter((n) => !isNaN(n));
    if (!nums.length) return base;
    const sum = nums.reduce((a, b) => a + b, 0);
    const isCurr = types[metric] === "currency";
    return [
      { label: "Total Records", value: rows.length.toLocaleString() },
      { label: `Total ${metric}`, value: fmt(sum, isCurr) },
      { label: `Average ${metric}`, value: fmt(sum / nums.length, isCurr) },
      { label: `Max ${metric}`, value: fmt(Math.max(...nums), isCurr) },
      { label: `Min ${metric}`, value: fmt(Math.min(...nums), isCurr) },
    ];
  }, [rows, metric, types]);

  /* ─── chart data selector ─── */
  const chartData = (chartType === "line" || chartType === "area") && dateData.length > 1 ? dateData : groupData;

  /* ─── drill-down handler ─── */
  const handleBarClick = (entry) => {
    if (!entry || !onSetDrillFilter) return;
    const value = entry.activePayload?.[0]?.payload?.name;
    if (value) onSetDrillFilter(groupBy, value);
  };

  const handlePieClick = (_, idx) => setActivePieIdx(idx);

  /* ─── save dashboard ─── */
  const saveDashboard = async () => {
    if (!dashName.trim()) return;
    setSaving(true);
    try {
      const config = { groupBy, metric, chartType, colorIdx };
      let res;
      if (activeDashId) {
        res = await fetch(`/api/dashboards/${activeDashId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: dashName, config }),
        });
      } else {
        res = await fetch("/api/dashboards", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ fileId, name: dashName, config }),
        });
        const data = await res.json();
        if (res.ok) setActiveDashId(data.dashboard.id);
      }
      if (res.ok) { setSaved(true); onDashboardSaved?.(); setTimeout(() => setSaved(false), 2500); }
    } finally { setSaving(false); }
  };

  /* ─── load saved dashboard ─── */
  const loadDashboard = (d) => {
    const c = d.config || {};
    if (c.groupBy) setGroupBy(c.groupBy);
    if (c.metric) setMetric(c.metric);
    if (c.chartType) setChartType(c.chartType);
    if (c.colorIdx !== undefined) setColorIdx(c.colorIdx);
    setActiveDashId(d.id);
    setDashName(d.name);
  };

  /* ─── PDF export ─── */
  const exportPDF = async () => {
    setPdfLoading(true);
    try {
      const res = await fetch(`/api/files/${fileId}/pdf`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: dashName || "Dashboard Report",
          stats: kpis,
          columns: fields.map((f) => f.name),
          sampleRows: rows,
        }),
      });
      const html = await res.text();
      const win = window.open("", "_blank");
      win.document.write(html);
      win.document.close();
      // Small delay then trigger print dialog
      setTimeout(() => { win.focus(); win.print(); }, 600);
    } catch (e) {
      alert("PDF export failed: " + e.message);
    } finally { setPdfLoading(false); }
  };

  /* ─── share dashboard ─── */
  const openShare = async () => {
    if (!activeDashId) {
      alert("Save the dashboard first, then share it.");
      return;
    }
    setShareLoading(true);
    try {
      const res = await fetch(`/api/dashboards/${activeDashId}/share`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ share: true }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      const url = `${window.location.origin}/share/${data.dashboard.shareToken}`;
      setShareLink(url);
      setShareOpen(true);
      onDashboardSaved?.();
    } catch (e) { alert("Share failed: " + e.message); }
    finally { setShareLoading(false); }
  };

  if (!fields.length) return <div className="p-6 text-stone-500">No data to visualize yet.</div>;

  return (
    <div className="p-6 space-y-5">
      {/* Header */}
      <div className="flex items-baseline justify-between flex-wrap gap-3">
        <div>
          <div className="text-xs uppercase tracking-widest text-stone-500">Step 04</div>
          <h2 className="font-serif text-3xl text-stone-900">Dashboard</h2>
        </div>
        <div className="flex gap-2 flex-wrap">
          {/* Saved dashboards dropdown */}
          {savedDashboards.length > 0 && (
            <div className="relative group">
              <button className="text-sm px-3 py-1.5 rounded border border-stone-300 bg-white hover:bg-stone-50 flex items-center gap-1">
                Saved <ChevronDown className="w-3 h-3" />
              </button>
              <div className="absolute right-0 mt-1 bg-white border border-stone-200 rounded-lg shadow-lg z-10 min-w-[180px] hidden group-hover:block">
                {savedDashboards.map((d) => (
                  <button key={d.id} onClick={() => loadDashboard(d)}
                    className={`w-full text-left px-3 py-2 text-sm hover:bg-stone-50 flex items-center justify-between ${activeDashId === d.id ? "text-violet-700 font-medium" : "text-stone-700"}`}>
                    {d.name}
                    {activeDashId === d.id && <Check className="w-3 h-3 text-violet-600" />}
                  </button>
                ))}
              </div>
            </div>
          )}
          <button onClick={autoGenerate} disabled={autoLoading}
            className="text-sm px-3 py-1.5 rounded border border-violet-300 bg-violet-50 text-violet-700 hover:bg-violet-100 flex items-center gap-1 disabled:opacity-50">
            {autoLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            AI Auto-generate
          </button>
          <button onClick={exportPDF} disabled={pdfLoading}
            className="text-sm px-3 py-1.5 rounded border border-stone-300 bg-white hover:bg-stone-50 flex items-center gap-1 disabled:opacity-50">
            {pdfLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileText className="w-3.5 h-3.5" />}
            Export PDF
          </button>
          {activeDashId && (
            <button onClick={openShare}
              className="text-sm px-3 py-1.5 rounded border border-stone-300 bg-white hover:bg-stone-50 flex items-center gap-1">
              <Share2 className="w-3.5 h-3.5" /> Share
            </button>
          )}
        </div>
      </div>

      {/* Config controls */}
      <div className="p-4 rounded-lg bg-white border border-stone-200">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {/* Metric */}
          {numericCols.length > 0 && (
            <div>
              <label className="text-xs text-stone-500 uppercase tracking-wider block mb-1">Metric</label>
              <select value={metric} onChange={(e) => setMetric(e.target.value)}
                className="w-full px-2 py-1.5 rounded border border-stone-300 bg-white text-sm">
                {numericCols.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
          )}

          {/* Group by */}
          <div>
            <label className="text-xs text-stone-500 uppercase tracking-wider block mb-1">Group by</label>
            <select value={groupBy} onChange={(e) => setGroupBy(e.target.value)}
              className="w-full px-2 py-1.5 rounded border border-stone-300 bg-white text-sm">
              {[...textCols, ...dateCols].map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>

          {/* Chart type */}
          <div>
            <label className="text-xs text-stone-500 uppercase tracking-wider block mb-1">Chart type</label>
            <div className="flex gap-1">
              {CHART_TYPES.map((t) => (
                <button key={t.id} onClick={() => setChartType(t.id)}
                  title={t.label}
                  className={`flex-1 py-1.5 rounded border text-xs flex items-center justify-center transition
                    ${chartType === t.id ? "bg-violet-600 border-violet-600 text-white" : "border-stone-300 bg-white hover:bg-stone-50 text-stone-600"}`}>
                  <t.icon className="w-3.5 h-3.5" />
                </button>
              ))}
            </div>
          </div>

          {/* Color */}
          <div>
            <label className="text-xs text-stone-500 uppercase tracking-wider block mb-1">Color</label>
            <div className="flex gap-1 flex-wrap">
              {PALETTE.slice(0, 6).map((c, i) => (
                <button key={c} onClick={() => setColorIdx(i)}
                  className={`w-6 h-6 rounded-full border-2 transition ${colorIdx === i ? "border-stone-900 scale-110" : "border-transparent hover:scale-105"}`}
                  style={{ background: c }} />
              ))}
            </div>
          </div>
        </div>

        {/* Save row */}
        <div className="flex gap-2 mt-3 pt-3 border-t border-stone-100">
          <input value={dashName} onChange={(e) => setDashName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && saveDashboard()}
            placeholder="Name this dashboard to save…"
            className="flex-1 px-3 py-1.5 rounded border border-stone-300 text-sm bg-white" />
          <button onClick={saveDashboard} disabled={!dashName.trim() || saving}
            className="px-3 py-1.5 rounded bg-violet-600 text-white text-sm hover:bg-violet-700 disabled:opacity-50 flex items-center gap-1">
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : saved ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
            {saved ? "Saved!" : "Save"}
          </button>
        </div>
      </div>

      {/* AI suggestion panel */}
      {suggestions && suggestions.length > 0 && (
        <div className="p-4 rounded-lg bg-gradient-to-br from-violet-50 to-fuchsia-50 border border-violet-200">
          <div className="flex items-center justify-between mb-2">
            <div className="text-xs uppercase tracking-wider text-violet-700 flex items-center gap-1">
              <Sparkles className="w-3 h-3" /> AI suggested {suggestions.length} dashboard{suggestions.length === 1 ? "" : "s"}
            </div>
            <button onClick={() => setSuggestions(null)} className="text-xs text-stone-500 hover:text-stone-900">Dismiss</button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            {suggestions.map((s, i) => (
              <button key={i} onClick={() => applySuggestion(s)}
                className="p-3 rounded-lg bg-white border border-violet-200 hover:border-violet-400 transition text-left">
                <div className="text-sm font-medium text-stone-900 mb-1">{s.name}</div>
                <div className="text-xs text-stone-500 mb-2">{s.metric} by {s.groupBy} · {s.chartType}</div>
                <div className="text-xs text-stone-600 italic">{s.why}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* KPI cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
        {kpis.map((k, i) => (
          <div key={i} className="p-4 rounded-lg bg-white border border-stone-200">
            <div className="text-[10px] text-stone-500 uppercase tracking-wider leading-tight">{k.label}</div>
            <div className="font-serif text-2xl text-stone-900 mt-1 leading-tight truncate">{k.value}</div>
          </div>
        ))}
      </div>

      {/* Main chart */}
      {chartData.length > 0 && (
        <div className="p-4 rounded-lg bg-white border border-stone-200">
          <div className="flex items-center justify-between mb-3">
            <div className="font-medium text-stone-900">
              {metric} by {groupBy}
              {chartType === "bar" && <span className="ml-2 text-xs text-stone-400">Click a bar to filter</span>}
            </div>
            <div className="text-xs text-stone-500">{chartData.length} groups</div>
          </div>
          <ResponsiveContainer width="100%" height={280}>
            {chartType === "pie" ? (
              <PieChart>
                <Pie
                  activeIndex={activePieIdx}
                  activeShape={ActivePieShape}
                  data={groupData.slice(0, 8)}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={60}
                  outerRadius={100}
                  onClick={handlePieClick}
                >
                  {groupData.slice(0, 8).map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                </Pie>
                <Tooltip /><Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            ) : chartType === "area" ? (
              <AreaChart data={chartData} onClick={handleBarClick}>
                <defs>
                  <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={chartColor} stopOpacity={0.25} />
                    <stop offset="95%" stopColor={chartColor} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} angle={-25} textAnchor="end" height={60} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area type="monotone" dataKey="value" stroke={chartColor} fill="url(#areaGrad)" strokeWidth={2} />
              </AreaChart>
            ) : chartType === "line" ? (
              <LineChart data={chartData} onClick={handleBarClick}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} angle={-25} textAnchor="end" height={60} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line type="monotone" dataKey="value" stroke={chartColor} strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} />
              </LineChart>
            ) : (
              <BarChart data={chartData} onClick={handleBarClick}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} angle={-25} textAnchor="end" height={60} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip cursor={{ fill: "#f5f5f4" }} />
                <Bar dataKey="value" fill={chartColor} radius={[4, 4, 0, 0]}
                  label={chartData.length <= 6 ? { position: "top", fontSize: 10, fill: "#78716c" } : false} />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      )}

      {/* Date trend (shown as a secondary chart if we have date data and main chart is bar/pie) */}
      {dateData.length > 1 && chartType !== "line" && chartType !== "area" && (
        <div className="p-4 rounded-lg bg-white border border-stone-200">
          <div className="font-medium text-stone-900 mb-3">{metric} trend over time</div>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={dateData}>
              <defs>
                <linearGradient id="trendGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ec4899" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#ec4899" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
              <XAxis dataKey="name" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip />
              <Area type="monotone" dataKey="value" stroke="#ec4899" fill="url(#trendGrad)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Drill-down hint */}
      {onSetDrillFilter && chartType === "bar" && (
        <div className="text-xs text-stone-400 text-center">
          💡 Click any bar to filter the whole workspace to just that group
        </div>
      )}

      {shareOpen && shareLink && (
        <ShareMenu
          title={dashName || "Dashboard"}
          url={shareLink}
          description={`Dashboard from your ExcelMind file`}
          extraSummary={`${kpis.length} KPIs · ${chartData.length} groups in ${chartType} chart`}
          onClose={() => setShareOpen(false)}
        />
      )}
    </div>
  );
}
