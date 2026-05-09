import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { checkAIQuota } from "@/lib/plans";

export const runtime = "nodejs";
export const maxDuration = 30;

const client = new Anthropic();

/**
 * POST /api/smart-filter
 * Body: { query, columns: [{ name, type }], sample: [...] }
 * Returns: { filters: [...], globalLogic, explanation }
 *
 * Converts a plain-English filter request into structured filter rules
 * that the client's existing applyFilters() function understands.
 */
export async function POST(req) {
  try {
    const user = await requireUser();
    try { await checkAIQuota(user); } catch (qe) {
      return NextResponse.json({ error: qe.message, code: qe.code }, { status: qe.status || 402 });
    }
    const { query, columns, sample } = await req.json();

    if (!query?.trim() || !columns?.length) {
      return NextResponse.json({ error: "query and columns are required" }, { status: 400 });
    }

    const prompt = `You are a data filter assistant. Convert the user's plain-English query into a JSON filter specification.

Available columns:
${columns.map((c) => `- "${c.name}" (type: ${c.type})`).join("\n")}

Sample data (first 3 rows):
${JSON.stringify(sample?.slice(0, 3) ?? [], null, 2)}

User query: "${query}"

Respond ONLY with valid JSON — no markdown, no explanation, no code fences.
Return this exact shape:
{
  "filters": [
    {
      "column": "<column name>",
      "op": "<operation>",
      "value": "<value>",
      "value2": "<value2 or empty string>"
    }
  ],
  "globalLogic": "AND",
  "explanation": "<one sentence explaining what this filter does>"
}

Valid ops for text/email/phone: contains, equals, not_equals, starts_with, ends_with, is_empty, is_not_empty
Valid ops for number/currency: equals, not_equals, gt, lt, gte, lte, between, is_empty, is_not_empty
Valid ops for date: equals, before, after, between, last_7_days, last_30_days, this_month, is_empty

Rules:
- Match column names exactly (case-sensitive) from the list above
- For "top N" queries, use gt/gte with a reasonable threshold or is_not_empty
- For date ranges use before/after/between with ISO date strings
- Set globalLogic to "OR" only if the user implies "either/or"
- Keep value2 as empty string unless op is "between"
- If the query cannot be expressed as a filter, return an empty filters array with an explanation`;

    const msg = await client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 500,
      messages: [{ role: "user", content: prompt }],
    });

    const text = msg.content.filter((b) => b.type === "text").map((b) => b.text).join("");
    const clean = text.replace(/```json|```/g, "").trim();
    const result = JSON.parse(clean);

    // Add stable IDs so the client's key prop works
    result.filters = (result.filters || []).map((f, i) => ({ ...f, id: Date.now() + i }));

    await prisma.usageLog.create({
      data: { userId: user.id, event: "smart_filter", meta: { query: query.slice(0, 200) } },
    }).catch(() => {});

    return NextResponse.json(result);
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    console.error("[/api/smart-filter]", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
