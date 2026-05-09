"use client";

import { useEffect, useState } from "react";
import SettingsNav from "@/components/SettingsNav";
import { useRouter } from "next/navigation";
import { Key, Plus, Trash2, Copy, Check, ArrowLeft, AlertCircle, Lock, Loader2 } from "lucide-react";

export default function ApiKeysPage() {
  const router = useRouter();
  const [keys, setKeys] = useState(null);
  const [creating, setCreating] = useState(false);
  const [newKeyName, setNewKeyName] = useState("");
  const [newScopes, setNewScopes] = useState(["read", "write"]);
  const [justCreated, setJustCreated] = useState(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const [usage, setUsage] = useState(null);

  const load = async () => {
    const [keysRes, usageRes] = await Promise.all([
      fetch("/api/keys"),
      fetch("/api/usage"),
    ]);
    if (keysRes.ok) { const d = await keysRes.json(); setKeys(d.keys); }
    if (usageRes.ok) setUsage(await usageRes.json());
  };
  useEffect(() => { load(); }, []);

  const createKey = async () => {
    if (!newKeyName.trim()) return;
    setCreating(true); setError("");
    try {
      const res = await fetch("/api/keys", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newKeyName.trim(), scopes: newScopes }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.code === "UPGRADE_REQUIRED") setError(data.error);
        else throw new Error(data.error);
        return;
      }
      setJustCreated(data);
      setNewKeyName("");
      load();
    } catch (e) { setError(e.message); }
    finally { setCreating(false); }
  };

  const revokeKey = async (id) => {
    if (!confirm("Revoke this API key? Any apps using it will stop working.")) return;
    await fetch(`/api/keys/${id}`, { method: "DELETE" });
    load();
  };

  const copyKey = (text) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!keys) return <div className="min-h-screen grid place-items-center"><Loader2 className="w-6 h-6 animate-spin text-violet-600" /></div>;

  const isFree = usage?.plan === "FREE";

  return (
    <div className="min-h-screen bg-stone-100">
      <div className="max-w-4xl mx-auto px-6 py-8">
        <button onClick={() => router.push("/")} className="text-sm text-stone-600 hover:text-stone-900 flex items-center gap-1 mb-6">
          <ArrowLeft className="w-4 h-4" /> Back to app
        </button>
        <SettingsNav />

        <div className="text-xs uppercase tracking-widest text-stone-500">Settings</div>
        <h1 className="font-serif text-4xl text-stone-900 mb-2">API Keys</h1>
        <p className="text-stone-600 mb-8">Programmatic access to your data via REST API.</p>

        {/* Just-created key (shown once) */}
        {justCreated && (
          <div className="mb-6 p-5 rounded-lg bg-amber-50 border-2 border-amber-300">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-amber-600 mt-0.5 shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="font-medium text-amber-900">Save this key — you won't see it again</div>
                <div className="text-sm text-amber-800 mt-1">This is the only time the full API key will be displayed. Store it somewhere safe (like a password manager) before closing this dialog.</div>
                <div className="mt-3 flex gap-2">
                  <code className="flex-1 px-3 py-2 rounded bg-stone-900 text-emerald-300 text-xs font-mono break-all">{justCreated.rawKey}</code>
                  <button onClick={() => copyKey(justCreated.rawKey)}
                    className="px-3 py-2 rounded bg-stone-900 text-white text-xs hover:bg-stone-800 flex items-center gap-1 whitespace-nowrap">
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? "Copied" : "Copy"}
                  </button>
                </div>
                <button onClick={() => setJustCreated(null)}
                  className="mt-3 text-xs text-amber-700 hover:underline">I've saved it, dismiss</button>
              </div>
            </div>
          </div>
        )}

        {/* Free plan upgrade prompt */}
        {isFree && (
          <div className="mb-6 p-4 rounded-lg bg-amber-50 border border-amber-200 flex items-center gap-3">
            <Lock className="w-5 h-5 text-amber-600 shrink-0" />
            <div className="flex-1">
              <div className="text-sm text-amber-900 font-medium">API access is a Pro feature</div>
              <div className="text-xs text-amber-800 mt-0.5">Upgrade to read and write your data programmatically from your own apps.</div>
            </div>
            <button onClick={() => router.push("/settings/plan")}
              className="px-3 py-1.5 rounded bg-violet-600 text-white text-sm hover:bg-violet-700 whitespace-nowrap">
              View plans
            </button>
          </div>
        )}

        {/* Create new key */}
        {!isFree && (
          <div className="mb-6 p-4 rounded-lg bg-white border border-stone-200">
            <div className="text-sm font-medium text-stone-900 mb-3 flex items-center gap-2">
              <Plus className="w-4 h-4" /> Create new key
            </div>
            <div className="flex gap-2 flex-wrap">
              <input value={newKeyName} onChange={(e) => setNewKeyName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && createKey()}
                placeholder="Key name (e.g. Production server, n8n integration)"
                className="flex-1 min-w-[200px] px-3 py-2 rounded border border-stone-300 text-sm" />
              <button onClick={createKey} disabled={!newKeyName.trim() || creating}
                className="px-4 py-2 rounded bg-violet-600 text-white text-sm hover:bg-violet-700 disabled:opacity-50 flex items-center gap-1">
                {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Key className="w-4 h-4" />}
                Create key
              </button>
            </div>
            <div className="mt-3 flex gap-3 text-xs">
              {["read", "write", "admin"].map((s) => (
                <label key={s} className="flex items-center gap-1.5 text-stone-700 cursor-pointer">
                  <input type="checkbox" checked={newScopes.includes(s)}
                    onChange={(e) => setNewScopes(prev => e.target.checked ? [...prev, s] : prev.filter((x) => x !== s))} />
                  <span className="font-mono">{s}</span>
                </label>
              ))}
            </div>
            {error && <div className="mt-2 text-xs text-red-600">{error}</div>}
          </div>
        )}

        {/* Keys list */}
        {keys.length === 0 ? (
          <div className="p-12 text-center bg-white rounded-lg border border-stone-200">
            <Key className="w-10 h-10 text-stone-300 mx-auto mb-3" />
            <div className="text-stone-700">No API keys yet</div>
          </div>
        ) : (
          <div className="bg-white rounded-lg border border-stone-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-stone-50 border-b border-stone-200">
                <tr>
                  <th className="text-left px-4 py-2 text-xs uppercase tracking-wider text-stone-500">Name</th>
                  <th className="text-left px-4 py-2 text-xs uppercase tracking-wider text-stone-500">Key</th>
                  <th className="text-left px-4 py-2 text-xs uppercase tracking-wider text-stone-500">Scopes</th>
                  <th className="text-left px-4 py-2 text-xs uppercase tracking-wider text-stone-500">Last used</th>
                  <th className="w-10"></th>
                </tr>
              </thead>
              <tbody>
                {keys.map((k) => (
                  <tr key={k.id} className="border-b border-stone-100">
                    <td className="px-4 py-3 text-stone-900 font-medium">{k.name}</td>
                    <td className="px-4 py-3 font-mono text-xs text-stone-500">{k.prefix}...</td>
                    <td className="px-4 py-3">
                      {k.scopes.map((s) => (
                        <span key={s} className="inline-block px-1.5 py-0.5 rounded bg-stone-100 text-stone-700 text-[10px] mr-1 font-mono">{s}</span>
                      ))}
                    </td>
                    <td className="px-4 py-3 text-xs text-stone-500">
                      {k.lastUsedAt ? new Date(k.lastUsedAt).toLocaleString() : "Never"}
                    </td>
                    <td className="px-2 py-3">
                      <button onClick={() => revokeKey(k.id)} className="p-1.5 rounded hover:bg-red-50">
                        <Trash2 className="w-3.5 h-3.5 text-red-500" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Documentation */}
        <div className="mt-8 p-5 rounded-lg bg-stone-900 text-stone-100 text-sm">
          <h3 className="font-medium text-white mb-3">Quick reference</h3>
          <div className="space-y-2 text-xs font-mono">
            <div><span className="text-stone-500"># List your files</span></div>
            <div className="text-emerald-300">curl -H "Authorization: Bearer YOUR_KEY" {`\\`}</div>
            <div className="text-emerald-300 pl-4">https://yourdomain.com/api/v1/files</div>
            <div className="mt-3"><span className="text-stone-500"># Get rows from a sheet</span></div>
            <div className="text-emerald-300">curl -H "Authorization: Bearer YOUR_KEY" {`\\`}</div>
            <div className="text-emerald-300 pl-4">https://yourdomain.com/api/v1/sheets/SHEET_ID/rows</div>
            <div className="mt-3"><span className="text-stone-500"># Append a new row</span></div>
            <div className="text-emerald-300">curl -X POST -H "Authorization: Bearer YOUR_KEY" {`\\`}</div>
            <div className="text-emerald-300 pl-4">-H "Content-Type: application/json" {`\\`}</div>
            <div className="text-emerald-300 pl-4">-d {`'{"Field 1": "value", "Field 2": 42}'`} {`\\`}</div>
            <div className="text-emerald-300 pl-4">https://yourdomain.com/api/v1/sheets/SHEET_ID/rows</div>
          </div>
        </div>
      </div>
    </div>
  );
}
