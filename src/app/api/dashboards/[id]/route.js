import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function PATCH(req, { params }) {
  try {
    const user = await requireUser();
    const dashboard = await prisma.dashboard.findFirst({
      where: { id: params.id, userId: user.id },
    });
    if (!dashboard) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const body = await req.json();
    const data = {};
    if (body.name) data.name = body.name;
    if (body.config) data.config = body.config;
    if (typeof body.isShared === "boolean") data.isShared = body.isShared;

    const updated = await prisma.dashboard.update({ where: { id: dashboard.id }, data });
    return NextResponse.json({ dashboard: updated });
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(_req, { params }) {
  try {
    const user = await requireUser();
    const dashboard = await prisma.dashboard.findFirst({
      where: { id: params.id, userId: user.id },
    });
    if (!dashboard) return NextResponse.json({ error: "Not found" }, { status: 404 });

    await prisma.dashboard.delete({ where: { id: dashboard.id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err.status === 401) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
