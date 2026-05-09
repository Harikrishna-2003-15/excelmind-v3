import { NextResponse } from "next/server";
import { BUILTIN_TEMPLATES } from "@/lib/templates";

export const runtime = "nodejs";

// Public list of built-in templates. No auth needed — these are shipped with the app.
export async function GET() {
  return NextResponse.json({
    templates: BUILTIN_TEMPLATES.map((t) => ({
      key: t.key,
      sector: t.sector,
      name: t.name,
      description: t.description,
      fieldCount: t.fields.length,
      fields: t.fields,
    })),
  });
}
