"use client";

import { useMemo, useState } from "react";
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";

/**
 * Calendar view.
 *
 * Shows date-typed records on a month grid. Excel doesn't have this — you'd
 * have to manually build a pivoted year-month table. Here it's automatic.
 */
export default function CalendarView({ rows, fields }) {
  const dateFields = fields.filter((f) => f.type === "date");
  const [dateField, setDateField] = useState(dateFields[0]?.name || "");
  const [view, setView] = useState(new Date()); // anchor month

  const titleField = fields.find((f) => f.type === "text" && f.name !== dateField)?.name || fields[0]?.name;

  const events = useMemo(() => {
    if (!dateField) return new Map();
    const m = new Map();
    rows.forEach((r, idx) => {
      const raw = r[dateField];
      if (!raw) return;
      const d = new Date(raw);
      if (isNaN(d)) return;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      const list = m.get(key) || [];
      list.push({ ...r, _idx: idx });
      m.set(key, list);
    });
    return m;
  }, [rows, dateField]);

  const monthGrid = useMemo(() => {
    const year = view.getFullYear();
    const month = view.getMonth();
    const firstOfMonth = new Date(year, month, 1);
    const startDayOfWeek = firstOfMonth.getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells = [];
    // Leading empty cells
    for (let i = 0; i < startDayOfWeek; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const date = new Date(year, month, d);
      const key = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      cells.push({ date, key, day: d });
    }
    // Trailing to fill rows of 7
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [view]);

  if (!fields.length) return <div className="p-6 text-stone-500">No data yet.</div>;
  if (!dateFields.length) {
    return (
      <div className="p-6 max-w-3xl">
        <h2 className="font-serif text-3xl text-stone-900 mb-1">Calendar</h2>
        <div className="p-12 text-center bg-white rounded-lg border border-stone-200">
          <Calendar className="w-10 h-10 text-stone-300 mx-auto mb-3" />
          <div className="text-stone-700">Calendar view needs a date column</div>
          <div className="text-sm text-stone-500 mt-1">Add a date field to your sheet first.</div>
        </div>
      </div>
    );
  }

  const monthName = view.toLocaleString("default", { month: "long", year: "numeric" });
  const today = new Date(); today.setHours(0, 0, 0, 0);

  return (
    <div className="p-6 max-w-6xl">
      <div className="flex items-baseline justify-between mb-5 flex-wrap gap-3">
        <div>
          <div className="text-xs uppercase tracking-widest text-stone-500">Visualize</div>
          <h2 className="font-serif text-3xl text-stone-900">Calendar</h2>
        </div>
        <div className="flex items-center gap-2">
          <select value={dateField} onChange={(e) => setDateField(e.target.value)}
            className="px-2 py-1.5 rounded border border-stone-300 bg-white text-sm">
            {dateFields.map((f) => <option key={f.name}>{f.name}</option>)}
          </select>
          <div className="flex items-center gap-1 bg-white rounded-md border border-stone-300">
            <button onClick={() => setView(new Date(view.getFullYear(), view.getMonth() - 1, 1))}
              className="p-1.5 hover:bg-stone-50 rounded-l-md">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button onClick={() => setView(new Date())}
              className="px-3 py-1.5 text-xs hover:bg-stone-50 border-x border-stone-200">
              Today
            </button>
            <button onClick={() => setView(new Date(view.getFullYear(), view.getMonth() + 1, 1))}
              className="p-1.5 hover:bg-stone-50 rounded-r-md">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg border border-stone-200 overflow-hidden">
        <div className="px-4 py-3 border-b border-stone-200 bg-stone-50">
          <div className="font-serif text-xl text-stone-900">{monthName}</div>
        </div>

        <div className="grid grid-cols-7 border-b border-stone-200 bg-stone-50">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
            <div key={d} className="px-2 py-2 text-xs uppercase tracking-wider text-stone-500 text-center">{d}</div>
          ))}
        </div>

        <div className="grid grid-cols-7">
          {monthGrid.map((cell, idx) => {
            if (!cell) return <div key={idx} className="border-r border-b border-stone-100 bg-stone-50/30 min-h-[100px]" />;
            const dayEvents = events.get(cell.key) || [];
            const isToday = cell.date.getTime() === today.getTime();
            return (
              <div key={cell.key} className={`border-r border-b border-stone-100 min-h-[100px] p-2 ${isToday ? "bg-violet-50/40" : "bg-white"}`}>
                <div className={`text-xs font-medium mb-1 ${isToday ? "text-violet-700" : "text-stone-600"}`}>
                  {cell.day}
                </div>
                <div className="space-y-1">
                  {dayEvents.slice(0, 3).map((ev, i) => (
                    <div key={i} className="text-[11px] px-1.5 py-0.5 rounded bg-violet-100 text-violet-800 truncate" title={String(ev[titleField] ?? "")}>
                      {String(ev[titleField] ?? "(untitled)")}
                    </div>
                  ))}
                  {dayEvents.length > 3 && (
                    <div className="text-[10px] text-stone-500">+{dayEvents.length - 3} more</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
