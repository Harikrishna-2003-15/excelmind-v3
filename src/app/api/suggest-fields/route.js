import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { checkAIQuota } from "@/lib/plans";

export const runtime = "nodejs";
export const maxDuration = 30;

const client = new Anthropic();

/**
 * POST /api/suggest-fields
 * Body: { sheetName, existingFields: [{name, type}], domain? }
 * Returns: { suggestions: [{name, type, required, options?, why}] }
 */
export async function POST(req) {
  try {
    const user = await requireUser();
    try { await checkAIQuota(user); } catch (qe) {
      return NextResponse.json({ error: qe.message, code: qe.code }, { status: qe.status || 402 });
    }
    const { sheetName, existingFields = [], domain } = await req.json();

    const prompt = `You are a data schema expert. A user is building a sheet and wants suggestions for additional fields.

Sheet name: "${sheetName || "Untitled"}"
${domain ? `Domain hint: ${domain}` : ""}
Existing fields:
${existingFields.map((f) => `- "${f.name}" (${f.type})`).join("\n") || "(none yet)"}

Suggest 5 additional fields that would commonly be tracked alongside these. Don't duplicate existing fields.

Return ONLY valid JSON, no markdown:
{
  "suggestions": [
    {
      "name": "<field name>",
      "type": "text" | "number" | "currency" | "date" | "dropdown" | "boolean" | "email" | "phone",
      "required": true | false,
      "options": ["only", "if", "type", "is", "dropdown"],
      "why": "<one short sentence>"
    }
  ]
}

Rules:
- Pick fields that are commonly tracked together with the existing ones
- Use "currency" for money amounts, "number" for counts/quantities
- Set required=true only for clearly essential fields
- Only include "options" array for dropdown type
- Keep field names clean and human-readable (Title Case)`;

    const msg = await client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 600,
      messages: [{ role: "user", content: prompt }],
    });

    const text = msg.content.filter((b) => b.type === "text").map((b) => b.text).join("");
    const clean = text.replace(/```json|```/g, "").trim();
    const result = JSON.parse(clean);

    await prisma.usageLog.create({
      data: { userId: user.id, event: "field_suggestion", meta: { count: result.suggestions?.length || 0 } },
    }).catch(() => {});

    return NextResponse.json(result);
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    console.error("[/api/suggest-fields]", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
