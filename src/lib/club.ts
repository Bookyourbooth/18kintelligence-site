import "server-only";
import { revalidatePath } from "next/cache";
import type Stripe from "stripe";
import { club, clubPlan, type ClubPlan } from "@/club";
import { formatMoney, site } from "@/content";
import type { CheckoutResult } from "@/lib/checkout";
import { postToMeta, purchaseEvent, saleMetadata } from "@/lib/meta-server";
import { accessUrl, button, esc, layout, mailer, saveContact, stripe, withRetry } from "@/lib/server";

/** The Telegram invite link. Empty until the group exists, which keeps the Club closed. */
const groupUrl = () => accessUrl(club.plans[0].slug);

/** Whether someone can join right now: Stripe is set up and there's a group to send them to. */
export const clubOpen = () => Boolean(stripe && groupUrl());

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

const DAY = 86_400;
const NOW = new Set(["active", "trialing", "past_due"]);
const isMember = (sub: Stripe.Subscription) => NOW.has(sub.status);

/**
 * Whether a membership holds a founding place. Members do, free month included, and so does anyone who left after a
 * month they paid for, so a place isn't sold twice. Someone who leaves in their free month, never pays, or is
 * refunded gives theirs back: 25 days is longer than a refund or Stripe's card retries take, and shorter than a month.
 */
function holdsFoundingPlace(sub: Stripe.Subscription): boolean {
  if (isMember(sub) || sub.status === "unpaid" || sub.status === "paused") return true;
  if (sub.status !== "canceled") return false;
  const paidFrom = sub.trial_end ?? sub.start_date;
  return (sub.ended_at ?? 0) - paidFrom >= 25 * DAY;
}

async function countMembers(plan: ClubPlan, amount: number, counts: (sub: Stripe.Subscription) => boolean): Promise<number> {
  const price = await findPrice(plan, amount);
  if (!price) return 0;
  let n = 0;
  for await (const sub of stripe!.subscriptions.list({ price, status: "all", limit: 100 })) if (counts(sub)) n++;
  return n;
}

export type ClubOffer = { founding: boolean; amount: number; oneToOneOpen: boolean };

/** Today's Club price, and whether a one-to-one place is free. If Stripe can't be read, it shows the founding offer. */
export async function clubOffer(): Promise<ClubOffer> {
  const [main, oneToOne] = club.plans;
  let founding = true;
  let oneToOneOpen = true;
  if (stripe) {
    try {
      const [first, seats] = await Promise.all([countMembers(main, main.price, holdsFoundingPlace), countMembers(oneToOne, oneToOne.price, isMember)]);
      founding = first < club.foundingPlaces;
      oneToOneOpen = seats < club.oneToOnePlaces;
    } catch (err) {
      console.error("club: couldn't count members", err);
    }
  }
  return { founding, amount: founding ? main.price : club.standardPrice, oneToOneOpen };
}

/**
 * Starts Stripe Checkout for a monthly Club membership. The price is worked out here, never taken from the browser.
 * `shown` is what their button said, in pounds: if the founding places filled after the page loaded, they're told
 * before they get to Stripe.
 */
