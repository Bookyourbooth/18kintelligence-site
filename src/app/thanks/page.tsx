import type { Metadata } from "next";
import { clubPlan } from "@/club";
import { dropBySlug, productBySlug, site } from "@/content";
import { stripe } from "@/lib/server";

export const metadata: Metadata = { title: "Thank you", robots: { index: false } };

/** Where Stripe Checkout sends a buyer after paying. Delivery, and the pre-order email, happen in the webhook. */
export default async function Thanks({ searchParams }: { searchParams: Promise<{ session_id?: string }> }) {
  const { session_id } = await searchParams;
  let product = "";
  let email = "";
  let preorderDay = "";
  let member = false;
  let free = false;
  if (stripe && session_id?.startsWith("cs_")) {
    try {
      const s = await stripe.checkout.sessions.retrieve(session_id);
      const slug = s.metadata?.slug ?? "";
      const plan = clubPlan(slug);
      if (s.payment_status === "paid" || (plan && s.payment_status === "no_payment_required")) {
        const drop = dropBySlug(slug);
        member = Boolean(plan);
        free = Boolean(plan?.freeDays) && !s.amount_total;
        product = productBySlug(slug)?.name ?? drop?.name ?? "";
        if (drop && s.metadata?.preorder === "yes") preorderDay = drop.day;
        email = s.customer_details?.email ?? "";
      }
    } catch {
      // An unknown or expired session still gets the general thank-you below.
    }
  }

  return (
    <main className="gut">
      <div className="wrap page">
        <a className="label g" href="/" style={{ textDecoration: "none" }}>
          ← 18K Intelligence
        </a>
        <h1>{member ? "You're in the 18K Club" : preorderDay ? "Your pre-order is in" : product ? `You're in. ${product} is yours.` : "Thank you for your order."}</h1>
        <p className="lede">
          {member ? (
            <>
              Your link to the group is on its way to {email ? <b style={{ color: "var(--ink)" }}>{email}</b> : "the email you used at checkout"}.
              Open it on the phone you use for Telegram, ask to join, and I&apos;ll let you in.
              {free && " Your free month starts today, and you haven't been charged anything."}
            </>
          ) : preorderDay ? (
            <>
              Thanks for pre-ordering the {product.toLowerCase()}. It drops on {preorderDay}, and I&apos;ll email it to{" "}
              {email ? <b style={{ color: "var(--ink)" }}>{email}</b> : "the email you used at checkout"} that day. Your confirmation is on its
              way now.
            </>
          ) : email ? (
            <>
              Your access link is on its way to <b style={{ color: "var(--ink)" }}>{email}</b>. It usually arrives within a minute.
            </>
          ) : (
            "Your access link is on its way to the email you used at checkout. It usually arrives within a minute."
          )}
        </p>
        <p>Can&apos;t see it? Check your spam folder, or {free && site.email ? <a href={`mailto:${site.email}`}>email me</a> : "reply to your Stripe receipt"} and I&apos;ll sort it out.</p>
        {preorderDay && (
          <p>
            Changed your mind? Reply to your confirmation email any time before {preorderDay} for a full refund.{" "}
            <a href="/refunds">Refund policy</a>
          </p>
        )}
        <p>
          <a className="btn au" href="/">
            Back to 18K Intelligence
          </a>
        </p>
      </div>
    </main>
  );
}
