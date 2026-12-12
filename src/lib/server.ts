import "server-only";
import { Resend } from "resend";
import Stripe from "stripe";

/**
 * Server-side clients, built from the environment. Each is `null` when its
 * key is missing, so a route can refuse clearly instead of failing halfway.
 * Secret keys are never NEXT_PUBLIC_: anything with that prefix ships to
 * the browser.
 */

export const stripe = process.env.STRIPE_SECRET_KEY
  ? new Stripe(process.env.STRIPE_SECRET_KEY, {
      // Pinned: Stripe ships breaking changes behind version dates.
      apiVersion: "2026-08-26.dahlia",
      appInfo: { name: "18kintelligence-site" },
    })
  : null;

export function mailer() {
  const key = process.env.RESEND_API_KEY;
  if (!key) return null;
  return {
    resend: new Resend(key),
    from: senderAddress(process.env.RESEND_FROM, "18K Intelligence", "hello@18kintelligence.com"),
    ownerTo: settingEmail(process.env.OWNER_EMAIL),
    segmentId: process.env.RESEND_SEGMENT_ID ?? "",
  };
}

/** The link a buyer gets after paying, from ACCESS_URL_<SLUG> (dashes become underscores). */
export function accessUrl(slug: string): string {
  return process.env[`ACCESS_URL_${slug.toUpperCase().replace(/-/g, "_")}`] ?? "";
}

/**
 * Hosting panels mangle values with spaces or angle brackets: Hostinger
 * stores `Brand <hello@x.com>` as `<hello@x.com>`. Accept a bare address,
 * a bracketed one or the full form, and always send with the brand name.
 */
export function senderAddress(raw: string | undefined, name: string, fallback: string): string {
  const v = (raw ?? "").trim().replace(/^["']|["']$/g, "");
  const email = v.match(/[^\s<>"']+@[^\s<>"']+\.[^\s<>"']+/)?.[0] ?? fallback;
  return `${name} <${email}>`;
}

/** A real address from a setting, or "" if it's empty or still placeholder text. */
export function settingEmail(raw: string | undefined): string {
  const v = (raw ?? "").trim();
  return /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(v) ? v : "";
}

const ENTITIES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

/** Escapes visitor-supplied text before it goes into an email's HTML. */
export function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ENTITIES[c]);
}

/** A gold button for emails. */
export function button(href: string, label: string): string {
  return `<p style="margin:24px 0"><a href="${esc(href)}" style="background:#d4af5a;color:#17130a;padding:14px 22px;border-radius:999px;text-decoration:none;font-weight:600">${esc(label)}</a></p>`;
}

/** A plain, readable email body in the 18K Intelligence look. */
export function layout(inner: string): string {
  return `<!doctype html><html><body style="margin:0;background:#0e0d0f;font-family:Helvetica,Arial,sans-serif;color:#f3eee6">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#17151a;border:1px solid #2d2931;border-radius:12px">
<tr><td style="padding:24px 32px;border-bottom:1px solid #2d2931;font-weight:800;font-size:22px;letter-spacing:-1px"><span style="color:#d4af5a">18k</span>intelligence</td></tr>
<tr><td style="padding:28px 32px;font-size:15px;line-height:1.65;color:#d9d3c9">${inner}</td></tr>
</table></td></tr></table></body></html>`;
}

/** Resend's answers worth another go: too many requests a second, or a request that failed on the way. */
const AGAIN = new Set(["rate_limit_exceeded", "application_error", "internal_server_error", "concurrent_idempotent_requests"]);

/**
 * Calls Resend, and tries twice more when the answer is worth another go. It allows 10 requests a second across
 * bybhub, 4angles and 18K, and a request can fail on the way. Give an email an idempotency key, so a retry after
 * a send that did go through isn't a second email.
 */
export async function withRetry<T extends { error: { name: string } | null }>(call: () => Promise<T>): Promise<T> {
  let res = await call();
  for (let wait = 700; res.error && AGAIN.has(res.error.name) && wait <= 1400; wait *= 2) {
    await new Promise((r) => setTimeout(r, wait + Math.random() * 300));
    res = await call();
  }
  return res;
}

/**
 * Saves a contact, or adds to the one already there. Best effort: a failure is logged, never shown to the visitor,
 * whose email has already gone.
 *
 * This Resend account is shared with bybhub and 4angles, and a contact's unsubscribe covers all of them. So a
 * contact that already exists keeps its unsubscribe whatever this form says, and keeps its `source`, the place it
 * first came from. It gains the segments, a name it didn't have, and the other fields.
 * - `properties`: only keys that exist in Resend, or it refuses the whole save (see CONTACT_FIELDS in funnels.ts).
 * - `segments`: ids to join. Empty ones are skipped.
 * - `optIn`: whether a new contact gets broadcasts. False makes it unsubscribed.
 */
export async function upsertContact(c: {
  email: string;
  name?: string;
  properties: Record<string, string>;
  segments: string[];
  optIn: boolean;
}) {
  const m = mailer();
  if (!m) return;
  const [firstName, ...rest] = (c.name ?? "").trim().split(/\s+/);
  const names = { firstName: firstName || undefined, lastName: rest.join(" ") || undefined };
  const segments = [...new Set(c.segments.filter(Boolean))];

  const found = await withRetry(() => m.resend.contacts.get({ email: c.email }));
  if (found.error && found.error.name !== "not_found" && found.error.statusCode !== 404) {
    console.error("contact not saved: lookup failed", c.properties.source, found.error);
    return;
  }

  if (!found.data) {
    const created = await withRetry(() =>
      m.resend.contacts.create({
        email: c.email,
        ...names,
        unsubscribed: !c.optIn,
        properties: c.properties,
        segments: segments.map((id) => ({ id })),
      }),
    );
    if (!created.error) return;
    // Two sign-ups at once can both find nothing, and then the second can't create it. It joins the segments below.
    console.error("contact not created", c.properties.source, created.error);
  } else {
    const fields = Object.fromEntries(Object.entries(c.properties).filter(([k]) => k !== "source"));
    const patch = {
      ...(!found.data.first_name && names.firstName ? { firstName: names.firstName } : {}),
      ...(!found.data.last_name && names.lastName ? { lastName: names.lastName } : {}),
      ...(Object.keys(fields).length ? { properties: fields } : {}),
    };
    if (Object.keys(patch).length) {
      const updated = await withRetry(() => m.resend.contacts.update({ email: c.email, ...patch }));
      if (updated.error) console.error("contact not updated", c.properties.source, updated.error);
    }
  }

  for (const segmentId of segments) {
    const added = await withRetry(() => m.resend.contacts.segments.add({ email: c.email, segmentId }));
    if (added.error) console.error("contact not added to segment", segmentId, added.error);
  }
}

/**
 * A sign-up from the home page's forms, or a buyer: into the "18K Intelligence list" segment. Best effort, like
 * upsertContact: someone already there (from a DM page, say) joins the list and keeps their unsubscribe.
 */
export async function saveContact(email: string, source: string, name?: string) {
  const m = mailer();
  if (!m?.segmentId) return;
  await upsertContact({ email, name, properties: { source }, segments: [m.segmentId], optIn: true });
}
