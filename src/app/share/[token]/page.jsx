"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BarChart, Bar, LineChart, Line, AreaChart, Area, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from "recharts";
import { Loader2, AlertCircle, FileSpreadsheet } from "lucide-react";

const PALETTE = ["#7c3aed", "#ec4899", "#06b6d4", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#3b82f6"];

export default function PublicDashboardPage({ params }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/public/dashboards/${params.token}`)
      .then((r) => r.json().then((d) => ({ ok: r.ok, data: d })))
      .then(({ ok, data }) => {
        if (!ok) setError(data.error || "Could not load dashboard");
        else setData(data);
      })
      .catch((e) => setError(e.message));
  }, [params.token]);

  if (error) {
    return (
      <div className="min-h-screen grid place-items-center bg-stone-100 p-4">
        <div className="max-w-md text-center bg-white rounded-lg border border-stone-200 p-8">
          <AlertCircle className="w-10 h-10 text-red-500 mx-auto mb-3" />
          <h1 className="font-serif text-2xl text-stone-900 mb-2">Dashboard unavailable</h1>
          <p className="text-sm text-stone-600">{error}</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return <div className="min-h-screen grid place-items-center"><Loader2 className="w-6 h-6 animate-spin text-violet-600" /></div>;
  }

  return <DashboardRender {...data} />;
}

function DashboardRender({ dashboard, sheet, file }) {
  const config = dashboard.config || {};
  const { groupBy, metric, chartType = "bar", colorIdx = 0 } = config;
  const fields = sheet.fields || [];
  const rows = sheet.rows || [];
  const types = Object.fromEntries(fields.map((f) => [f.name, f.type]));
  const chartColor = PALETTE[colorIdx % PALETTE.length];

  const numVal = (v) => typeof v === "string" ? Number(v.replace(/[^0-9.-]/g, "")) : Number(v);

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

  const kpis = useMemo(() => {
    if (!metric) return [{ label: "Records", value: rows.length.toLocaleString() }];
    const nums = rows.map((r) => numVal(r[metric])).filter((n) => !isNaN(n));
    if (!nums.length) return [{ label: "Records", value: rows.length.toLocaleString() }];
    const sum = nums.reduce((a, b) => a + b, 0);
    return [
      { label: "Total Records", value: rows.length.toLocaleString() },
      { label: `Total ${metric}`, value: sum.toLocaleString(undefined, { maximumFractionDigits: 0 }) },
      { label: `Average ${metric}`, value: (sum / nums.length).toLocaleString(undefined, { maximumFractionDigits: 2 }) },
      { label: `Max ${metric}`, value: Math.max(...nums).toLocaleString() },
    ];
  }, [rows, metric]);

  return (
    <div className="min-h-screen bg-stone-100">
      {/* Header */}
      <div className="bg-white border-b border-stone-200">
        <div className="max-w-6xl mx-auto px-6 py-5 flex items-center justify-between flex-wrap gap-3">
          <div>
            <div className="text-xs uppercase tracking-widest text-stone-500">Shared dashboard</div>
            <h1 className="font-serif text-2xl text-stone-900">{dashboard.name}</h1>
            <div className="text-xs text-stone-500 mt-0.5">
              From <span className="font-medium">{file.name}</span> · {sheet.name}
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs text-stone-500">
            <FileSpreadsheet className="w-4 h-4 text-violet-500" />
            <a href="/" className="text-violet-600 hover:text-violet-800">ExcelMind AI</a>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-6 space-y-5">
        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {kpis.map((k, i) => (
            <div key={i} className="p-4 rounded-lg bg-white border border-stone-200">
              <div className="text-[10px] text-stone-500 uppercase tracking-wider">{k.label}</div>
              <div className="font-serif text-2xl text-stone-900 mt-1">{k.value}</div>
            </div>
          ))}
        </div>

        {/* Main chart */}
        {groupData.length > 0 && (
          <div className="p-4 rounded-lg bg-white border border-stone-200">
            <div className="font-medium text-stone-900 mb-3">{metric} by {groupBy}</div>
            <ResponsiveContainer width="100%" height={320}>
              {chartType === "pie" ? (
                <PieChart>
                  <Pie data={groupData.slice(0, 8)} dataKey="value" nameKey="name" innerRadius={60} outerRadius={110}>
                    {groupData.slice(0, 8).map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                  </Pie>
                  <Tooltip /><Legend />
                </PieChart>
              ) : chartType === "area" ? (
                <AreaChart data={groupData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} angle={-25} textAnchor="end" height={60} />
                  <YAxis tick={{ fontSize: 11 }} /><Tooltip />
                  <Area type="monotone" dataKey="value" stroke={chartColor} fill={chartColor} fillOpacity={0.3} strokeWidth={2} />
                </AreaChart>
              ) : chartType === "line" ? (
                <LineChart data={groupData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} angle={-25} textAnchor="end" height={60} />
                  <YAxis tick={{ fontSize: 11 }} /><Tooltip />
                  <Line type="monotone" dataKey="value" stroke={chartColor} strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              ) : (
                <BarChart data={groupData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} angle={-25} textAnchor="end" height={60} />
                  <YAxis tick={{ fontSize: 11 }} /><Tooltip />
                  <Bar dataKey="value" fill={chartColor} radius={[4, 4, 0, 0]} />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        )}

        <div className="text-xs text-stone-400 text-center pt-4">
          Read-only view · Anyone with this link can see this dashboard
        </div>
      </div>
    </div>
  );
}
