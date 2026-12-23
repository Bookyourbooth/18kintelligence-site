import "server-only";
import { revalidatePath } from "next/cache";
import type Stripe from "stripe";
import { club, clubPlan, showsPrice, type ClubPlan } from "@/club";
import { bookingSrc } from "@/lib/booking";
import { formatMoney, site } from "@/content";
import type { CheckoutResult } from "@/lib/checkout";
import { postToMeta, purchaseEvent, saleMetadata } from "@/lib/meta-server";
import { accessUrl, button, esc, layout, mailer, saveContact, stripe, withRetry } from "@/lib/server";

/** The Telegram invite link. Until it's set, Kwame sends it to each new person himself. */
const groupUrl = () => accessUrl(club.plans[0].slug);

/** Whether someone can pay by card right now: payments are on, Stripe is set up and there's a group to send them to. */
export const clubTakesCards = () => club.payments && Boolean(stripe && groupUrl());

/** Whether someone can join right now, by email or by card. */
export const clubOpen = () => !club.payments || clubTakesCards();

/** The sessions that haven't ended yet. */
export const comingUp = () => club.sessions.filter((s) => Date.parse(s.ends) > Date.now());

/** The email someone gets when they join with their email address: how to get into the group, and what's coming up. */
export function clubEmail(): string {
  const link = groupUrl();
  const dates = comingUp()
    .map((s) => `<li style="margin-bottom:14px"><b>${esc(s.when)}</b><br>${esc(s.kind)}: ${esc(s.title)}<br><span style="color:#aba79f">${esc(s.where)}. Bring: ${esc(s.bring)}</span></li>`)
    .join("");
  return `<p>Hey,</p><p>Thanks for asking to join the 18K Club. ${link ? "Here's how to get in:" : "I let people into the Telegram group by hand, so I'll send you your link myself. While you wait:"}</p>
<ol style="padding-left:20px"><li>Get Telegram on your phone if you don't have it. It's free.</li>${
    link ? "<li>Press the button below and ask to join, with the Telegram name you gave me. I check everyone myself, so it can take a few hours.</li>" : ""
  }<li>${link ? "Once you're in" : "When you're in"}, say hello in Introductions: who you are and the one thing you want to build or learn first. I'll reply with where I'd start.</li></ol>
${link ? button(link, "Ask to join the group") : ""}
${dates ? `<p>Put these in your diary (UK time):</p><ul style="padding-left:20px">${dates}</ul>` : ""}
<p>${showsPrice() ? "You don't pay on the website. I'll message you about payment myself." : `${club.freeNote} ${club.feeNote} Nothing gets charged without you paying it.`}</p>
<p><b>All my courses and packs are free for members.</b> The courses come out ${club.coursesWhen}, and I'll email you when they do.</p>
<p><b>Want more of my time?</b> I teach one to one as well: ${club.oneToOne.calls} a month, just on what you're working on. It's paid, and I take ${club.oneToOne.places} people at a time. <a href="${esc(bookingSrc(club.oneToOne.focus, "/club"))}" style="color:#d4af5a">Book a free call</a> and we'll see if it's right for you.</p>
<p>Know someone who'd like it? Send them <a href="${site.url}/club" style="color:#d4af5a">the Club page</a>. I check everyone before they join.</p>
<p>Got a question? Reply to this email.</p><p>Kwame<br>18K Intelligence</p>`;
}

/** The note to Kwame about someone who asked to join: what he needs to vet them and spot them in the group's join requests. */
export const clubOwnerEmail = ({ email, telegram, invitedBy }: { email: string; telegram: string; invitedBy: string }) =>
  `<p><b>${esc(telegram || email)}</b> wants to join the 18K Club.</p>
<p>Telegram: <b>${esc(telegram || "not given")}</b><br>Email: ${esc(email)}<br>Invited by: ${esc(invitedBy || "nobody named")}</p>
<p>${
    groupUrl()
      ? "They've been sent the group link. When that name shows up in the group's join requests, approve it or turn it down there."
      : "The site doesn't have your group link yet, so send it to them yourself."
  }</p><p>Want to ask them something first? Reply to this email.</p>`;

