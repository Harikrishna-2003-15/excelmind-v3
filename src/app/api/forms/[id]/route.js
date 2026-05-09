import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function PATCH(req, { params }) {
  try {
    const user = await requireUser();
    const form = await prisma.publicForm.findFirst({ where: { id: params.id, userId: user.id } });
    if (!form) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const body = await req.json();
    const data = {};
    if (typeof body.title === "string" && body.title.trim()) data.title = body.title.trim();
    if (typeof body.description === "string") data.description = body.description.trim() || null;
    if (typeof body.successMessage === "string") data.successMessage = body.successMessage.trim() || null;
    if (Array.isArray(body.fields)) data.fields = body.fields;
    if (typeof body.active === "boolean") data.active = body.active;

    const updated = await prisma.publicForm.update({ where: { id: form.id }, data });
    return NextResponse.json({ form: updated });
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(_req, { params }) {
  try {
    const user = await requireUser();
    const form = await prisma.publicForm.findFirst({ where: { id: params.id, userId: user.id } });
    if (!form) return NextResponse.json({ error: "Not found" }, { status: 404 });
    await prisma.publicForm.delete({ where: { id: form.id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
