"use client";

import { Keyboard, X } from "lucide-react";

const SHORTCUTS = [
  { keys: ["Ctrl", "K"], label: "Open global search" },
  { keys: ["Ctrl", "/"], label: "Show keyboard shortcuts (this panel)" },
  { keys: ["Ctrl", "S"], label: "Save current sheet snapshot" },
  { keys: ["Ctrl", "N"], label: "New file from template" },
  { keys: ["Esc"], label: "Close any modal" },
  { keys: ["Tab"], label: "Move to next cell (in grid)" },
  { keys: ["Shift", "Tab"], label: "Move to previous cell" },
  { keys: ["Enter"], label: "Confirm edit / move down" },
];

export default function KeyboardShortcutsModal({ onClose }) {
  return (
    <div className="fixed inset-0 bg-black/40 z-50 grid place-items-center p-4" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-xl max-w-md w-full" onClick={(e) => e.stopPropagation()}>
        <div className="px-5 py-4 border-b border-stone-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Keyboard className="w-5 h-5 text-violet-600" />
            <h3 className="font-serif text-xl text-stone-900">Keyboard shortcuts</h3>
          </div>
          <button onClick={onClose} className="p-1 rounded hover:bg-stone-100">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 space-y-2">
          {SHORTCUTS.map((s, i) => (
            <div key={i} className="flex items-center justify-between py-1.5 border-b border-stone-100 last:border-0">
              <span className="text-sm text-stone-700">{s.label}</span>
              <div className="flex items-center gap-1">
                {s.keys.map((k, j) => (
                  <span key={j} className="px-2 py-0.5 rounded bg-stone-100 border border-stone-300 text-xs font-mono text-stone-700">{k}</span>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="px-5 py-3 bg-stone-50 border-t border-stone-200 text-xs text-stone-500">
          On Mac, use ⌘ instead of Ctrl
        </div>
      </div>
    </div>
  );
}
