import { NextResponse } from "next/server";
import Stripe from "stripe";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

const stripe = process.env.STRIPE_SECRET_KEY
  ? new Stripe(process.env.STRIPE_SECRET_KEY, { apiVersion: "2024-06-20" })
  : null;

// POST /api/billing/checkout
// Body: { plan: "PRO" | "TEAM", billing: "monthly" | "yearly" }
export async function POST(req) {
  try {
    if (!stripe) {
      return NextResponse.json(
        { error: "Stripe is not configured. Add STRIPE_SECRET_KEY to .env.local." },
        { status: 503 }
      );
    }

    const user = await requireUser();
    const { plan, billing = "monthly" } = await req.json();

    if (!["PRO", "TEAM"].includes(plan)) {
      return NextResponse.json({ error: "Invalid plan" }, { status: 400 });
    }

    const priceId = {
      PRO: { monthly: process.env.STRIPE_PRICE_PRO_MONTHLY, yearly: process.env.STRIPE_PRICE_PRO_YEARLY },
      TEAM: { monthly: process.env.STRIPE_PRICE_TEAM_MONTHLY, yearly: process.env.STRIPE_PRICE_TEAM_YEARLY },
    }[plan][billing];

    if (!priceId) {
      return NextResponse.json(
        { error: `Stripe price ID not configured for ${plan}/${billing}. Set STRIPE_PRICE_${plan}_${billing.toUpperCase()} in .env.local.` },
        { status: 503 }
      );
    }

    // Create or reuse customer
    let customerId = user.stripeCustomerId;
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email,
        name: user.name || undefined,
        metadata: { userId: user.id, clerkId: user.clerkId },
      });
      customerId = customer.id;
      await prisma.user.update({
        where: { id: user.id },
        data: { stripeCustomerId: customerId },
      });
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || new URL(req.url).origin;

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: "subscription",
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${appUrl}/settings/plan?success=1`,
      cancel_url: `${appUrl}/settings/plan?cancelled=1`,
      allow_promotion_codes: true,
      metadata: { userId: user.id, plan },
    });

    return NextResponse.json({ url: session.url });
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    console.error("[/api/billing/checkout]", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