export async function startClubCheckout(slug: string, request: Request, shown?: number): Promise<CheckoutResult> {
  const plan = clubPlan(slug);
  if (!plan) return { error: "That membership isn't available.", status: 404 };
  if (!stripe || !clubOpen()) return { error: "The Club isn't open yet. Join the waitlist and I'll email you when it is.", status: 409 };

  const base = process.env.NEXT_PUBLIC_SITE_URL ?? new URL(request.url).origin;
  try {
    const offer = await clubOffer();
    const oneToOne = plan.slug === "18k-club-one-to-one";
    if (oneToOne && !offer.oneToOneOpen) {
      return { error: "The one-to-one places are full right now. You can still join the Club, and I'll tell members first when one opens.", status: 409 };
    }
    const amount = oneToOne ? plan.price : offer.amount;
    if (shown !== undefined && Math.round(shown * 100) !== amount) {
      revalidatePath("/club");
      return { error: `The founding places have just filled up, so the Club is now ${formatMoney(amount, club.currency)} a month. Refresh the page to join at that price.`, status: 409 };
    }
    const terms = `${base}/club/terms`;
    const params: Stripe.Checkout.SessionCreateParams = {
      mode: "subscription",
      line_items: [{ price: await priceId(plan, amount), quantity: 1 }],
      metadata: { slug: plan.slug, ...saleMetadata(request) },
      subscription_data: { metadata: { slug: plan.slug }, ...(plan.freeDays ? { trial_period_days: plan.freeDays } : {}) },
      // Their card is taken now even when the first month is free, so the Club carries on by itself.
      payment_method_collection: "always",
      custom_fields: [
        { key: "telegram", type: "text", label: { type: "custom", custom: "Your name or @username on Telegram" } },
        { key: "goal", type: "text", optional: true, label: { type: "custom", custom: "What do you want to build or learn first?" } },
      ],
      success_url: `${base}/thanks?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${base}/club`,
    };
    const price = formatMoney(amount, club.currency);
    const pay = plan.freeDays
      ? `My first ${plan.freeDays} days are free. Then I'll pay ${price} every month until I cancel. I'll get an email ${club.reminderDays} days before the first payment.`
      : `I'll pay ${price} every month until I cancel.`;
    const agree = `I'm 18 or over and I agree to the [Club terms](${terms}). ${pay} I can cancel online any time, and get a full refund within ${club.refundDays} days of my first payment.`;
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

const idOf = (x: string | { id: string }) => (typeof x === "string" ? x : x.id);
/** A Stripe time as "Friday 22 January 2027", UK time. */
const day = (unix: number) => {
  const p = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", weekday: "long", day: "numeric", month: "long", year: "numeric" }).formatToParts(unix * 1000);
  const get = (type: string) => p.find((x) => x.type === type)?.value ?? "";
  return `${get("weekday")} ${get("day")} ${get("month")} ${get("year")}`;
};
/** The same date a month later, or that month's last day, the way Stripe bills. */
const monthAfter = (unix: number) => {
  const d = new Date(unix * 1000);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 2, 0)).getUTCDate();
  return d.setUTCMonth(d.getUTCMonth() + 1, Math.min(d.getUTCDate(), last)) / 1000;
};
/** What a membership costs each month, as text. */
const monthly = (sub: Stripe.Subscription) => {
  const price = sub.items.data[0]?.price;
  return formatMoney(price?.unit_amount ?? 0, price?.currency ?? club.currency);
};
const sign = "<p>Kwame<br>18K Intelligence</p>";

/** Whether this email address has had a Club membership before this one. Only used to tell Kwame. */
async function joinedBefore(email: string, sub: Stripe.Subscription): Promise<boolean> {
  try {
    for await (const customer of stripe!.customers.list({ email, limit: 100 })) {
      for await (const s of stripe!.subscriptions.list({ customer: customer.id, status: "all", limit: 100 })) {
        if (s.id !== sub.id && clubPlan(s.metadata?.slug ?? "") && !s.status.startsWith("incomplete")) return true;
      }
    }
  } catch (err) {
    console.error("club: couldn't check for an earlier membership", err);
  }
  return false;
}

/**
 * The email before a free month ends, set up with Resend on the day they join (it takes emails up to 30 days ahead).
 * UK rules from 1 January 2027 ask for one, saying what they'll pay, when, and how to stop it (DMCC Act 2024, s.258
 * and Schedule 23). Its id is kept with the membership, so it can be stopped if they leave first. False if it failed.
 */
async function scheduleReminder(m: NonNullable<ReturnType<typeof mailer>>, sub: Stripe.Subscription, email: string, name: string): Promise<boolean> {
  const ends = sub.trial_end;
  if (!ends || sub.metadata?.reminder) return true;
  const at = ends - club.reminderDays * DAY;
  if (at * 1000 <= Date.now()) return true;
  const price = monthly(sub);
  const set = await withRetry(() =>
    m.resend.emails.send(
      {
        from: m.from,
        to: email,
        subject: `Your free month ends on ${day(ends)}, then it's ${price} a month`,
        scheduledAt: new Date(at * 1000).toISOString(),
        html: layout(
          `${hey(name)}<p>Your free month in the 18K Club ends on <b>${day(ends)}</b>. If you want to stay, you don't need to do anything.</p>
<p><b>What you'll pay:</b> ${price} on ${day(ends)}, up from £0 for your free month. Then ${price} every month until you cancel, with the next one on ${day(monthAfter(ends))}. There's no minimum, so ${price} is the least you'd pay if you stay.</p>
<p><b>If you don't want to stay:</b> cancel before ${day(ends)} and you won't pay anything. Press the button, sign in with your email and press cancel. You can also just reply to this email and I'll do it for you.</p>
${button(`${site.url}/club/manage`, "Manage or cancel my membership")}
<p>Already cancelled? Then ignore this. You won't be charged.</p>${sign}`,
        ),
      },
      { idempotencyKey: `club-reminder-${sub.id}` },
    ),
  );
  if (set.error || !set.data) {
    console.error("club: reminder email not scheduled", sub.id, set.error);
    return false;
  }
  try {
    await stripe!.subscriptions.update(sub.id, { metadata: { reminder: set.data.id } });
  } catch (err) {
    console.error("club: reminder scheduled, but its id wasn't saved", sub.id, err);
  }
  return true;
}

