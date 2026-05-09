import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

// GET /api/templates  → list user's saved templates
export async function GET() {
  try {
    const user = await requireUser();
    const templates = await prisma.template.findMany({
      where: { userId: user.id },
      orderBy: { updatedAt: "desc" },
    });
    return NextResponse.json({ templates });
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// POST /api/templates → save a custom template
export async function POST(req) {
  try {
    const user = await requireUser();
    const { name, sector, description, fields } = await req.json();

    if (!name || !Array.isArray(fields) || fields.length === 0) {
      return NextResponse.json({ error: "Name and at least one field are required" }, { status: 400 });
    }

    const template = await prisma.template.create({
      data: {
        userId: user.id,
        name,
        sector: sector || "Custom",
        description: description || null,
        fields,
      },
    });

    return NextResponse.json({ template });
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
