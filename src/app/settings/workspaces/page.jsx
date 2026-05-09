"use client";

import { useEffect, useState } from "react";
import SettingsNav from "@/components/SettingsNav";
import { useRouter } from "next/navigation";
import { Users, Plus, ArrowLeft, Loader2, X, Mail, Trash2, Crown, Shield, Eye, Lock } from "lucide-react";

const ROLE_META = {
  ADMIN: { icon: Shield, label: "Admin", color: "text-violet-600 bg-violet-50" },
  MEMBER: { icon: Users, label: "Member", color: "text-blue-600 bg-blue-50" },
  VIEWER: { icon: Eye, label: "Viewer", color: "text-stone-600 bg-stone-100" },
};

export default function WorkspacesPage() {
  const router = useRouter();
  const [workspaces, setWorkspaces] = useState(null);
  const [usage, setUsage] = useState(null);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [error, setError] = useState("");
  const [activeWs, setActiveWs] = useState(null);

  const load = async () => {
    const [wsRes, usageRes] = await Promise.all([
      fetch("/api/workspaces"),
      fetch("/api/usage"),
    ]);
    if (wsRes.ok) { const d = await wsRes.json(); setWorkspaces(d.workspaces); }
    if (usageRes.ok) setUsage(await usageRes.json());
  };
  useEffect(() => { load(); }, []);

  const create = async () => {
    if (!newName.trim()) return;
    setCreating(true); setError("");
    try {
      const res = await fetch("/api/workspaces", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newName.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.code === "UPGRADE_REQUIRED" || data.code === "WORKSPACE_LIMIT") {
          setError(data.error);
        } else throw new Error(data.error);
        return;
      }
      setNewName("");
      await load();
    } catch (e) { setError(e.message); }
    finally { setCreating(false); }
  };

  if (!workspaces) {
    return <div className="min-h-screen grid place-items-center"><Loader2 className="w-6 h-6 animate-spin text-violet-600" /></div>;
  }

  const isFree = usage?.plan === "FREE";

  return (
    <div className="min-h-screen bg-stone-100">
      <div className="max-w-5xl mx-auto px-6 py-8">
        <button onClick={() => router.push("/")} className="text-sm text-stone-600 hover:text-stone-900 flex items-center gap-1 mb-6">
          <ArrowLeft className="w-4 h-4" /> Back to app
        </button>
        <SettingsNav />

        <div className="text-xs uppercase tracking-widest text-stone-500">Settings</div>
        <h1 className="font-serif text-4xl text-stone-900 mb-2">Workspaces</h1>
        <p className="text-stone-600 mb-8">Share files and collaborate with teammates.</p>

        {/* Create new workspace */}
        <div className="mb-6 p-4 rounded-lg bg-white border border-stone-200">
          <div className="text-sm font-medium text-stone-900 mb-3 flex items-center gap-2">
            <Plus className="w-4 h-4" /> Create a workspace
          </div>
          {isFree ? (
            <div className="p-4 rounded-lg bg-amber-50 border border-amber-200 flex items-center gap-3">
              <Lock className="w-5 h-5 text-amber-600 shrink-0" />
              <div className="flex-1">
                <div className="text-sm text-amber-900 font-medium">Workspaces are a Pro feature</div>
                <div className="text-xs text-amber-800 mt-0.5">Upgrade to share files and invite up to 5 collaborators.</div>
              </div>
              <button onClick={() => router.push("/settings/plan")}
                className="px-3 py-1.5 rounded bg-violet-600 text-white text-sm hover:bg-violet-700 whitespace-nowrap">
                View plans
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
              <input value={newName} onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && create()}
                placeholder="Workspace name (e.g. Marketing Team)"
                className="flex-1 px-3 py-2 rounded border border-stone-300 text-sm" />
              <button onClick={create} disabled={!newName.trim() || creating}
                className="px-4 py-2 rounded bg-violet-600 text-white text-sm hover:bg-violet-700 disabled:opacity-50 flex items-center gap-1">
                {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                Create
              </button>
            </div>
          )}
          {error && <div className="mt-2 text-xs text-red-600">{error}</div>}
        </div>

        {/* Workspaces list */}
        {workspaces.length === 0 ? (
          <div className="p-12 text-center bg-white rounded-lg border border-stone-200">
            <Users className="w-10 h-10 text-stone-300 mx-auto mb-3" />
            <div className="text-stone-700">You're not in any workspaces yet</div>
            <div className="text-sm text-stone-500 mt-1">Create one above, or wait for an invitation.</div>
          </div>
        ) : (
          <div className="space-y-3">
            {workspaces.map((ws) => (
              <WorkspaceCard key={ws.id} workspace={ws} onChange={load} expanded={activeWs === ws.id} onToggle={() => setActiveWs(activeWs === ws.id ? null : ws.id)} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function WorkspaceCard({ workspace, onChange, expanded, onToggle }) {
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("MEMBER");
  const [inviting, setInviting] = useState(false);
  const [inviteErr, setInviteErr] = useState("");
  const [pending, setPending] = useState([]);

  useEffect(() => {
    if (!expanded) return;
    fetch(`/api/invitations?workspaceId=${workspace.id}`)
      .then((r) => r.ok ? r.json() : { invitations: [] })
      .then((d) => setPending(d.invitations || []))
      .catch(() => {});
  }, [expanded, workspace.id]);

  const invite = async () => {
    if (!inviteEmail.trim()) return;
    setInviting(true); setInviteErr("");
    try {
      const res = await fetch("/api/invitations", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workspaceId: workspace.id, email: inviteEmail.trim(), role: inviteRole }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setInviteEmail("");
      setPending((p) => [data.invitation, ...p.filter((x) => x.id !== data.invitation.id)]);
      onChange();
    } catch (e) { setInviteErr(e.message); }
    finally { setInviting(false); }
  };

  const revokeInvite = async (id) => {
    if (!confirm("Revoke this invitation?")) return;
    await fetch(`/api/invitations/${id}`, { method: "DELETE" });
    setPending((p) => p.filter((x) => x.id !== id));
  };

  const changeMemberRole = async (memberId, role) => {
    await fetch(`/api/workspaces/${workspace.id}/members/${memberId}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role }),
    });
    onChange();
  };

  const removeMember = async (memberId, name) => {
    if (!confirm(`Remove ${name} from this workspace?`)) return;
    await fetch(`/api/workspaces/${workspace.id}/members/${memberId}`, { method: "DELETE" });
    onChange();
  };

  return (
    <div className="bg-white rounded-lg border border-stone-200 overflow-hidden">
      <button onClick={onToggle}
        className="w-full px-5 py-4 flex items-center justify-between hover:bg-stone-50 text-left">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded bg-gradient-to-br from-violet-500 to-fuchsia-500 grid place-items-center text-white font-medium">
            {workspace.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <div className="font-medium text-stone-900">{workspace.name}</div>
            <div className="text-xs text-stone-500 mt-0.5">
              {workspace._count.members} member{workspace._count.members === 1 ? "" : "s"} · {workspace._count.files} file{workspace._count.files === 1 ? "" : "s"}
              {workspace._count.invitations > 0 && <> · {workspace._count.invitations} pending invite{workspace._count.invitations === 1 ? "" : "s"}</>}
            </div>
          </div>
        </div>
      </button>

      {expanded && (
        <div className="border-t border-stone-200 p-5 space-y-5">
          {/* Invite form */}
          <div>
            <div className="text-xs uppercase tracking-wider text-stone-500 mb-2">Invite a teammate</div>
            <div className="flex gap-2 flex-wrap">
              <input value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && invite()}
                placeholder="email@example.com"
                className="flex-1 min-w-[200px] px-3 py-1.5 rounded border border-stone-300 text-sm" />
              <select value={inviteRole} onChange={(e) => setInviteRole(e.target.value)}
                className="px-2 py-1.5 rounded border border-stone-300 bg-white text-sm">
                <option value="VIEWER">Viewer</option>
                <option value="MEMBER">Member</option>
                <option value="ADMIN">Admin</option>
              </select>
              <button onClick={invite} disabled={!inviteEmail.trim() || inviting}
                className="px-3 py-1.5 rounded bg-violet-600 text-white text-sm hover:bg-violet-700 disabled:opacity-50 flex items-center gap-1">
                {inviting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Mail className="w-3.5 h-3.5" />}
                Send invite
              </button>
            </div>
            {inviteErr && <div className="mt-2 text-xs text-red-600">{inviteErr}</div>}
          </div>

          {/* Pending invitations */}
          {pending.length > 0 && (
            <div>
              <div className="text-xs uppercase tracking-wider text-stone-500 mb-2">Pending invitations</div>
              <div className="space-y-1.5">
                {pending.map((inv) => (
                  <div key={inv.id} className="flex items-center justify-between p-2 rounded bg-amber-50 border border-amber-200">
                    <div className="flex items-center gap-2 min-w-0">
                      <Mail className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      <span className="text-sm text-stone-800 truncate">{inv.email}</span>
                      <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">{inv.role}</span>
                    </div>
                    <button onClick={() => revokeInvite(inv.id)}
                      className="p-1 rounded hover:bg-red-50">
                      <X className="w-3.5 h-3.5 text-red-500" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Members table */}
          <div>
            <div className="text-xs uppercase tracking-wider text-stone-500 mb-2">Members ({workspace.members.length})</div>
            <div className="space-y-1.5">
              {workspace.members.map((m) => {
                const isOwner = workspace.ownerId === m.userId;
                const RoleIcon = isOwner ? Crown : (ROLE_META[m.role]?.icon || Users);
                return (
                  <div key={m.id} className="flex items-center justify-between p-2 rounded hover:bg-stone-50">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-7 h-7 rounded-full bg-stone-200 grid place-items-center text-xs text-stone-600">
                        {(m.user.name || m.user.email).charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm text-stone-900 truncate">{m.user.name || m.user.email}</div>
                        {m.user.name && <div className="text-xs text-stone-500 truncate">{m.user.email}</div>}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {isOwner ? (
                        <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 flex items-center gap-1">
                          <Crown className="w-3 h-3" /> Owner
                        </span>
                      ) : (
                        <>
                          <select value={m.role} onChange={(e) => changeMemberRole(m.id, e.target.value)}
                            className="text-xs px-1.5 py-0.5 rounded border border-stone-300 bg-white">
                            <option value="VIEWER">Viewer</option>
                            <option value="MEMBER">Member</option>
                            <option value="ADMIN">Admin</option>
                          </select>
                          <button onClick={() => removeMember(m.id, m.user.name || m.user.email)}
                            className="p-1 rounded hover:bg-red-50">
                            <Trash2 className="w-3.5 h-3.5 text-red-500" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
