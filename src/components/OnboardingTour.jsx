"use client";

import { useEffect, useState } from "react";
import { ArrowRight, ArrowLeft, X, FileSpreadsheet, Sparkles, Share2, BarChart3, CheckCircle2 } from "lucide-react";

const STEPS = [
  {
    icon: FileSpreadsheet,
    title: "Welcome to ExcelMind AI",
    body: "A smart spreadsheet alternative. You can upload existing Excel/CSV files, or start from one of 90+ templates we built for common business workflows.",
    cta: "Show me how it works",
  },
  {
    icon: FileSpreadsheet,
    title: "Start with a template",
    body: "Click 'New from Template' in the left sidebar. Pick from sectors like HR, Sales, Finance, Healthcare, Real Estate. Each template has the right fields, validation rules, and dropdowns already set up.",
    cta: "Got it",
  },
  {
    icon: Sparkles,
    title: "Use AI to do the boring work",
    body: "Once you have data, ask Claude in the AI Insights view. Or use Smart Filter ('show me high-priority leads from last month') in the Filter view. AI Auto-generate creates dashboards from your schema.",
    cta: "Cool",
  },
  {
    icon: BarChart3,
    title: "Six ways to view your data",
    body: "Beyond the default table: Dashboard charts with KPIs, Pivot Tables, Kanban boards (for status fields), Calendar (for date fields), Predictive forecasts, and global Quality Scan for errors.",
    cta: "Nice",
  },
  {
    icon: Share2,
    title: "Share with your team",
    body: "Click the share icon on any file or dashboard. Choose WhatsApp, Email, X, LinkedIn, or copy the link. Recipients don't need an account. You can also create a public form that writes submissions into your sheet.",
    cta: "Got it",
  },
  {
    icon: CheckCircle2,
    title: "You're all set",
    body: "Press Ctrl+K anywhere to search across all your files. Press Ctrl+/ to see all keyboard shortcuts. Now go build something.",
    cta: "Start building",
  },
];

export default function OnboardingTour({ onComplete }) {
  const [step, setStep] = useState(0);
  const Step = STEPS[step];
  const Icon = Step.icon;
  const isLast = step === STEPS.length - 1;

  const finish = async () => {
    await fetch("/api/onboarding", {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tourCompleted: true }),
    }).catch(() => {});
    onComplete?.();
  };

  return (
    <div className="fixed inset-0 bg-black/40 z-50 grid place-items-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden">
        <div className="px-6 pt-6 pb-4 bg-gradient-to-br from-violet-600 to-fuchsia-600 text-white">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              {STEPS.map((_, i) => (
                <span key={i} className={`block h-1.5 rounded-full transition-all ${i === step ? "bg-white w-6" : i < step ? "bg-white/70 w-1.5" : "bg-white/30 w-1.5"}`} />
              ))}
            </div>
            <button onClick={finish} className="p-1 rounded hover:bg-white/10">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="w-12 h-12 rounded-full bg-white/20 grid place-items-center mb-3">
            <Icon className="w-6 h-6" />
          </div>
          <div className="text-xs uppercase tracking-widest opacity-90">Step {step + 1} of {STEPS.length}</div>
          <h2 className="font-serif text-2xl mt-1">{Step.title}</h2>
        </div>
        <div className="p-6">
          <p className="text-stone-700 leading-relaxed">{Step.body}</p>
          <div className="mt-5 flex items-center justify-between gap-2">
            <button onClick={() => setStep(Math.max(0, step - 1))}
              disabled={step === 0}
              className="px-3 py-2 rounded text-sm text-stone-600 hover:bg-stone-50 disabled:opacity-30 disabled:cursor-not-allowed flex items-center gap-1">
              <ArrowLeft className="w-4 h-4" /> Back
            </button>
            <button onClick={isLast ? finish : () => setStep(step + 1)}
              className="px-4 py-2 rounded bg-violet-600 text-white text-sm hover:bg-violet-700 flex items-center gap-2">
              {Step.cta} <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          <button onClick={finish}
            className="mt-3 w-full text-xs text-center text-stone-400 hover:text-stone-600">
            Skip tour
          </button>
        </div>
      </div>
    </div>
  );
}
