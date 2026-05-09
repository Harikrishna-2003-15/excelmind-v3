"use client";

import { useEffect, useRef, useState } from "react";
import { Bell, MessageSquare, UserPlus, AlertTriangle, CheckCheck, X } from "lucide-react";

const TYPE_META = {
  comment: { icon: MessageSquare, color: "text-violet-600" },
  mention: { icon: MessageSquare, color: "text-fuchsia-600" },
  invite_accepted: { icon: UserPlus, color: "text-emerald-600" },
  workspace_invite: { icon: UserPlus, color: "text-blue-600" },
  plan_limit: { icon: AlertTriangle, color: "text-amber-600" },
};

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unread, setUnread] = useState(0);
  const dropdownRef = useRef();

  const refresh = async () => {
    try {
      const res = await fetch("/api/notifications");
      if (res.ok) {
        const d = await res.json();
        setNotifications(d.notifications || []);
        setUnread(d.unread || 0);
      }
    } catch {}
  };

  // Initial load + poll every 60s
  useEffect(() => {
    refresh();
    const id = setInterval(refresh, 60000);
    return () => clearInterval(id);
  }, []);

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    const onClick = (e) => { if (!dropdownRef.current?.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  const markAllRead = async () => {
    await fetch("/api/notifications", { method: "PATCH" });
    setUnread(0);
    setNotifications((arr) => arr.map((n) => ({ ...n, read: true })));
  };

  const handleClick = (n) => {
    if (n.link) window.location.href = n.link;
    setOpen(false);
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button onClick={() => { setOpen(!open); if (!open) refresh(); }}
        className="relative p-2 rounded-md hover:bg-stone-100 text-stone-600">
        <Bell className="w-5 h-5" />
        {unread > 0 && (
          <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-red-500 text-white text-[10px] grid place-items-center font-medium">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-lg border border-stone-200 z-50 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-stone-200">
            <div className="font-medium text-stone-900 text-sm">Notifications</div>
            {unread > 0 && (
              <button onClick={markAllRead}
                className="text-xs text-violet-600 hover:text-violet-800 flex items-center gap-1">
                <CheckCheck className="w-3 h-3" /> Mark all read
              </button>
            )}
          </div>
          <div className="max-h-96 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="p-8 text-center text-sm text-stone-500">
                <Bell className="w-8 h-8 mx-auto mb-2 text-stone-300" />
                No notifications yet
              </div>
            ) : (
              notifications.map((n) => {
                const M = TYPE_META[n.type] || { icon: Bell, color: "text-stone-500" };
                return (
                  <button key={n.id} onClick={() => handleClick(n)}
                    className={`w-full text-left px-4 py-3 border-b border-stone-100 hover:bg-stone-50 transition flex gap-3
                      ${!n.read ? "bg-violet-50/40" : ""}`}>
                    <M.icon className={`w-4 h-4 mt-0.5 shrink-0 ${M.color}`} />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm text-stone-900 line-clamp-2">{n.title}</div>
                      {n.body && <div className="text-xs text-stone-500 mt-0.5 line-clamp-2">{n.body}</div>}
                      <div className="text-[10px] text-stone-400 mt-1">{new Date(n.createdAt).toLocaleString()}</div>
                    </div>
                    {!n.read && <div className="w-1.5 h-1.5 rounded-full bg-violet-500 mt-2 shrink-0" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
