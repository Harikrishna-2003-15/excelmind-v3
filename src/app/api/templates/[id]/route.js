import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function PATCH(req, { params }) {
  try {
    const user = await requireUser();
    const t = await prisma.template.findFirst({ where: { id: params.id, userId: user.id } });
    if (!t) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const body = await req.json();
    const updated = await prisma.template.update({
      where: { id: t.id },
      data: {
        name: body.name ?? t.name,
        sector: body.sector ?? t.sector,
        description: body.description ?? t.description,
        fields: body.fields ?? t.fields,
      },
    });
    return NextResponse.json({ template: updated });
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(_req, { params }) {
  try {
    const user = await requireUser();
    const t = await prisma.template.findFirst({ where: { id: params.id, userId: user.id } });
    if (!t) return NextResponse.json({ error: "Not found" }, { status: 404 });
    await prisma.template.delete({ where: { id: t.id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
