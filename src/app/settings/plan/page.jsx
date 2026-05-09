"use client";

import { useEffect, useState } from "react";
import SettingsNav from "@/components/SettingsNav";
import { Check, Loader2, Sparkles, Users, Zap, Database, ArrowLeft, ExternalLink } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";

const PLANS = [
  {
    id: "FREE",
    name: "Free",
    monthly: 0,
    description: "Get started",
    features: [
      "5 files",
      "3 sheets per file",
      "500 rows per sheet",
      "30 AI calls / month",
      "PDF & Excel export",
      "Templates & validation",
    ],
  },
  {
    id: "PRO",
    name: "Pro",
    monthly: 12,
    yearly: 120,
    description: "For solo power users",
    highlighted: true,
    features: [
      "100 files",
      "25 sheets per file",
      "50,000 rows per sheet",
      "500 AI calls / month",
      "1 workspace, 5 members",
      "90-day version history",
      "Public dashboard sharing",
    ],
  },
  {
    id: "TEAM",
    name: "Team",
    monthly: 39,
    yearly: 399,
    description: "For collaborative teams",
    features: [
      "Unlimited files & rows",
      "5,000 AI calls / month",
      "10 workspaces, 25 members each",
      "1-year version history",
      "Priority support",
      "Email notifications",
    ],
  },
];