/** A Stripe price's name for this plan at this amount. The amount is part of it, so a new price never edits an old member's. */
const lookupKey = (plan: ClubPlan, amount: number) => `${plan.slug}-${club.currency}-${amount}-month`;

async function findPrice(plan: ClubPlan, amount: number): Promise<string | null> {
  const found = await stripe!.prices.list({ lookup_keys: [lookupKey(plan, amount)], active: true, limit: 1 });
  return found.data[0]?.id ?? null;
}

/** Finds the plan's monthly price in Stripe, and makes it the first time it's needed. */
async function priceId(plan: ClubPlan, amount: number): Promise<string> {
  const found = await findPrice(plan, amount);
  if (found) return found;
  try {
    const made = await stripe!.prices.create({
      currency: club.currency,
      unit_amount: amount,
      recurring: { interval: "month" },
      lookup_key: lookupKey(plan, amount),
      product_data: { name: plan.name },
    });
    return made.id;
  } catch (err) {
    // Two people pressing Join at the same moment: the other one made it.
    const again = await findPrice(plan, amount);
    if (again) return again;
    throw err;
  }
}

/** Everyone who has ever paid the founding price counts, so a place isn't resold. */
const EVER = new Set(["active", "trialing", "past_due", "canceled", "unpaid", "paused"]);

async function countMembers(plan: ClubPlan, amount: number): Promise<number> {
  const price = await findPrice(plan, amount);
  if (!price) return 0;
  let n = 0;
  for await (const sub of stripe!.subscriptions.list({ price, status: "all", limit: 100 })) if (EVER.has(sub.status)) n++;
  return n;
}

export type ClubOffer = { founding: boolean; amount: number };

/** Today's Club price. If Stripe can't be read, it shows the founding offer. */
export async function clubOffer(): Promise<ClubOffer> {
  const [main] = club.plans;
  let founding = true;
  if (stripe && club.payments) {
    try {
      founding = (await countMembers(main, main.price)) < club.foundingPlaces;
    } catch (err) {
      console.error("club: couldn't count members", err);
    }
  }
  return { founding, amount: founding ? main.price : club.standardPrice };
}

/**
 * Starts Stripe Checkout for a monthly Club membership. The price is worked out here, never taken from the browser.
 * `shown` is what their button said, in pounds: if the founding places filled after the page loaded, they're told
 * before they get to Stripe.
 */
