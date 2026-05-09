import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateApiKey } from "@/lib/apiKeys";
import { getLimits } from "@/lib/plans";

export const runtime = "nodejs";

// GET /api/keys
export async function GET() {
  try {
    const user = await requireUser();
    const keys = await prisma.apiKey.findMany({
      where: { userId: user.id, revokedAt: null },
      select: { id: true, name: true, prefix: true, scopes: true, lastUsedAt: true, expiresAt: true, createdAt: true },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ keys });
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// POST /api/keys
export async function POST(req) {
  try {
    const user = await requireUser();
    const limits = getLimits(user.plan);
    if (user.plan === "FREE") {
      return NextResponse.json(
        { error: "API access is a Pro feature. Upgrade to use programmatic access.", code: "UPGRADE_REQUIRED" },
        { status: 402 }
      );
    }

    const { name, scopes = ["read", "write"] } = await req.json();
    if (!name?.trim()) return NextResponse.json({ error: "Name required" }, { status: 400 });

    const { raw, hash, prefix } = generateApiKey();
    const apiKey = await prisma.apiKey.create({
      data: {
        userId: user.id,
        name: name.trim(),
        keyHash: hash,
        prefix,
        scopes: scopes.filter((s) => ["read", "write", "admin"].includes(s)),
      },
    });

    // Return the raw key ONLY ONCE — never retrievable later
    return NextResponse.json({
      key: { id: apiKey.id, name: apiKey.name, prefix, scopes: apiKey.scopes, createdAt: apiKey.createdAt },
      rawKey: raw,
    });
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
