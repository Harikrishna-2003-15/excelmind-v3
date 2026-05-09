"use client";

import { useEffect, useState } from "react";
import { LayoutTemplate, Plus, Search, Loader2, Trash2, Sparkles } from "lucide-react";

export default function TemplatesView({ onCreateFile }) {
  const [builtins, setBuiltins] = useState([]);
  const [userTemplates, setUserTemplates] = useState([]);
  const [search, setSearch] = useState("");
  const [activeSector, setActiveSector] = useState("All");
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(null); // template key currently being instantiated
  const [showBlank, setShowBlank] = useState(false);
  const [blankName, setBlankName] = useState("");

  useEffect(() => {
    Promise.all([
      fetch("/api/templates/builtin").then((r) => r.json()),
      fetch("/api/templates").then((r) => r.json()),
    ])
      .then(([b, u]) => {
        setBuiltins(b.templates || []);
        setUserTemplates(u.templates || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const sectors = ["All", ...new Set(builtins.map((t) => t.sector))];

  const filteredBuiltins = builtins.filter((t) => {
    const q = search.toLowerCase();
    const matchesSector = activeSector === "All" || t.sector === activeSector;
    const matchesSearch =
      !q ||
      t.name.toLowerCase().includes(q) ||
      t.sector.toLowerCase().includes(q) ||
      (t.description || "").toLowerCase().includes(q);
    return matchesSector && matchesSearch;
  });

  const filteredUser = userTemplates.filter((t) => {
    const q = search.toLowerCase();
    return !q || t.name.toLowerCase().includes(q) || (t.description || "").toLowerCase().includes(q);
  });

  const createFromTemplate = async (template, isUser = false) => {
    const fileName = prompt(
      "Name your new file:",
      `${template.name} - ${new Date().toLocaleDateString()}`
    );
    if (!fileName?.trim()) return;
    setCreating(template.key || template.id);
    try {
      const body = isUser
        ? { fileName, userTemplateId: template.id }
        : { fileName, templateKey: template.key };
      const res = await fetch("/api/files/from-template", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      onCreateFile(data.file.id);
    } catch (e) {
      alert("Failed: " + e.message);
    } finally {
      setCreating(null);
    }
  };

  const createBlank = async () => {
    if (!blankName.trim()) return;
    setCreating("blank");
    try {
      const res = await fetch("/api/files/from-template", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileName: blankName.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      onCreateFile(data.file.id);
    } catch (e) {
      alert("Failed: " + e.message);
    } finally {
      setCreating(null);
    }
  };

  const deleteTemplate = async (id) => {
    if (!confirm("Delete this template? Files created from it stay intact.")) return;
    await fetch(`/api/templates/${id}`, { method: "DELETE" });
    setUserTemplates((t) => t.filter((x) => x.id !== id));
  };

  if (loading) return <div className="p-6 text-stone-500"><Loader2 className="w-5 h-5 animate-spin inline mr-2" /> Loading…</div>;

  return (
    <div className="p-6 max-w-6xl">
      <div className="flex items-baseline justify-between mb-1 flex-wrap gap-2">
        <div>
          <div className="text-xs uppercase tracking-widest text-stone-500">Start fresh</div>
          <h2 className="font-serif text-3xl text-stone-900">New from Template</h2>
        </div>
        <button
          onClick={() => setShowBlank(true)}
          className="text-sm px-3 py-1.5 rounded border border-stone-300 hover:bg-stone-50 flex items-center gap-1"
        >
          <Plus className="w-4 h-4" /> Blank file
        </button>
      </div>
      <p className="text-stone-600 mb-6">Pick a template to seed your first sheet. You can fully customize fields after.</p>

      {showBlank && (
        <div className="mb-4 p-4 rounded-lg bg-white border border-violet-300">
          <div className="flex gap-2 items-center">
            <input
              autoFocus
              value={blankName}
              onChange={(e) => setBlankName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && createBlank()}
              placeholder="Untitled file"
              className="flex-1 px-3 py-2 rounded border border-stone-300 text-sm"
            />
            <button onClick={createBlank} disabled={!blankName.trim() || creating === "blank"}
              className="px-3 py-2 rounded bg-violet-600 text-white text-sm disabled:opacity-50">
              {creating === "blank" ? <Loader2 className="w-4 h-4 animate-spin" /> : "Create"}
            </button>
            <button onClick={() => setShowBlank(false)} className="px-3 py-2 rounded border border-stone-300 text-sm">
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Search + sector chips */}
      <div className="mb-5 space-y-3">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search templates…"
            className="pl-9 pr-3 py-2 rounded-md border border-stone-300 bg-white w-full text-sm"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {sectors.map((s) => (
            <button
              key={s}
              onClick={() => setActiveSector(s)}
              className={`px-3 py-1 rounded-full text-xs transition border
                ${activeSector === s
                  ? "bg-stone-900 text-white border-stone-900"
                  : "bg-white text-stone-600 border-stone-300 hover:border-stone-400"}`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* User templates */}
      {filteredUser.length > 0 && (
        <>
          <div className="text-xs uppercase tracking-wider text-stone-500 mb-2 mt-6">Your templates</div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 mb-8">
            {filteredUser.map((t) => (
              <div key={t.id} className="p-4 rounded-lg bg-white border border-violet-200 hover:border-violet-400 transition group">
                <div className="flex items-start justify-between gap-2">
                  <button onClick={() => createFromTemplate(t, true)} disabled={creating === t.id} className="flex-1 text-left">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-violet-600" />
                      <div className="font-medium text-stone-900">{t.name}</div>
                    </div>
                    <div className="text-xs text-stone-500 mt-1">
                      <span className="px-1.5 py-0.5 rounded bg-violet-50 text-violet-700">{t.sector}</span>{" "}
                      · {t.fields?.length || 0} fields
                    </div>
                    {t.description && <div className="text-xs text-stone-500 mt-2 line-clamp-2">{t.description}</div>}
                  </button>
                  <button onClick={() => deleteTemplate(t.id)} className="opacity-0 group-hover:opacity-100 p-1.5 rounded hover:bg-red-50">
                    <Trash2 className="w-4 h-4 text-red-500" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Built-in templates */}
      <div className="text-xs uppercase tracking-wider text-stone-500 mb-2">Built-in templates ({filteredBuiltins.length})</div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {filteredBuiltins.map((t) => (
          <button
            key={t.key}
            onClick={() => createFromTemplate(t)}
            disabled={creating === t.key}
            className="p-4 rounded-lg bg-white border border-stone-200 hover:border-violet-400 transition text-left group"
          >
            <div className="flex items-center gap-2 mb-1">
              <LayoutTemplate className="w-4 h-4 text-stone-400 group-hover:text-violet-500" />
              <div className="font-medium text-stone-900">{t.name}</div>
              {creating === t.key && <Loader2 className="w-3 h-3 animate-spin text-violet-500 ml-auto" />}
            </div>
            <div className="text-xs text-stone-500">
              <span className="px-1.5 py-0.5 rounded bg-stone-100">{t.sector}</span>{" "}
              · {t.fieldCount} fields
            </div>
            <div className="text-xs text-stone-500 mt-2 line-clamp-2">{t.description}</div>
          </button>
        ))}
      </div>

      {filteredBuiltins.length === 0 && filteredUser.length === 0 && (
        <div className="p-12 text-center bg-white rounded-lg border border-stone-200">
          <div className="text-stone-700">No templates match your search.</div>
        </div>
      )}
    </div>
  );
}
