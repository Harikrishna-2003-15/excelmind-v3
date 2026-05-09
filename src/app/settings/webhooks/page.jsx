"use client";

import { useEffect, useState } from "react";
import SettingsNav from "@/components/SettingsNav";
import { useRouter } from "next/navigation";
import { Webhook, Plus, Trash2, ArrowLeft, Lock, Loader2, AlertCircle, CheckCircle2, Power, PowerOff } from "lucide-react";

export default function WebhooksPage() {
  const router = useRouter();
  const [hooks, setHooks] = useState(null);
  const [validEvents, setValidEvents] = useState([]);
  const [usage, setUsage] = useState(null);

  // Create form
  const [creating, setCreating] = useState(false);
  const [newUrl, setNewUrl] = useState("");
  const [newEvents, setNewEvents] = useState(["sheet.row.created"]);
  const [error, setError] = useState("");

  const load = async () => {
    const [hooksRes, usageRes] = await Promise.all([
      fetch("/api/integrations/webhooks"),
      fetch("/api/usage"),
    ]);
    if (hooksRes.ok) {
      const d = await hooksRes.json();
      setHooks(d.webhooks);
      setValidEvents(d.validEvents);
    }
    if (usageRes.ok) setUsage(await usageRes.json());
  };
  useEffect(() => { load(); }, []);

  const create = async () => {
    if (!newUrl.trim() || !newEvents.length) return;
    setCreating(true); setError("");
    try {
      const res = await fetch("/api/integrations/webhooks", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: newUrl.trim(), events: newEvents }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setNewUrl("");
      load();
    } catch (e) { setError(e.message); }
    finally { setCreating(false); }
  };

  const toggleActive = async (id, active) => {
    await fetch(`/api/integrations/webhooks/${id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active }),
    });
    load();
  };

  const remove = async (id) => {
    if (!confirm("Delete this webhook?")) return;
    await fetch(`/api/integrations/webhooks/${id}`, { method: "DELETE" });
    load();
  };

  if (!hooks) return <div className="min-h-screen grid place-items-center"><Loader2 className="w-6 h-6 animate-spin text-violet-600" /></div>;

  const isFree = usage?.plan === "FREE";

  return (
    <div className="min-h-screen bg-stone-100">
      <div className="max-w-4xl mx-auto px-6 py-8">
        <button onClick={() => router.push("/")} className="text-sm text-stone-600 hover:text-stone-900 flex items-center gap-1 mb-6">
          <ArrowLeft className="w-4 h-4" /> Back to app
        </button>
        <SettingsNav />

        <div className="text-xs uppercase tracking-widest text-stone-500">Settings</div>
        <h1 className="font-serif text-4xl text-stone-900 mb-2">Webhooks</h1>
        <p className="text-stone-600 mb-8">Get notified at your URL when sheet data changes.</p>

        {isFree && (
          <div className="mb-6 p-4 rounded-lg bg-amber-50 border border-amber-200 flex items-center gap-3">
            <Lock className="w-5 h-5 text-amber-600 shrink-0" />
            <div className="flex-1">
              <div className="text-sm text-amber-900 font-medium">Webhooks are a Pro feature</div>
              <div className="text-xs text-amber-800 mt-0.5">Trigger external systems when your data changes.</div>
            </div>
            <button onClick={() => router.push("/settings/plan")}
              className="px-3 py-1.5 rounded bg-violet-600 text-white text-sm hover:bg-violet-700 whitespace-nowrap">
              Upgrade
            </button>
          </div>
        )}

        {!isFree && (
          <div className="mb-6 p-4 rounded-lg bg-white border border-stone-200">
            <div className="text-sm font-medium text-stone-900 mb-3 flex items-center gap-2">
              <Plus className="w-4 h-4" /> Add webhook
            </div>
            <div className="space-y-3">
              <input value={newUrl} onChange={(e) => setNewUrl(e.target.value)}
                placeholder="https://your-server.com/webhook"
                className="w-full px-3 py-2 rounded border border-stone-300 text-sm" />
              <div className="flex flex-wrap gap-2">
                {validEvents.map((e) => (
                  <label key={e} className="flex items-center gap-1.5 px-2 py-1 rounded border border-stone-300 cursor-pointer hover:bg-stone-50 text-xs">
                    <input type="checkbox" checked={newEvents.includes(e)}
                      onChange={(ev) => setNewEvents(prev => ev.target.checked ? [...prev, e] : prev.filter((x) => x !== e))} />
                    <span className="font-mono">{e}</span>
                  </label>
                ))}
              </div>
              <button onClick={create} disabled={!newUrl.trim() || !newEvents.length || creating}
                className="px-4 py-2 rounded bg-violet-600 text-white text-sm hover:bg-violet-700 disabled:opacity-50 flex items-center gap-1">
                {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Webhook className="w-4 h-4" />}
                Create webhook
              </button>
              {error && <div className="text-xs text-red-600">{error}</div>}
            </div>
          </div>
        )}

        {hooks.length === 0 ? (
          <div className="p-12 text-center bg-white rounded-lg border border-stone-200">
            <Webhook className="w-10 h-10 text-stone-300 mx-auto mb-3" />
            <div className="text-stone-700">No webhooks yet</div>
          </div>
        ) : (
          <div className="space-y-2">
            {hooks.map((h) => (
              <div key={h.id} className="p-4 rounded-lg bg-white border border-stone-200">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full ${h.active ? "bg-emerald-500" : "bg-stone-300"}`} />
                      <code className="text-sm text-stone-900 font-mono truncate">{h.url}</code>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {h.events.map((e) => (
                        <span key={e} className="px-1.5 py-0.5 rounded bg-violet-50 text-violet-700 text-[10px] font-mono">{e}</span>
                      ))}
                    </div>
                    <div className="mt-2 text-xs text-stone-500">
                      {h.lastFiredAt ? (
                        <>Last fired {new Date(h.lastFiredAt).toLocaleString()} · status {h.lastStatus}</>
                      ) : "Never fired"}
                      {h.failureCount > 0 && <span className="ml-2 text-amber-600">{h.failureCount} consecutive failure{h.failureCount === 1 ? "" : "s"}</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => toggleActive(h.id, !h.active)}
                      className="p-1.5 rounded hover:bg-stone-100" title={h.active ? "Pause" : "Resume"}>
                      {h.active ? <PowerOff className="w-4 h-4 text-stone-500" /> : <Power className="w-4 h-4 text-emerald-500" />}
                    </button>
                    <button onClick={() => remove(h.id)} className="p-1.5 rounded hover:bg-red-50">
                      <Trash2 className="w-4 h-4 text-red-500" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
