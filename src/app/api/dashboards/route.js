import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function POST(req) {
  try {
    const user = await requireUser();
    const { fileId, name, config } = await req.json();

    if (!fileId || !name || !config) {
      return NextResponse.json({ error: "Missing fields" }, { status: 400 });
    }

    const file = await prisma.file.findFirst({ where: { id: fileId, userId: user.id } });
    if (!file) return NextResponse.json({ error: "File not found" }, { status: 404 });

    const dashboard = await prisma.dashboard.create({
      data: { fileId, userId: user.id, name, config },
    });

    return NextResponse.json({ dashboard });
  } catch (err) {
    if (err.status === 401) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function GET(req) {
  try {
    const user = await requireUser();
    const { searchParams } = new URL(req.url);
    const fileId = searchParams.get("fileId");

    const where = { userId: user.id };
    if (fileId) where.fileId = fileId;

    const dashboards = await prisma.dashboard.findMany({
      where,
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ dashboards });
  } catch (err) {
    if (err.status === 401) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
