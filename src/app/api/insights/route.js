import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { checkAIQuota } from "@/lib/plans";

export const runtime = "nodejs";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export async function POST(req) {
  try {
    const user = await requireUser();

    if (!process.env.ANTHROPIC_API_KEY) {
      return NextResponse.json(
        { error: "ANTHROPIC_API_KEY not set in .env.local" },
        { status: 500 }
      );
    }

    // Quota check
    try {
      await checkAIQuota(user);
    } catch (qe) {
      return NextResponse.json({ error: qe.message, code: qe.code }, { status: qe.status || 402 });
    }

    const { summary, question, fileId } = await req.json();
    if (!summary) {
      return NextResponse.json({ error: "Missing dataset summary" }, { status: 400 });
    }

    const userQuestion = question?.trim() || "Give me 3-5 actionable business insights about this dataset.";

    const prompt = `You are a senior data analyst reviewing a dataset. Here is a compact summary:

${JSON.stringify(summary, null, 2)}

User question: ${userQuestion}

Respond ONLY with a JSON array of insight objects. Each object must have exactly these fields:
- "kind": one of "info", "warning", or "success"
- "title": a short headline (under 80 chars)
- "body": 1-2 sentences of explanation

Return between 3 and 6 insights. No markdown, no preamble, no code fences. Just the raw JSON array.`;

    const response = await client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 1500,
      messages: [{ role: "user", content: prompt }],
    });

    const text = response.content
      .filter((c) => c.type === "text")
      .map((c) => c.text)
      .join("\n")
      .replace(/```json|```/g, "")
      .trim();

    let insights;
    try {
      insights = JSON.parse(text);
    } catch {
      const match = text.match(/\[[\s\S]*\]/);
      if (!match) throw new Error("Could not parse AI response as JSON");
      insights = JSON.parse(match[0]);
    }

    if (!Array.isArray(insights)) {
      throw new Error("AI response was not an array");
    }

    // Log usage for plan quota
    await prisma.usageLog.create({
      data: {
        userId: user.id,
        event: "insight_request",
        meta: {
          fileId: fileId || null,
          question: userQuestion.slice(0, 200),
          inputTokens: response.usage?.input_tokens,
          outputTokens: response.usage?.output_tokens,
        },
      },
    });

    return NextResponse.json({ insights });
  } catch (err) {
    if (err.status === 401) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    console.error("[/api/insights] error:", err);
    return NextResponse.json(
      { error: err.message || "Insight generation failed" },
      { status: 500 }
    );
  }
}
