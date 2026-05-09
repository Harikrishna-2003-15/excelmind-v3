import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { checkAIQuota } from "@/lib/plans";

export const runtime = "nodejs";
export const maxDuration = 30;

const client = new Anthropic();

/**
 * POST /api/auto-dashboard
 * Body: { fields: [{name, type}], sample: [...rows], rowCount }
 * Returns: { dashboards: [{ name, groupBy, metric, chartType, why }] }
 *
 * Asks Claude to pick the most informative chart configurations for this dataset.
 */
export async function POST(req) {
  try {
    const user = await requireUser();
    try { await checkAIQuota(user); } catch (qe) {
      return NextResponse.json({ error: qe.message, code: qe.code }, { status: qe.status || 402 });
    }
    const { fields, sample, rowCount } = await req.json();

    if (!fields?.length) {
      return NextResponse.json({ error: "fields required" }, { status: 400 });
    }

    const prompt = `You are a data visualization expert. Recommend 3 dashboards for this dataset.

Schema:
${fields.map((f) => `- "${f.name}" (${f.type})`).join("\n")}

Total rows: ${rowCount}
Sample (first 5 rows):
${JSON.stringify(sample?.slice(0, 5) ?? [], null, 2)}

Return ONLY valid JSON, no markdown:
{
  "dashboards": [
    {
      "name": "<short descriptive name>",
      "groupBy": "<exact field name from schema>",
      "metric": "<exact numeric/currency field name>",
      "chartType": "bar" | "line" | "area" | "pie",
      "why": "<one sentence explaining why this is informative>"
    }
  ]
}

Rules:
- groupBy MUST be a field that exists in the schema (text, dropdown, or date type)
- metric MUST be a number or currency field that exists
- For time-series patterns (date field present), prefer line or area
- For categorical comparisons, prefer bar
- For composition (parts of whole, <8 categories), pie is fine
- Pick groupBy fields with reasonable cardinality (not unique IDs, not always-empty)
- Generate exactly 3 dashboards, each focused on a different angle`;

    const msg = await client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 600,
      messages: [{ role: "user", content: prompt }],
    });

    const text = msg.content.filter((b) => b.type === "text").map((b) => b.text).join("");
    const clean = text.replace(/```json|```/g, "").trim();
    const result = JSON.parse(clean);

    // Validate suggested fields actually exist
    const fieldNames = new Set(fields.map((f) => f.name));
    result.dashboards = (result.dashboards || []).filter(
      (d) => fieldNames.has(d.groupBy) && fieldNames.has(d.metric)
    );

    await prisma.usageLog.create({
      data: { userId: user.id, event: "auto_dashboard", meta: { count: result.dashboards.length } },
    }).catch(() => {});

    return NextResponse.json(result);
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    console.error("[/api/auto-dashboard]", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
