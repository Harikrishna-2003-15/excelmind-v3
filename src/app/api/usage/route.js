import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { buildUsageSummary } from "@/lib/plans";

export const runtime = "nodejs";

export async function GET() {
  try {
    const user = await requireUser();
    const summary = await buildUsageSummary(user);
    return NextResponse.json(summary);
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