/**
 * A new member, from the Stripe webhook: the welcome email with the group link and what they agreed to, the reminder
 * for the end of a free month, and a note to Kwame with the Telegram name to approve. Returns false if the welcome or
 * the reminder couldn't go, so Stripe tries again.
 */
export async function clubJoined(session: Stripe.Checkout.Session): Promise<boolean> {
  const plan = clubPlan(session.metadata?.slug ?? "");
  const email = session.customer_details?.email ?? "";
  if (!plan || !email || !session.subscription) {
    console.error("club: finished session without plan, email or membership", session.id);
    return true;
  }
  const m = mailer();
  if (!m || !stripe) return false;
  const sub = await stripe.subscriptions.retrieve(idOf(session.subscription));
  const free = sub.trial_end;
  const name = session.customer_details?.name ?? "";
  const oneToOne = plan.slug === "18k-club-one-to-one";
  const price = monthly(sub);
  const next = club.sessions.find((s) => Date.parse(s.ends) > Date.now());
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
${oneToOne ? "<p><b>Your one to one:</b> reply to this email with two or three times that suit you for our first call, and what you want to work on.</p>" : ""}
${
  free
    ? `<p><b>Your membership:</b> ${esc(plan.name)}. It's free until ${day(free)}. On that day ${price} comes out of your card, then ${price} every month until you cancel. Your price stays the same for as long as you're a member. I'll email you ${club.reminderDays} days before the first payment.</p>
<p><b>Changed your mind?</b> <a href="${site.url}/club/manage">Cancel online</a> before ${day(free)} and you pay nothing. After that you can still cancel any time, and if you tell me within ${club.refundDays} days of your first payment I'll refund it in full. The <a href="${site.url}/club/terms">Club terms</a> are here.</p>`
    : `<p><b>Your membership:</b> ${esc(plan.name)}, ${price} a month. It renews every month on the date you joined until you cancel, and your price stays the same for as long as you're a member. <a href="${site.url}/club/manage">Cancel or change your card online</a> any time and you keep access until the end of the month you've paid for.</p>
<p>Changed your mind? Reply to this email within ${club.refundDays} days of joining and I'll refund you in full. The <a href="${site.url}/club/terms">Club terms</a> are here.</p>`
}
${sign}`,
        ),
      },
      { idempotencyKey: `club-welcome-${session.id}` },
    ),
  );
  if (sent.error) {
    console.error("club: welcome email failed", session.id, sent.error);
    return false;
  }
  if (!(await scheduleReminder(m, sub, email, name))) return false;

  // Places left may have changed.
  revalidatePath("/club");
  await saveContact(email, `customer: ${plan.slug}`, name);
  const owner = m.ownerTo;
  if (owner) {
    const goal = field(session, "goal");
    const again = free ? await joinedBefore(email, sub) : false;
    await withRetry(() =>
      m.resend.emails.send(
        {
          from: m.from,
          to: owner,
          subject: `💰 New Club member: ${name || email}`,
          html: layout(
            `<p><b>${esc(name || "No name given")}</b> (${esc(email)}) joined <b>${esc(plan.name)}</b> ${free ? `on the free month. Their first ${price} is due on ${day(free)}` : `at ${price} a month`}.</p>
<p>Telegram: <b>${esc(field(session, "telegram") || "not given")}</b>. Approve this name in the group's join requests.</p>
${goal ? `<p>Wants to build or learn first: ${esc(goal)}</p>` : ""}${oneToOne ? "<p>They have a one to one each month. The welcome email asked them to reply with times.</p>" : ""}${again ? "<p><b>They've been a member before,</b> so this is a second free month. The terms allow one each.</p>" : ""}`,
          ),
        },
        { idempotencyKey: `club-owner-${session.id}` },
      ),
    );
  }
  // A free month isn't a sale yet: clubFirstPayment reports it once they pay.
  const sale = free ? null : await purchaseEvent(session, plan, site.url);
  if (sale) await postToMeta([sale]);
  return true;
}

/**
 * The first payment after a free month, from the Stripe webhook. It tells the member they have 14 days to change
 * their mind, in an email of its own on the day, as UK rules ask (DMCC Act 2024, s.266), and tells Kwame. Every other
 * invoice is ignored. Returns false if the member's email couldn't go, so Stripe tries again.
 */
export async function clubFirstPayment(invoice: Stripe.Invoice): Promise<boolean> {
  const subscription = invoice.parent?.subscription_details?.subscription;
  if (!stripe || !subscription || invoice.amount_paid <= 0) return true;
  if (!clubPlan(invoice.parent?.subscription_details?.metadata?.slug ?? "")) return true;
  const sub = await stripe.subscriptions.retrieve(idOf(subscription));
  const plan = clubPlan(sub.metadata?.slug ?? "");
  const from = sub.trial_end;
  // The first paid month starts when the free one ends. Later invoices start a month or more after that.
  if (!plan || !from || !invoice.lines.data.some((l) => Math.abs(l.period.start - from) < DAY)) return true;
  const email = invoice.customer_email ?? "";
  const m = mailer();
  if (!m) return false;
  if (!email) {
    console.error("club: first payment without an email", invoice.id);
    return true;
  }
  const name = invoice.customer_name ?? "";
  const price = formatMoney(invoice.amount_paid, invoice.currency);
  const until = day(from + club.refundDays * DAY);
  const sent = await withRetry(() =>
    m.resend.emails.send(
      {
        from: m.from,
        to: email,
        subject: `You have until ${until} to change your mind about the 18K Club`,
        html: layout(
          `${hey(name)}<p>Your free month has ended and your membership is carrying on. Your first ${price} has been paid.</p>
<p>You can still change your mind. From ${day(from)} until the end of <b>${until}</b> you can cancel and get the full ${price} back, even if you've been to a session. Reply to this email${site.email ? ` or write to ${esc(site.email)}` : ""} and tell me you want to cancel. I'll refund the card you paid with within 14 days, and your membership ends.</p>
<p>After ${until} you can still <a href="${site.url}/club/manage">cancel online</a> any time. You'd keep access until the end of the month you've paid for, but that month isn't refunded.</p>${sign}`,
        ),
      },
      { idempotencyKey: `club-first-payment-${sub.id}` },
    ),
  );
  if (sent.error) {
    console.error("club: first payment email failed", invoice.id, sent.error);
    return false;
  }
  const owner = m.ownerTo;
  if (owner) {
    await withRetry(() =>
      m.resend.emails.send(
        {
          from: m.from,
          to: owner,
          subject: `💰 First Club payment: ${name || email}`,
          html: layout(`<p><b>${esc(name || email)}</b> (${esc(email)}) stayed after the free month and paid ${price} for <b>${esc(plan.name)}</b>. They can ask for it back until ${until}.</p>`),
        },
        { idempotencyKey: `club-first-payment-owner-${sub.id}` },
      ),
    );
  }
  const session = (await stripe.checkout.sessions.list({ subscription: sub.id, limit: 1 })).data[0];
  const sale = session ? await purchaseEvent({ ...session, amount_total: invoice.amount_paid }, plan, site.url) : null;
  if (sale) await postToMeta([sale]);
  return true;
}

