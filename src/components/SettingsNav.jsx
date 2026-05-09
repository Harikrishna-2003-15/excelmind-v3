"use client";

import { useRouter, usePathname } from "next/navigation";
import { CreditCard, Users, Key, Webhook } from "lucide-react";

const TABS = [
  { id: "/settings/plan", label: "Plan & Billing", icon: CreditCard },
  { id: "/settings/workspaces", label: "Workspaces", icon: Users },
  { id: "/settings/api-keys", label: "API Keys", icon: Key },
  { id: "/settings/webhooks", label: "Webhooks", icon: Webhook },
];

export default function SettingsNav() {
  const router = useRouter();
  const pathname = usePathname();

  return (
    <div className="mb-6 border-b border-stone-200">
      <div className="flex flex-wrap gap-1 -mb-px">
        {TABS.map((t) => {
          const isActive = pathname === t.id;
          return (
            <button key={t.id} onClick={() => router.push(t.id)}
              className={`px-4 py-2 text-sm border-b-2 transition flex items-center gap-1.5
                ${isActive
                  ? "border-violet-600 text-violet-700 font-medium"
                  : "border-transparent text-stone-600 hover:text-stone-900 hover:border-stone-300"}`}>
              <t.icon className="w-4 h-4" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
