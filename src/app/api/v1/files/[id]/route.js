import { NextResponse } from "next/server";
import { authenticateRequest } from "@/lib/apiKeys";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

// GET /api/v1/files/:id
export async function GET(req, { params }) {
  try {
    const { user } = await authenticateRequest(req);
    const file = await prisma.file.findFirst({
      where: { id: params.id, userId: user.id, deletedAt: null },
      include: { sheets: { orderBy: { position: "asc" } } },
    });
    if (!file) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ file });
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: err.message || "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