export async function startClubCheckout(slug: string, request: Request, shown?: number): Promise<CheckoutResult> {
  const plan = clubPlan(slug);
  if (!plan) return { error: "That membership isn't available.", status: 404 };
  if (!club.payments) return { error: "Joining is by email for now. Put yours in on the Club page.", status: 409 };
  if (!stripe || !clubTakesCards()) return { error: "The Club isn't open yet. Join the waitlist and I'll email you when it is.", status: 409 };

  const base = process.env.NEXT_PUBLIC_SITE_URL ?? new URL(request.url).origin;
  try {
    const { amount } = await clubOffer();
    if (shown !== undefined && Math.round(shown * 100) !== amount) {
      revalidatePath("/club");
      return { error: `The founding places have just filled up, so the Club is now ${formatMoney(amount, club.currency)} a month. Refresh the page to join at that price.`, status: 409 };
    }
    const terms = `${base}/club/terms`;
    const params: Stripe.Checkout.SessionCreateParams = {
      mode: "subscription",
      line_items: [{ price: await priceId(plan, amount), quantity: 1 }],
      metadata: { slug: plan.slug, ...saleMetadata(request) },
      subscription_data: { metadata: { slug: plan.slug } },
      custom_fields: [
        { key: "telegram", type: "text", label: { type: "custom", custom: "Your name or @username on Telegram" } },
        { key: "goal", type: "text", optional: true, label: { type: "custom", custom: "What do you want to build or learn first?" } },
      ],
      success_url: `${base}/thanks?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${base}/club`,
    };
    const agree = `I'm 18 or over and I agree to the [Club terms](${terms}). I'll pay ${formatMoney(amount, club.currency)} every month until I cancel. I can cancel online any time, and get a full refund within ${club.refundDays} days of joining.`;
    let session: Stripe.Checkout.Session;
    try {
      session = await stripe.checkout.sessions.create({
        ...params,
        consent_collection: { terms_of_service: "required" },
        custom_text: { terms_of_service_acceptance: { message: agree } },
      });
    } catch (err) {
      // Same as lib/checkout: Stripe refuses the tick box until a terms of service URL is saved in the Dashboard.
      const e = err as { type?: string; message?: string };
      if (e.type !== "StripeInvalidRequestError" || !/terms of service/i.test(e.message ?? "")) throw err;
      console.error("club: no tick box, because Stripe has no terms of service URL");
      session = await stripe.checkout.sessions.create({ ...params, custom_text: { submit: { message: agree } } });
    }
    if (!session.url) throw new Error("Stripe returned no checkout URL");
    return { url: session.url };
  } catch (err) {
    console.error("club: checkout failed", err);
    return { error: "We couldn't start checkout. Please try again.", status: 502 };
  }
}

const field = (session: Stripe.Checkout.Session, key: string) => session.custom_fields?.find((f) => f.key === key)?.text?.value?.trim() ?? "";
const hey = (name: string) => `<p>Hey${name ? ` ${esc(name.split(/\s+/)[0])}` : ""},</p>`;

/**
 * A paid sign-up, from the Stripe webhook: the welcome email with the group link and what they agreed to, and a note
 * to Kwame with the Telegram name to approve. Returns false if the welcome email couldn't go, so Stripe tries again.
 */
export async function clubJoined(session: Stripe.Checkout.Session): Promise<boolean> {
  const plan = clubPlan(session.metadata?.slug ?? "");
  const email = session.customer_details?.email ?? "";
  if (!plan || !email) {
    console.error("club: paid session without plan or email", session.id);
    return true;
  }
  const m = mailer();
  if (!m) return false;
  const name = session.customer_details?.name ?? "";
  const paid = formatMoney(session.amount_total ?? 0, session.currency ?? club.currency);
  const next = comingUp()[0];
  const link = groupUrl();

  const sent = await withRetry(() =>
    m.resend.emails.send(
      {
        from: m.from,
        to: email,
        subject: "You're in the 18K Club",
        html: layout(
          `${hey(name)}<p>Welcome to the Club. Here's how to get in:</p>
<ol style="padding-left:20px"><li>Get Telegram on your phone if you don't have it. It's free.</li><li>Press the button below and ask to join. I check each name by hand, so it can take a few hours.</li><li>Once you're in, say hello in Introductions: who you are and the one thing you want to build or learn first. I'll reply with where I'd start.</li></ol>
${link ? button(link, "Ask to join the group") : "<p>Your invite link is on its way in a separate email.</p>"}
${next ? `<p><b>Next up:</b> ${esc(next.kind)}, ${esc(next.when)}. ${esc(next.title)}. The link to join is pinned in the group.</p>` : ""}
<p><b>Your membership:</b> ${esc(plan.name)}, ${paid} a month. It renews every month on the date you joined until you cancel, and your price stays the same for as long as you're a member. <a href="${site.url}/club/manage">Cancel or change your card online</a> any time and you keep access until the end of the month you've paid for.</p>
<p>Changed your mind? Reply to this email within ${club.refundDays} days of joining and I'll refund you in full. The <a href="${site.url}/club/terms">Club terms</a> are here.</p>
<p>Kwame<br>18K Intelligence</p>`,
        ),
      },
      { idempotencyKey: `club-welcome-${session.id}` },
    ),
  );
  if (sent.error) {
    console.error("club: welcome email failed", session.id, sent.error);
    return false;
  }

  // Places left may have changed.
  revalidatePath("/club");
  await saveContact(email, `customer: ${plan.slug}`, name);
  const owner = m.ownerTo;
  if (owner) {
    const goal = field(session, "goal");
    await withRetry(() =>
      m.resend.emails.send(
        {
          from: m.from,
          to: owner,
          subject: `💰 New Club member: ${name || email}`,
          html: layout(
            `<p><b>${esc(name || "No name given")}</b> (${esc(email)}) joined <b>${esc(plan.name)}</b> at ${paid} a month.</p>
<p>Telegram: <b>${esc(field(session, "telegram") || "not given")}</b>. Approve this name in the group's join requests.</p>
${goal ? `<p>Wants to build or learn first: ${esc(goal)}</p>` : ""}`,
          ),
        },
        { idempotencyKey: `club-owner-${session.id}` },
      ),
    );
  }
  const sale = await purchaseEvent(session, plan, site.url);
  if (sale) await postToMeta([sale]);
  return true;
}

