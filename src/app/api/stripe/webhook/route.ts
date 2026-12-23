import { after } from "next/server";
import type Stripe from "stripe";
import { clubPlan } from "@/club";
import { dropBySlug, formatMoney, productBySlug, site } from "@/content";
import { clubFirstPayment, clubJoined, clubLeft } from "@/lib/club";
import { postToMeta, purchaseEvent } from "@/lib/meta-server";
import { accessUrl, button, esc, layout, mailer, saveContact, stripe } from "@/lib/server";

/**
 * Stripe webhook: delivers a pack after payment, or confirms a pre-order of a
 * drop (site.drops) and says when it comes out.
 *
 * The signature check is the whole security model. The URL is public, so
 * without it anyone could POST "payment succeeded" and get a course. It
 * needs the RAW body: parse it first and the signature no longer matches.
 *
 * Stripe retries on any non-2xx and can deliver the same event twice, so a
 * repeat only re-sends the same access email; Meta counts the sale once.
 *
 * Once delivered, the sale goes to Meta as a Purchase if the buyer said yes
 * to advertising cookies before pressing to buy (lib/meta-server).
 */
export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripe || !secret) return Response.json({ error: "Stripe not configured" }, { status: 503 });

  const raw = await request.text();
  const sig = request.headers.get("stripe-signature") ?? "";
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(raw, sig, secret);
  } catch {
    return Response.json({ error: "Invalid signature" }, { status: 400 });
  }

  // These two are sent only if the endpoint in Stripe listens for them (README, "The 18K Club").
  if (event.type === "customer.subscription.deleted") {
    await clubLeft(event.data.object);
    return Response.json({ received: true });
  }

  if (event.type === "invoice.paid") {
    return (await clubFirstPayment(event.data.object)) ? Response.json({ received: true }) : Response.json({ error: "First payment email failed" }, { status: 500 });
  }

  if (event.type !== "checkout.session.completed" && event.type !== "checkout.session.async_payment_succeeded") {
    return Response.json({ received: true });
  }

  const session = event.data.object as Stripe.Checkout.Session;
  const slug = session.metadata?.slug ?? "";
  // A free month has nothing to pay today, which Stripe can report either way.
  const settled = session.payment_status === "paid" || (Boolean(clubPlan(slug)) && session.payment_status === "no_payment_required");
  if (!settled) return Response.json({ received: true });

  if (clubPlan(slug)) {
    // 500 so Stripe tries again, instead of a paying member never getting in.
    return (await clubJoined(session)) ? Response.json({ received: true }) : Response.json({ error: "Welcome email failed" }, { status: 500 });
  }
  const product = productBySlug(slug);
  const drop = product ? undefined : dropBySlug(slug);
  const item = product ?? drop;
  const preorder = Boolean(drop) && session.metadata?.preorder === "yes";
  const email = session.customer_details?.email ?? session.customer_email ?? "";
  const name = session.customer_details?.name ?? "";
  if (!item || !email) {
    console.error("webhook: paid session without product or email", session.id);
    return Response.json({ received: true });
  }

  const m = mailer();
  if (!m) {
    // 500 so Stripe retries once email is configured, instead of a buyer never getting access.
    console.error("webhook: RESEND_API_KEY is not set; access email not sent", session.id);
    return Response.json({ error: "Email not configured" }, { status: 500 });
  }

  const hey = `<p>Hey${name ? ` ${esc(name.split(/\s+/)[0])}` : ""},</p>`;
  // The buyer ticked Stripe's terms box (lib/checkout): confirm what they agreed to, as UK law asks for digital content.
  const agreed = session.consent?.terms_of_service === "accepted";
  const policy = `<a href="${site.url}/refunds">refund policy</a>`;
  const link = accessUrl(item.slug);
  const sent = await m.resend.emails.send(
    preorder && drop
      ? {
          from: m.from,
          to: email,
          subject: `Your pre-order: ${drop.name}`,
          html: layout(
            `${hey}<p>Thanks for pre-ordering <b>${esc(drop.name)}</b>. You're all set. It drops on ${esc(drop.day)}, and I'll email it to you that day.</p>
<p>Changed your mind? Reply to this email any time before ${esc(drop.day)} and I'll refund you in full.${agreed ? ` When you paid, you agreed that once you have the video, your 14-day right to cancel ends, so there are no refunds after that (see the ${policy}).` : ""}</p>
<p>Your receipt from Stripe comes separately. Keep this email so you know where your pre-order came from.</p>
<p>Questions before then? Just reply to this email.</p><p>Kwame<br>18K Intelligence</p>`,
          ),
        }
      : {
          from: m.from,
          to: email,
          subject: `Your access to ${item.name}`,
          html: layout(
            `${hey}<p>Thanks for buying <b>${esc(item.name)}</b>. Here's your access. Keep this email: the link is yours for life, including future updates.</p>
${link ? button(link, `Open ${item.name}`) : "<p>Your access link is on its way in a separate email.</p>"}
${agreed ? `<p>When you paid, you agreed that access starts now and your 14-day right to cancel ends. If it doesn't work and I can't fix it, you still get a full refund (see the ${policy}).</p>\n` : ""}<p>Questions or stuck on something? Just reply to this email.</p><p>Kwame<br>18K Intelligence</p>`,
          ),
        },
  );
  if (sent.error) {
    console.error("webhook: access email failed", session.id, sent.error);
    return Response.json({ error: "Access email failed" }, { status: 500 });
  }

  await saveContact(email, `customer: ${item.slug}`, name);
  if (m.ownerTo) {
    const paid = formatMoney(session.amount_total ?? 0, session.currency ?? "gbp");
    await m.resend.emails.send({
      from: m.from,
      to: m.ownerTo,
      subject: preorder ? `💰 Pre-order: ${item.name}` : `💰 Sale: ${item.name}`,
      html: layout(
        preorder && drop
          ? `<p>${esc(email)} pre-ordered <b>${esc(drop.name)}</b> for ${paid}. They're expecting it by email on ${esc(drop.day)}.</p>`
          : `<p>${esc(email)} bought <b>${esc(item.name)}</b> for ${paid}.</p>`,
      ),
    });
  }
  const sale = await purchaseEvent(session, item, site.url);
  if (sale) after(() => postToMeta([sale]));
  return Response.json({ received: true });
}