/** A membership that has ended, from the Stripe webhook: tells the member, and tells Kwame who to take out of the group. */
export async function clubLeft(sub: Stripe.Subscription): Promise<void> {
  const plan = clubPlan(sub.metadata?.slug ?? "");
  const m = mailer();
  if (!plan || !m || !stripe) return;
  revalidatePath("/club");
  const ended = sub.ended_at ?? Math.floor(Date.now() / 1000);
  const inFreeMonth = Boolean(sub.trial_end && ended <= sub.trial_end + 3600);
  const reminder = sub.metadata?.reminder;
  if (reminder && sub.trial_end && ended < sub.trial_end - club.reminderDays * DAY) {
    const stopped = await m.resend.emails.cancel(reminder);
    if (stopped.error) console.error("club: reminder not stopped", sub.id, stopped.error);
  }
  const customer = await stripe.customers.retrieve(idOf(sub.customer));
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
          `${hey(name)}<p>${inFreeMonth ? "Your free month has ended and you haven't been charged anything." : "Your membership has ended and you won't be charged again."} I'll take you out of the group today.</p><p>If there's something I could have done better, reply and tell me. You can <a href="${site.url}/club">join again</a> any time at the price on the page that day.</p><p>Kwame<br>18K Intelligence</p>`,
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
        html: layout(`<p><b>${esc(name || email)}</b> (${esc(email)}) has left <b>${esc(plan.name)}</b>${inFreeMonth ? " in the free month, without paying" : ""}. Take them out of the Telegram group today.</p>`),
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
  if (!stripe) return null;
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
