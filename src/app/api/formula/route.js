import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { checkAIQuota } from "@/lib/plans";

export const runtime = "nodejs";
export const maxDuration = 30;

const client = new Anthropic();

/**
 * POST /api/formula
 * Body: { description, columns: [{name, type}], dialect?: "excel" | "googlesheets" | "vba" | "python" }
 * Returns: { formula, explanation, alternatives: [...] }
 */
export async function POST(req) {
  try {
    const user = await requireUser();
    try { await checkAIQuota(user); } catch (qe) {
      return NextResponse.json({ error: qe.message, code: qe.code }, { status: qe.status || 402 });
    }
    const { description, columns, dialect = "excel" } = await req.json();

    if (!description?.trim() || !columns?.length) {
      return NextResponse.json({ error: "description and columns required" }, { status: 400 });
    }

    const colList = columns.map((c, i) => `${String.fromCharCode(65 + i)} = ${c.name} (${c.type})`).join("\n");

    const prompt = `You are an expert spreadsheet formula writer. Generate a working formula for this request.

Available columns (column letter = field name (type)):
${colList}

User's request: "${description}"

Target dialect: ${dialect}

Return ONLY valid JSON, no markdown fences:
{
  "formula": "<the main formula>",
  "explanation": "<one paragraph explaining what it does>",
  "example": "<a concrete example with sample inputs and expected output>",
  "alternatives": [
    { "formula": "<simpler version>", "note": "<why this version is different>" }
  ]
}

Rules:
- Use real column references (A, B, C...) based on the list above
- For Excel: use SUMIF, COUNTIF, VLOOKUP, INDEX/MATCH, FILTER, XLOOKUP as appropriate
- For Google Sheets: same as Excel but ARRAYFORMULA-friendly when relevant
- For VBA: write a complete Sub or Function block
- For Python: assume a pandas DataFrame named 'df' with columns matching the field names
- If the request is ambiguous, pick the most likely interpretation and note it in explanation
- Keep formulas working and tested — no pseudo-functions`;

    const msg = await client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 800,
      messages: [{ role: "user", content: prompt }],
    });

    const text = msg.content.filter((b) => b.type === "text").map((b) => b.text).join("");
    const clean = text.replace(/```json|```/g, "").trim();
    const result = JSON.parse(clean);

    await prisma.usageLog.create({
      data: { userId: user.id, event: "formula_generated", meta: { dialect } },
    }).catch(() => {});

    return NextResponse.json(result);
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    console.error("[/api/formula]", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
