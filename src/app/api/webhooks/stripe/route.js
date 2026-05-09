import { NextResponse } from "next/server";
import Stripe from "stripe";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

const stripe = process.env.STRIPE_SECRET_KEY
  ? new Stripe(process.env.STRIPE_SECRET_KEY, { apiVersion: "2024-06-20" })
  : null;

const PRICE_TO_PLAN = {
  [process.env.STRIPE_PRICE_PRO_MONTHLY || ""]: "PRO",
  [process.env.STRIPE_PRICE_PRO_YEARLY || ""]: "PRO",
  [process.env.STRIPE_PRICE_TEAM_MONTHLY || ""]: "TEAM",
  [process.env.STRIPE_PRICE_TEAM_YEARLY || ""]: "TEAM",
};

export async function POST(req) {
  if (!stripe) return NextResponse.json({ error: "Stripe not configured" }, { status: 503 });

  const sig = req.headers.get("stripe-signature");
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!sig || !secret) return NextResponse.json({ error: "Missing signature" }, { status: 400 });

  let event;
  try {
    const body = await req.text();
    event = stripe.webhooks.constructEvent(body, sig, secret);
  } catch (err) {
    return NextResponse.json({ error: `Webhook signature verification failed: ${err.message}` }, { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object;
        const sub = await stripe.subscriptions.retrieve(session.subscription);
        await syncSubscription(session.customer, sub);
        break;
      }
      case "customer.subscription.created":
      case "customer.subscription.updated": {
        const sub = event.data.object;
        await syncSubscription(sub.customer, sub);
        break;
      }
      case "customer.subscription.deleted": {
        const sub = event.data.object;
        await prisma.user.updateMany({
          where: { stripeCustomerId: sub.customer },
          data: { plan: "FREE", stripeSubscriptionId: null },
        });
        break;
      }
    }
    return NextResponse.json({ received: true });
  } catch (err) {
    console.error("[stripe webhook handler]", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

async function syncSubscription(customerId, sub) {
  const priceId = sub.items.data[0]?.price?.id;
  const plan = PRICE_TO_PLAN[priceId] || "FREE";
  const active = ["active", "trialing"].includes(sub.status);

  await prisma.user.updateMany({
    where: { stripeCustomerId: customerId },
    data: {
      plan: active ? plan : "FREE",
      stripeSubscriptionId: sub.id,
    },
  });
}