export default function PlanPage() {
  const router = useRouter();
  const params = useSearchParams();
  const [usage, setUsage] = useState(null);
  const [billing, setBilling] = useState("monthly");
  const [loading, setLoading] = useState(null);
  const [portalLoading, setPortalLoading] = useState(false);

  useEffect(() => {
    fetch("/api/usage")
      .then((r) => r.ok ? r.json() : null)
      .then((d) => setUsage(d))
      .catch(() => {});
  }, []);

  // Show success/cancel banner after Stripe redirect
  const success = params.get("success");
  const cancelled = params.get("cancelled");

  const upgrade = async (planId) => {
    setLoading(planId);
    try {
      const res = await fetch("/api/billing/checkout", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: planId, billing }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      window.location.href = data.url;
    } catch (e) {
      alert("Could not start checkout: " + e.message);
      setLoading(null);
    }
  };

  const openPortal = async () => {
    setPortalLoading(true);
    try {
      const res = await fetch("/api/billing/portal", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      window.location.href = data.url;
    } catch (e) {
      alert("Could not open billing portal: " + e.message);
      setPortalLoading(false);
    }
  };

  const currentPlan = usage?.plan || "FREE";

  return (
    <div className="min-h-screen bg-stone-100">
      <div className="max-w-5xl mx-auto px-6 py-8">
        <button onClick={() => router.push("/")} className="text-sm text-stone-600 hover:text-stone-900 flex items-center gap-1 mb-6">
          <ArrowLeft className="w-4 h-4" /> Back to app
        </button>
        <SettingsNav />

        <div className="text-xs uppercase tracking-widest text-stone-500">Settings</div>
        <h1 className="font-serif text-4xl text-stone-900 mb-2">Plan & Billing</h1>
        <p className="text-stone-600 mb-8">Manage your subscription and view usage.</p>

        {success && (
          <div className="mb-6 p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2">
            <Check className="w-4 h-4" /> Subscription active. Welcome to Pro!
          </div>
        )}
        {cancelled && (
          <div className="mb-6 p-4 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-sm">
            Checkout cancelled. No changes were made.
          </div>
        )}

        {/* Current usage */}
        {usage && (
          <div className="mb-8 p-5 rounded-lg bg-white border border-stone-200">
            <div className="flex items-baseline justify-between mb-4 flex-wrap gap-2">
              <div>
                <div className="text-xs uppercase tracking-wider text-stone-500">Current plan</div>
                <div className="font-serif text-2xl text-stone-900">{usage.label}</div>
              </div>
              {currentPlan !== "FREE" && (
                <button onClick={openPortal} disabled={portalLoading}
                  className="text-sm px-3 py-1.5 rounded border border-stone-300 hover:bg-stone-50 flex items-center gap-1 disabled:opacity-50">
                  {portalLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ExternalLink className="w-3.5 h-3.5" />}
                  Manage subscription
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <UsageBar label="Files" used={usage.usage.files.used} limit={usage.usage.files.limit} icon={Database} />
              <UsageBar label="AI calls this month" used={usage.usage.aiCallsThisMonth.used} limit={usage.usage.aiCallsThisMonth.limit} icon={Sparkles} />
            </div>
          </div>
        )}

        {/* Billing toggle */}
        <div className="flex justify-center mb-6">
          <div className="inline-flex p-1 rounded-lg bg-stone-200">
            <button onClick={() => setBilling("monthly")}
              className={`px-4 py-1.5 rounded text-sm transition ${billing === "monthly" ? "bg-white text-stone-900 shadow" : "text-stone-600"}`}>
              Monthly
            </button>
            <button onClick={() => setBilling("yearly")}
              className={`px-4 py-1.5 rounded text-sm transition ${billing === "yearly" ? "bg-white text-stone-900 shadow" : "text-stone-600"}`}>
              Yearly <span className="ml-1 text-xs text-emerald-600 font-medium">Save 17%</span>
            </button>
          </div>
        </div>

        {/* Plan cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {PLANS.map((plan) => {
            const isCurrent = plan.id === currentPlan;
            const price = billing === "yearly" ? plan.yearly : plan.monthly;
            return (
              <div key={plan.id}
                className={`p-6 rounded-lg border-2 transition relative
                  ${plan.highlighted && !isCurrent ? "border-violet-400 bg-gradient-to-br from-violet-50 to-fuchsia-50" : "border-stone-200 bg-white"}`}>
                {plan.highlighted && !isCurrent && (
                  <div className="absolute -top-3 left-6 px-3 py-0.5 rounded-full bg-violet-600 text-white text-xs font-medium">Most popular</div>
                )}
                {isCurrent && (
                  <div className="absolute -top-3 left-6 px-3 py-0.5 rounded-full bg-emerald-600 text-white text-xs font-medium">Current plan</div>
                )}
                <div className="font-serif text-2xl text-stone-900">{plan.name}</div>
                <div className="text-sm text-stone-500 mb-4">{plan.description}</div>
                <div className="mb-5">
                  <span className="font-serif text-4xl text-stone-900">${price}</span>
                  {price > 0 && <span className="text-stone-500 text-sm ml-1">/{billing === "yearly" ? "year" : "month"}</span>}
                </div>
                <ul className="space-y-2 mb-6 min-h-[180px]">
                  {plan.features.map((f, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-stone-700">
                      <Check className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                {plan.id === "FREE" ? (
                  <button disabled className="w-full py-2.5 rounded bg-stone-100 text-stone-400 text-sm cursor-not-allowed">
                    {isCurrent ? "Current" : "Free forever"}
                  </button>
                ) : isCurrent ? (
                  <button onClick={openPortal} disabled={portalLoading}
                    className="w-full py-2.5 rounded border border-stone-300 hover:bg-stone-50 text-sm">
                    Manage
                  </button>
                ) : (
                  <button onClick={() => upgrade(plan.id)} disabled={loading === plan.id}
                    className={`w-full py-2.5 rounded text-sm transition flex items-center justify-center gap-2
                      ${plan.highlighted
                        ? "bg-violet-600 text-white hover:bg-violet-700"
                        : "bg-stone-900 text-white hover:bg-stone-800"} disabled:opacity-50`}>
                    {loading === plan.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
                    Upgrade to {plan.name}
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <p className="text-xs text-stone-500 text-center mt-8">
          Subscriptions are managed by Stripe. You can cancel anytime from your Customer Portal.
        </p>
      </div>
    </div>
  );
}

function UsageBar({ label, used, limit, icon: Icon }) {
  const isUnlimited = limit === -1;
  const pct = isUnlimited ? 0 : Math.min(100, Math.round((used / Math.max(1, limit)) * 100));
  const color = pct > 90 ? "bg-red-500" : pct > 70 ? "bg-amber-500" : "bg-violet-500";
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-xs text-stone-600 flex items-center gap-1">
          <Icon className="w-3 h-3" /> {label}
        </span>
        <span className="text-xs font-medium text-stone-900">
          {used.toLocaleString()}{isUnlimited ? "" : ` / ${limit.toLocaleString()}`}
        </span>
      </div>
      <div className="h-2 rounded-full bg-stone-200 overflow-hidden">
        <div className={`h-full ${isUnlimited ? "bg-emerald-500 w-full" : color}`}
          style={{ width: isUnlimited ? "100%" : `${pct}%` }} />
      </div>
    </div>
  );
}
