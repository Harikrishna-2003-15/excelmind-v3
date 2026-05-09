import { NextResponse } from "next/server";
import Stripe from "stripe";
import { requireUser } from "@/lib/auth";

export const runtime = "nodejs";

const stripe = process.env.STRIPE_SECRET_KEY
  ? new Stripe(process.env.STRIPE_SECRET_KEY, { apiVersion: "2024-06-20" })
  : null;

// POST /api/billing/portal — open Stripe customer portal
export async function POST(req) {
  try {
    if (!stripe) return NextResponse.json({ error: "Stripe not configured" }, { status: 503 });
    const user = await requireUser();

    if (!user.stripeCustomerId) {
      return NextResponse.json({ error: "No subscription on this account yet" }, { status: 400 });
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || new URL(req.url).origin;
    const session = await stripe.billingPortal.sessions.create({
      customer: user.stripeCustomerId,
      return_url: `${appUrl}/settings/plan`,
    });
    return NextResponse.json({ url: session.url });
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
