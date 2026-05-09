/**
 * Plan limits and usage tracking.
 *
 * Limits intentionally generous on Free so the product feels usable;
 * the upgrade prompts trigger at moments where the limit actually matters.
 */

import { prisma } from "./prisma";

export const PLAN_LIMITS = {
  FREE: {
    label: "Free",
    files: 5,
    sheetsPerFile: 3,
    rowsPerSheet: 500,
    aiCallsPerMonth: 30,
    workspaces: 0,        // workspaces are Pro+ only
    workspaceMembers: 0,
    versionHistoryDays: 7,
    pdfExports: true,
    excelExports: true,
  },
  PRO: {
    label: "Pro",
    files: 100,
    sheetsPerFile: 25,
    rowsPerSheet: 50000,
    aiCallsPerMonth: 500,
    workspaces: 1,
    workspaceMembers: 5,
    versionHistoryDays: 90,
    pdfExports: true,
    excelExports: true,
  },
  TEAM: {
    label: "Team",
    files: -1,             // unlimited
    sheetsPerFile: -1,
    rowsPerSheet: -1,
    aiCallsPerMonth: 5000,
    workspaces: 10,
    workspaceMembers: 25,
    versionHistoryDays: 365,
    pdfExports: true,
    excelExports: true,
  },
};

export const PRICING = {
  PRO: { monthly: 12, yearly: 120, currency: "USD" },
  TEAM: { monthly: 39, yearly: 399, currency: "USD" },
};

/**
 * Get the user's current plan limits.
 */
export function getLimits(plan) {
  return PLAN_LIMITS[plan] || PLAN_LIMITS.FREE;
}

/**
 * Count AI calls in the current calendar month for a user.
 */
export async function aiCallsThisMonth(userId) {
  const start = new Date();
  start.setDate(1);
  start.setHours(0, 0, 0, 0);

  return prisma.usageLog.count({
    where: {
      userId,
      event: { in: ["insight_request", "formula_generated", "smart_filter", "auto_dashboard", "field_suggestion"] },
      createdAt: { gte: start },
    },
  });
}

/**
 * Check whether a user can perform an AI call. Returns { ok, used, limit, plan }.
 * Throws { status: 402, message } if blocked.
 */
export async function checkAIQuota(user) {
  const limits = getLimits(user.plan);
  if (limits.aiCallsPerMonth === -1) return { ok: true, used: 0, limit: -1, plan: user.plan };
  const used = await aiCallsThisMonth(user.id);
  if (used >= limits.aiCallsPerMonth) {
    const err = new Error(`You've used ${used} of ${limits.aiCallsPerMonth} AI calls this month. Upgrade to Pro for 500/month.`);
    err.status = 402;
    err.code = "AI_QUOTA_EXCEEDED";
    throw err;
  }
  return { ok: true, used, limit: limits.aiCallsPerMonth, plan: user.plan };
}

/**
 * Check whether the user can create another file.
 */
export async function checkFileQuota(user) {
  const limits = getLimits(user.plan);
  if (limits.files === -1) return { ok: true };
  const count = await prisma.file.count({ where: { userId: user.id } });
  if (count >= limits.files) {
    const err = new Error(`You've reached the ${limits.files}-file limit on the ${limits.label} plan. Upgrade for more.`);
    err.status = 402;
    err.code = "FILE_QUOTA_EXCEEDED";
    throw err;
  }
  return { ok: true, used: count, limit: limits.files };
}

/**
 * Check whether a sheet can grow to N rows.
 */
export function checkRowLimit(user, currentRowCount, addingRows = 1) {
  const limits = getLimits(user.plan);
  if (limits.rowsPerSheet === -1) return { ok: true };
  const projected = currentRowCount + addingRows;
  if (projected > limits.rowsPerSheet) {
    const err = new Error(`This would exceed the ${limits.rowsPerSheet}-row limit per sheet on the ${limits.label} plan.`);
    err.status = 402;
    err.code = "ROW_QUOTA_EXCEEDED";
    throw err;
  }
  return { ok: true };
}

/**
 * Build a usage summary for the current user — shown in the Settings/Plan page.
 */
export async function buildUsageSummary(user) {
  const limits = getLimits(user.plan);
  const [files, aiCalls] = await Promise.all([
    prisma.file.count({ where: { userId: user.id } }),
    aiCallsThisMonth(user.id),
  ]);

  return {
    plan: user.plan,
    label: limits.label,
    usage: {
      files: { used: files, limit: limits.files },
      aiCallsThisMonth: { used: aiCalls, limit: limits.aiCallsPerMonth },
    },
    limits,
  };
}