/** A membership that has ended, from the Stripe webhook: tells the member, and tells Kwame who to take out of the group. */
export async function clubLeft(sub: Stripe.Subscription): Promise<void> {
  const plan = clubPlan(sub.metadata?.slug ?? "");
  const m = mailer();
  if (!plan || !m || !stripe) return;
  revalidatePath("/club");
  const customer = await stripe.customers.retrieve(typeof sub.customer === "string" ? sub.customer : sub.customer.id);
  if (customer.deleted || !customer.email) return;
  const { email } = customer;
  const name = customer.name ?? "";
  await withRetry(() =>
    m.resend.emails.send(
      {
        from: m.from,
        to: email,
        subject: "Your 18K Club membership has ended",
        html: layout(
          `${hey(name)}<p>Your membership has ended and you won't be charged again. I'll take you out of the group today.</p><p>If there's something I could have done better, reply and tell me. You can <a href="${site.url}/club">join again</a> any time at the price on the page that day.</p><p>Kwame<br>18K Intelligence</p>`,
        ),
      },
      { idempotencyKey: `club-left-${sub.id}` },
    ),
  );
  const owner = m.ownerTo;
  if (!owner) return;
  await withRetry(() =>
    m.resend.emails.send(
      {
        from: m.from,
        to: owner,
        subject: `Club member left: ${name || email}`,
        html: layout(`<p><b>${esc(name || email)}</b> (${esc(email)}) has left <b>${esc(plan.name)}</b>. Take them out of the Telegram group today.</p>`),
      },
      { idempotencyKey: `club-left-owner-${sub.id}` },
    ),
  );
}

/**
 * Stripe's own page where members sign in with their email to cancel or change their card. Its settings are made here
 * the first time it's asked for, so there's nothing to set up in the Dashboard.
 */
export async function clubPortalUrl(): Promise<string | null> {
  if (!stripe || !club.payments) return null;
  for await (const c of stripe.billingPortal.configurations.list({ active: true, limit: 100 })) {
    if (c.metadata?.for === "18k-club" && c.login_page.url) return c.login_page.url;
  }
  const made = await stripe.billingPortal.configurations.create({
    metadata: { for: "18k-club" },
    business_profile: { headline: "Manage your 18K Club membership", privacy_policy_url: `${site.url}/privacy`, terms_of_service_url: `${site.url}/club/terms` },
    default_return_url: `${site.url}/club`,
    login_page: { enabled: true },
    features: {
      subscription_cancel: { enabled: true, mode: "at_period_end" },
      payment_method_update: { enabled: true },
      invoice_history: { enabled: true },
      customer_update: { enabled: true, allowed_updates: ["email", "name"] },
    },
  });
  return made.login_page.url;
}
