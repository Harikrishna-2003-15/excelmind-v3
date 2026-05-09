"use client";

import { useState } from "react";
import { Plus, X, Copy, Edit2, Loader2 } from "lucide-react";

export default function SheetTabs({ sheets, currentSheetId, onSelect, onAdd, onRename, onDuplicate, onDelete, busy }) {
  const [renaming, setRenaming] = useState(null); // sheet id being renamed
  const [tempName, setTempName] = useState("");

  const beginRename = (sheet) => {
    setRenaming(sheet.id);
    setTempName(sheet.name);
  };
  const commitRename = async () => {
    if (renaming && tempName.trim()) {
      await onRename(renaming, tempName.trim());
    }
    setRenaming(null);
  };

  return (
    <div className="flex items-end border-b border-stone-200 bg-white px-4 overflow-x-auto">
      {sheets.map((sheet) => {
        const isActive = sheet.id === currentSheetId;
        const isRenaming = renaming === sheet.id;
        return (
          <div
            key={sheet.id}
            className={`flex items-center gap-1 px-3 py-2 border-r border-stone-200 min-w-0 cursor-pointer
              ${isActive
                ? "bg-violet-50 border-t-2 border-t-violet-500 -mb-px"
                : "hover:bg-stone-50"}`}
            onClick={() => !isRenaming && onSelect(sheet.id)}
            onDoubleClick={() => beginRename(sheet)}
            title="Double-click to rename"
          >
            {isRenaming ? (
              <input
                autoFocus
                value={tempName}
                onChange={(e) => setTempName(e.target.value)}
                onBlur={commitRename}
                onKeyDown={(e) => {
                  if (e.key === "Enter") commitRename();
                  if (e.key === "Escape") setRenaming(null);
                }}
                onClick={(e) => e.stopPropagation()}
                className="px-1 py-0 text-sm border border-violet-400 rounded outline-none bg-white max-w-[140px]"
              />
            ) : (
              <>
                <span className={`text-sm whitespace-nowrap ${isActive ? "font-medium text-violet-900" : "text-stone-700"}`}>
                  {sheet.name}
                </span>
                {isActive && (
                  <div className="flex items-center gap-0.5 ml-1">
                    <button
                      onClick={(e) => { e.stopPropagation(); beginRename(sheet); }}
                      className="p-0.5 rounded hover:bg-violet-100"
                      title="Rename"
                    >
                      <Edit2 className="w-3 h-3 text-violet-600" />
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); onDuplicate(sheet.id); }}
                      className="p-0.5 rounded hover:bg-violet-100"
                      title="Duplicate"
                    >
                      <Copy className="w-3 h-3 text-violet-600" />
                    </button>
                    {sheets.length > 1 && (
                      <button
                        onClick={(e) => { e.stopPropagation(); if (confirm(`Delete sheet "${sheet.name}"?`)) onDelete(sheet.id); }}
                        className="p-0.5 rounded hover:bg-red-100"
                        title="Delete sheet"
                      >
                        <X className="w-3 h-3 text-red-600" />
                      </button>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        );
      })}
      <button
        onClick={onAdd}
        disabled={busy}
        className="px-3 py-2 text-stone-500 hover:text-violet-600 hover:bg-stone-50 disabled:opacity-50 flex items-center gap-1 text-sm whitespace-nowrap"
        title="Add sheet"
      >
        {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
        <span>Add Sheet</span>
      </button>
    </div>
  );
}
