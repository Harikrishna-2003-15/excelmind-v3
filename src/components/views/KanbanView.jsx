"use client";

import { useMemo, useState } from "react";
import { Layers, Plus, MoreHorizontal, GripVertical } from "lucide-react";

/**
 * Kanban view.
 *
 * Solves the Excel pain: "I want to manage tasks/leads/tickets visually,
 * not as rows in a table." Auto-detects a status field (dropdown) and renders
 * one column per option with cards underneath.
 */
export default function KanbanView({ rows, fields, onUpdateRow, types }) {
  // Find the best candidate status field
  const dropdownFields = fields.filter((f) => f.type === "dropdown" && f.options?.length);
  const [statusField, setStatusField] = useState(() => {
    // Prefer fields named like "status", "stage", etc.
    const preferred = dropdownFields.find((f) =>
      /\b(status|stage|state|phase)\b/i.test(f.name)
    );
    return preferred?.name || dropdownFields[0]?.name || "";
  });

  // Pick a title field: first text field, fall back to first field
  const titleField = fields.find((f) => f.type === "text")?.name || fields[0]?.name;

  // Pick a few additional preview fields (max 3)
  const previewFields = fields
    .filter((f) => f.name !== statusField && f.name !== titleField)
    .slice(0, 3)
    .map((f) => f.name);

  const [dragData, setDragData] = useState(null); // { rowIdx, fromStatus }

  const columns = useMemo(() => {
    if (!statusField) return [];
    const field = fields.find((f) => f.name === statusField);
    if (!field) return [];

    const grouped = {};
    for (const opt of field.options || []) grouped[opt] = [];
    grouped["—"] = []; // unassigned

    rows.forEach((row, idx) => {
      const v = row[statusField];
      const k = (v && grouped[v] !== undefined) ? v : "—";
      grouped[k].push({ ...row, _idx: idx });
    });

    return Object.entries(grouped).map(([name, cards]) => ({ name, cards }));
  }, [rows, fields, statusField]);

  const onDrop = (toStatus) => {
    if (!dragData || !onUpdateRow) return;
    const newRow = { ...rows[dragData.rowIdx], [statusField]: toStatus === "—" ? "" : toStatus };
    onUpdateRow(dragData.rowIdx, newRow);
    setDragData(null);
  };

  if (!fields.length) return <div className="p-6 text-stone-500">No data yet.</div>;
  if (!dropdownFields.length) {
    return (
      <div className="p-6 max-w-3xl">
        <h2 className="font-serif text-3xl text-stone-900 mb-1">Kanban Board</h2>
        <div className="p-12 text-center bg-white rounded-lg border border-stone-200">
          <Layers className="w-10 h-10 text-stone-300 mx-auto mb-3" />
          <div className="text-stone-700">Kanban needs a dropdown column</div>
          <div className="text-sm text-stone-500 mt-1">Add a status/stage field to your sheet first.</div>
        </div>
      </div>
    );
  }

  const statusOptions = fields.find((f) => f.name === statusField)?.options || [];
  const PALETTE = ["#7c3aed", "#ec4899", "#06b6d4", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#3b82f6"];

  return (
    <div className="p-6">
      <div className="flex items-baseline justify-between mb-5 flex-wrap gap-2">
        <div>
          <div className="text-xs uppercase tracking-widest text-stone-500">Visualize</div>
          <h2 className="font-serif text-3xl text-stone-900">Kanban Board</h2>
          <p className="text-stone-600 text-sm mt-1">Drag cards between columns to update their status.</p>
        </div>
        <div>
          <label className="text-xs text-stone-500 uppercase tracking-wider block mb-1">Group by</label>
          <select value={statusField} onChange={(e) => setStatusField(e.target.value)}
            className="px-2 py-1.5 rounded border border-stone-300 bg-white text-sm">
            {dropdownFields.map((f) => <option key={f.name}>{f.name}</option>)}
          </select>
        </div>
      </div>

      <div className="flex gap-3 overflow-x-auto pb-3" style={{ minHeight: "60vh" }}>
        {columns.map((col, colIdx) => {
          const color = col.name === "—" ? "#a8a29e" : PALETTE[statusOptions.indexOf(col.name) % PALETTE.length] || "#7c3aed";
          return (
            <div key={col.name}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => onDrop(col.name)}
              className="flex-shrink-0 w-72 bg-stone-50 rounded-lg p-3 border border-stone-200">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full" style={{ background: color }} />
                  <div className="font-medium text-stone-900 text-sm">{col.name}</div>
                  <span className="text-xs text-stone-500">{col.cards.length}</span>
                </div>
              </div>
              <div className="space-y-2">
                {col.cards.map((card) => (
                  <div key={card._idx}
                    draggable
                    onDragStart={() => setDragData({ rowIdx: card._idx, fromStatus: col.name })}
                    onDragEnd={() => setDragData(null)}
                    className="p-3 bg-white rounded-md border border-stone-200 hover:border-violet-300 cursor-grab active:cursor-grabbing transition shadow-sm">
                    <div className="flex items-start gap-1">
                      <GripVertical className="w-3 h-3 text-stone-300 mt-1 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-stone-900 truncate">
                          {String(card[titleField] ?? "(untitled)")}
                        </div>
                        {previewFields.length > 0 && (
                          <div className="mt-1.5 space-y-0.5 text-xs text-stone-600">
                            {previewFields.map((fname) => {
                              const v = card[fname];
                              if (v === null || v === undefined || v === "") return null;
                              return (
                                <div key={fname} className="truncate">
                                  <span className="text-stone-400">{fname}:</span> {String(v)}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
                {col.cards.length === 0 && (
                  <div className="p-3 text-center text-xs text-stone-400 border-2 border-dashed border-stone-200 rounded">
                    Drop here
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
