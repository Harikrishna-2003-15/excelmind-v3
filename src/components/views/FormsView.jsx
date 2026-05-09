"use client";

import { useEffect, useState } from "react";
import { FileText, Plus, Trash2, Copy, Check, Power, PowerOff, Loader2, Share2, Eye } from "lucide-react";
import ShareMenu from "../ShareMenu";

/**
 * Forms view — lets the user create public forms that write into the current sheet.
 *
 * Massive use case: lead capture, survey responses, event signups, contact requests.
 * The form is a public URL with no auth needed; submissions append to the sheet.
 */
export default function FormsView({ currentSheet, file }) {
  const [forms, setForms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [shareTarget, setShareTarget] = useState(null);
  const [copied, setCopied] = useState(null);
  const [creating, setCreating] = useState(false);
  const [showCreate, setShowCreate] = useState(false);

  // Create form state
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [selectedFields, setSelectedFields] = useState([]);

  const sheetId = currentSheet?.id;

  const load = async () => {
    if (!sheetId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/forms?sheetId=${sheetId}`);
      if (res.ok) {
        const d = await res.json();
        setForms(d.forms || []);
      }
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [sheetId]);

  // Pre-select all fields when opening create form
  useEffect(() => {
    if (showCreate && currentSheet?.fields) {
      setSelectedFields(currentSheet.fields.map((f) => ({ name: f.name, label: f.name, required: f.required })));
      setTitle(`${currentSheet.name} submission`);
    }
  }, [showCreate, currentSheet]);

  const create = async () => {
    if (!title.trim() || !selectedFields.length) return;
    setCreating(true);
    try {
      const res = await fetch("/api/forms", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sheetId,
          title: title.trim(),
          description: description.trim() || null,
          fields: selectedFields,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setShowCreate(false);
      setTitle(""); setDescription("");
      load();
      // Auto-open share menu
      const url = `${window.location.origin}/forms/${data.form.shareToken}`;
      setShareTarget({ url, title: data.form.title });
    } catch (e) {
      alert("Create failed: " + e.message);
    } finally { setCreating(false); }
  };

  const toggleActive = async (form) => {
    await fetch(`/api/forms/${form.id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !form.active }),
    });
    load();
  };

  const remove = async (id) => {
    if (!confirm("Delete this form? Public link will stop working.")) return;
    await fetch(`/api/forms/${id}`, { method: "DELETE" });
    load();
  };

  const copyLink = (token) => {
    const url = `${window.location.origin}/forms/${token}`;
    navigator.clipboard.writeText(url);
    setCopied(token);
    setTimeout(() => setCopied(null), 2000);
  };

  if (!currentSheet) return <div className="p-6 text-stone-500">No sheet selected.</div>;

  return (
    <div className="p-6 max-w-4xl">
      <div className="text-xs uppercase tracking-widest text-stone-500">Collect data</div>
      <div className="flex items-baseline justify-between flex-wrap gap-2 mb-1">
        <h2 className="font-serif text-3xl text-stone-900">Public Forms</h2>
        <button onClick={() => setShowCreate(!showCreate)}
          className="text-sm px-3 py-1.5 rounded bg-violet-600 text-white hover:bg-violet-700 flex items-center gap-1">
          <Plus className="w-4 h-4" /> New form
        </button>
      </div>
      <p className="text-stone-600 mb-6">Public form that writes submissions into <strong>{currentSheet.name}</strong>.</p>

      {showCreate && (
        <div className="mb-5 p-5 rounded-lg bg-white border border-violet-200">
          <h3 className="font-serif text-xl text-stone-900 mb-3">New form</h3>
          <div className="space-y-3">
            <div>
              <label className="text-xs text-stone-500 uppercase tracking-wider">Form title</label>
              <input value={title} onChange={(e) => setTitle(e.target.value)}
                className="w-full mt-1 px-3 py-2 rounded border border-stone-300 text-sm" />
            </div>
            <div>
              <label className="text-xs text-stone-500 uppercase tracking-wider">Description (optional)</label>
              <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2}
                placeholder="Shown to people filling out the form"
                className="w-full mt-1 px-3 py-2 rounded border border-stone-300 text-sm" />
            </div>
            <div>
              <label className="text-xs text-stone-500 uppercase tracking-wider mb-2 block">Which fields to expose?</label>
              <div className="space-y-1.5 max-h-60 overflow-y-auto p-2 rounded border border-stone-200">
                {currentSheet.fields.map((f) => {
                  const sel = selectedFields.find((s) => s.name === f.name);
                  return (
                    <label key={f.name} className="flex items-center gap-2 p-2 rounded hover:bg-stone-50 cursor-pointer text-sm">
                      <input type="checkbox" checked={!!sel}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedFields(prev => [...prev, { name: f.name, label: f.name, required: f.required }]);
                          } else {
                            setSelectedFields(prev => prev.filter((s) => s.name !== f.name));
                          }
                        }} />
                      <span className="flex-1">{f.name}</span>
                      <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-stone-100 text-stone-600">{f.type}</span>
                    </label>
                  );
                })}
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setShowCreate(false)} className="px-3 py-1.5 rounded border border-stone-300 text-sm">Cancel</button>
              <button onClick={create} disabled={!title.trim() || !selectedFields.length || creating}
                className="px-4 py-1.5 rounded bg-violet-600 text-white text-sm hover:bg-violet-700 disabled:opacity-50 flex items-center gap-1">
                {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                Create form
              </button>
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div className="text-center py-8"><Loader2 className="w-5 h-5 animate-spin inline text-violet-600" /></div>
      ) : forms.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-lg border border-stone-200">
          <FileText className="w-10 h-10 text-stone-300 mx-auto mb-3" />
          <div className="text-stone-700">No forms yet</div>
          <div className="text-sm text-stone-500 mt-1">Create one to start collecting submissions.</div>
        </div>
      ) : (
        <div className="space-y-2">
          {forms.map((f) => {
            const url = `${window.location.origin}/forms/${f.shareToken}`;
            return (
              <div key={f.id} className="p-4 rounded-lg bg-white border border-stone-200">
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full ${f.active ? "bg-emerald-500" : "bg-stone-300"}`} />
                      <div className="font-medium text-stone-900">{f.title}</div>
                    </div>
                    {f.description && <div className="text-xs text-stone-500 mt-1">{f.description}</div>}
                    <div className="text-xs text-stone-500 mt-2">
                      {f.submissionCount} submission{f.submissionCount === 1 ? "" : "s"} · {f.fields.length} fields
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <a href={url} target="_blank" rel="noopener noreferrer"
                      className="p-1.5 rounded hover:bg-violet-50" title="Preview">
                      <Eye className="w-4 h-4 text-violet-600" />
                    </a>
                    <button onClick={() => copyLink(f.shareToken)}
                      className="p-1.5 rounded hover:bg-stone-100" title="Copy link">
                      {copied === f.shareToken ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4 text-stone-500" />}
                    </button>
                    <button onClick={() => setShareTarget({ url, title: f.title })}
                      className="p-1.5 rounded hover:bg-stone-100" title="Share">
                      <Share2 className="w-4 h-4 text-stone-500" />
                    </button>
                    <button onClick={() => toggleActive(f)}
                      className="p-1.5 rounded hover:bg-stone-100" title={f.active ? "Pause" : "Activate"}>
                      {f.active ? <PowerOff className="w-4 h-4 text-stone-500" /> : <Power className="w-4 h-4 text-emerald-500" />}
                    </button>
                    <button onClick={() => remove(f.id)} className="p-1.5 rounded hover:bg-red-50">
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
          description="Public form — anyone with the link can submit"
          extraSummary="Submissions go directly into your sheet"
          onClose={() => setShareTarget(null)}
        />
      )}
    </div>
  );
}
