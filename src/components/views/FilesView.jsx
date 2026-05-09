"use client";

import { useEffect, useState } from "react";
import { FolderOpen, Loader2, Trash2, FileSpreadsheet, LayoutTemplate, Users, Share2 } from "lucide-react";
import ShareMenu from "../ShareMenu";

export default function FilesView({ onOpen }) {
  const [files, setFiles] = useState(null);
  const [workspaces, setWorkspaces] = useState([]);
  const [err, setErr] = useState("");
  const [filter, setFilter] = useState("all");
  const [shareTarget, setShareTarget] = useState(null); // { url, title, ... }

  const load = async () => {
    try {
      const [fRes, wsRes] = await Promise.all([
        fetch("/api/files"),
        fetch("/api/workspaces"),
      ]);
      const fData = await fRes.json();
      if (!fRes.ok) throw new Error(fData.error);
      setFiles(fData.files);
      if (wsRes.ok) { const d = await wsRes.json(); setWorkspaces(d.workspaces); }
    } catch (e) { setErr(e.message); }
  };
  useEffect(() => { load(); }, []);

  const deleteFile = async (id) => {
    if (!confirm("Delete this file? This cannot be undone.")) return;
    const res = await fetch(`/api/files/${id}`, { method: "DELETE" });
    if (res.ok) load();
  };

  const moveFile = async (fileId, workspaceId) => {
    const res = await fetch(`/api/files/${fileId}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ workspaceId }),
    });
    if (res.ok) load();
    else { const d = await res.json(); alert(d.error || "Move failed"); }
  };

  const openShare = async (file) => {
    // Toggle on sharing if not already
    let token = null;
    try {
      const res = await fetch(`/api/files/${file.id}/share`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ share: true }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      token = data.file.shareToken;
    } catch (e) { return alert("Could not enable sharing: " + e.message); }

    setShareTarget({
      url: `${window.location.origin}/shared-file/${token}`,
      title: file.filename,
      description: `${file.rowCount?.toLocaleString() || ""} rows · ${file.columnCount || 0} columns`,
      summary: "Read-only file view",
    });
  };

  if (!files) return <div className="p-6 text-stone-500"><Loader2 className="w-5 h-5 animate-spin inline mr-2" /> Loading…</div>;

  const visible = filter === "all"
    ? files
    : filter === "personal"
      ? files.filter((f) => !f.workspaceId)
      : files.filter((f) => f.workspaceId === filter);

  return (
    <div className="p-6 max-w-5xl">
      <div className="text-xs uppercase tracking-widest text-stone-500">Library</div>
      <h2 className="font-serif text-3xl text-stone-900 mb-4">My Files</h2>

      {/* Workspace filter chips */}
      {workspaces.length > 0 && (
        <div className="mb-5 flex gap-1.5 flex-wrap">
          <button onClick={() => setFilter("all")}
            className={`px-3 py-1 rounded-full text-xs border transition ${filter === "all" ? "bg-stone-900 text-white border-stone-900" : "bg-white text-stone-600 border-stone-300 hover:border-stone-400"}`}>
            All ({files.length})
          </button>
          <button onClick={() => setFilter("personal")}
            className={`px-3 py-1 rounded-full text-xs border transition flex items-center gap-1 ${filter === "personal" ? "bg-stone-900 text-white border-stone-900" : "bg-white text-stone-600 border-stone-300 hover:border-stone-400"}`}>
            <FolderOpen className="w-3 h-3" /> Personal ({files.filter((f) => !f.workspaceId).length})
          </button>
          {workspaces.map((ws) => {
            const count = files.filter((f) => f.workspaceId === ws.id).length;
            return (
              <button key={ws.id} onClick={() => setFilter(ws.id)}
                className={`px-3 py-1 rounded-full text-xs border transition flex items-center gap-1 ${filter === ws.id ? "bg-violet-600 text-white border-violet-600" : "bg-white text-stone-600 border-stone-300 hover:border-stone-400"}`}>
                <Users className="w-3 h-3" /> {ws.name} ({count})
              </button>
            );
          })}
        </div>
      )}

      {err && <div className="mb-4 p-3 rounded bg-red-50 border border-red-200 text-red-700 text-sm">{err}</div>}

      {visible.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-lg border border-stone-200">
          <FolderOpen className="w-10 h-10 text-stone-400 mx-auto mb-3" />
          <div className="text-stone-700">No files in this view</div>
          <div className="text-sm text-stone-500 mt-1">Start from a Template or upload an existing spreadsheet.</div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {visible.map((f) => {
            const ws = workspaces.find((w) => w.id === f.workspaceId);
            return (
              <div key={f.id} className="p-4 rounded-lg bg-white border border-stone-200 hover:border-violet-300 transition group">
                <div className="flex items-start justify-between gap-2">
                  <button onClick={() => onOpen(f.id)} className="flex-1 text-left min-w-0">
                    <div className="flex items-center gap-2">
                      {f.source === "TEMPLATE"
                        ? <LayoutTemplate className="w-4 h-4 text-violet-500 shrink-0" />
                        : <FileSpreadsheet className="w-4 h-4 text-stone-400 shrink-0" />}
                      <div className="font-medium text-stone-900 truncate">{f.filename}</div>
                    </div>
                    <div className="text-xs text-stone-500 mt-1">
                      {f.source === "TEMPLATE" ? "Template-based" : (
                        <>
                          {f.rowCount?.toLocaleString() ?? "?"} rows · {f.columnCount} cols
                          {f.detectedDomain && <> · <span className="px-1.5 py-0.5 rounded bg-violet-100 text-violet-800">{f.detectedDomain}</span></>}
                        </>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-stone-400 mt-1">
                      <span>{new Date(f.createdAt).toLocaleString()}</span>
                      {ws && (
                        <span className="px-1.5 py-0.5 rounded bg-violet-50 text-violet-700 flex items-center gap-1">
                          <Users className="w-3 h-3" /> {ws.name}
                        </span>
                      )}
                    </div>
                  </button>
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">
                    {workspaces.length > 0 && (
                      <select
                        value={f.workspaceId || ""}
                        onChange={(e) => moveFile(f.id, e.target.value || null)}
                        onClick={(e) => e.stopPropagation()}
                        className="text-xs px-1.5 py-1 rounded border border-stone-300 bg-white"
                        title="Move to workspace">
                        <option value="">Personal</option>
                        {workspaces.map((w) => (
                          <option key={w.id} value={w.id}>{w.name}</option>
                        ))}
                      </select>
                    )}
                    <button onClick={() => openShare(f)} className="p-1.5 rounded hover:bg-violet-50" title="Share">
                      <Share2 className="w-4 h-4 text-violet-600" />
                    </button>
                    <button onClick={() => deleteFile(f.id)} className="p-1.5 rounded hover:bg-red-50">
                      <Trash2 className="w-4 h-4 text-red-500" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {shareTarget && (
        <ShareMenu
          title={shareTarget.title}
          url={shareTarget.url}
          description={shareTarget.description}
          extraSummary={shareTarget.summary}
          onClose={() => setShareTarget(null)}
        />
      )}
    </div>
  );
}
