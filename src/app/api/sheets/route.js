import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { BUILTIN_BY_KEY } from "@/lib/templates";

export const runtime = "nodejs";

/**
 * POST /api/sheets
 * Body: { fileId, name?, templateKey?, userTemplateId?, copyFromSheetId? }
 *
 * Adds a new sheet to a file. The new sheet can be:
 *  - Empty (just one default column)
 *  - Seeded from a built-in template (templateKey)
 *  - Seeded from a user's saved template (userTemplateId)
 *  - Duplicated from another sheet in the same file (copyFromSheetId)
 */
export async function POST(req) {
  try {
    const user = await requireUser();
    const { fileId, name, templateKey, userTemplateId, copyFromSheetId } = await req.json();

    const file = await prisma.file.findFirst({
      where: { id: fileId, userId: user.id },
      include: { sheets: { orderBy: { position: "desc" }, take: 1 } },
    });
    if (!file) return NextResponse.json({ error: "File not found" }, { status: 404 });

    const nextPosition = (file.sheets[0]?.position ?? -1) + 1;
    let fields = [{ name: "Column 1", type: "text" }];
    let rows = [];
    let templateName = null;
    let templateKeyToStore = null;
    let sheetName = name?.trim() || `Sheet ${nextPosition + 1}`;

    if (copyFromSheetId) {
      const src = await prisma.sheet.findFirst({ where: { id: copyFromSheetId, fileId } });
      if (!src) return NextResponse.json({ error: "Source sheet not found" }, { status: 404 });
      fields = src.fields;
      rows = src.rows;
      templateName = src.templateName;
      templateKeyToStore = src.templateKey;
      sheetName = name?.trim() || `${src.name} (copy)`;
    } else if (templateKey && BUILTIN_BY_KEY[templateKey]) {
      const t = BUILTIN_BY_KEY[templateKey];
      fields = t.fields;
      templateName = t.name;
      templateKeyToStore = t.key;
      sheetName = name?.trim() || t.name;
    } else if (userTemplateId) {
      const ut = await prisma.template.findFirst({ where: { id: userTemplateId, userId: user.id } });
      if (!ut) return NextResponse.json({ error: "Template not found" }, { status: 404 });
      fields = ut.fields;
      templateName = ut.name;
      sheetName = name?.trim() || ut.name;
    }

    const sheet = await prisma.sheet.create({
      data: {
        fileId,
        name: sheetName,
        position: nextPosition,
        templateKey: templateKeyToStore,
        templateName,
        fields,
        rows,
      },
    });

    return NextResponse.json({ sheet });
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    console.error("[/api/sheets POST]", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
