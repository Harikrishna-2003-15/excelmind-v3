import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

// GET /api/onboarding
export async function GET() {
  try {
    const user = await requireUser();
    const state = await prisma.onboardingState.upsert({
      where: { userId: user.id },
      create: { userId: user.id },
      update: {},
    });
    return NextResponse.json({ state });
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// PATCH /api/onboarding
export async function PATCH(req) {
  try {
    const user = await requireUser();
    const body = await req.json();
    const data = {};
    if (typeof body.tourCompleted === "boolean") data.tourCompleted = body.tourCompleted;
    if (typeof body.firstFileCreated === "boolean") data.firstFileCreated = body.firstFileCreated;
    if (typeof body.firstAIUse === "boolean") data.firstAIUse = body.firstAIUse;
    if (typeof body.firstShare === "boolean") data.firstShare = body.firstShare;
    if (Array.isArray(body.dismissedTips)) data.dismissedTips = body.dismissedTips;

    const state = await prisma.onboardingState.upsert({
      where: { userId: user.id },
      create: { userId: user.id, ...data },
      update: data,
    });
    return NextResponse.json({ state });
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
