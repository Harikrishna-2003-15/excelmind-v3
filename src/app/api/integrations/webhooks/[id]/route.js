import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function PATCH(req, { params }) {
  try {
    const user = await requireUser();
    const hook = await prisma.webhook.findFirst({ where: { id: params.id, userId: user.id } });
    if (!hook) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const body = await req.json();
    const data = {};
    if (typeof body.active === "boolean") data.active = body.active;
    if (Array.isArray(body.events)) data.events = body.events;
    if (typeof body.url === "string") data.url = body.url;

    const updated = await prisma.webhook.update({ where: { id: hook.id }, data });
    return NextResponse.json({ webhook: updated });
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(_req, { params }) {
  try {
    const user = await requireUser();
    const hook = await prisma.webhook.findFirst({ where: { id: params.id, userId: user.id } });
    if (!hook) return NextResponse.json({ error: "Not found" }, { status: 404 });
    await prisma.webhook.delete({ where: { id: hook.id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
