import { after } from "next/server";
import { CONTACT_FIELDS, SEGMENTS, WIN_NEEDS, funnels, isFunnelSlug, type Funnel, type WinNeed } from "@/funnels";
import { ownerEmail, packEmail, packLink, sendByHandEmail, waitlistOwnerEmail, winEmail, type Entry } from "@/lib/funnel-mail";
import { layout, mailer, upsertContact, withRetry } from "@/lib/server";

/**
 * Sign-ups from the Instagram DM pages (/growth, /system, /edit, /prompt, /learn) and applications from /win.
 * The visitor's email goes out before the answer, so a bad address can be shown. If the send fails for any other
 * reason, the sign-up still counts: the pack shows on the page and Kwame is told. Saving the contact, and Kwame's
 * copy, happen after the answer has gone, so a slow or busy Resend never holds up the page.
 *
 * Without RESEND_API_KEY, `next dev` pretends it all worked and logs what it would have saved, so the pages can
 * be tried locally without sending anything. A live site says sign-ups are paused.
 */

/** An address Resend can send to and the contact lookup can take: no #, %, / or ?, and a domain with a dot. */
const EMAIL = /^[A-Za-z0-9.!$&'*+=^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/;
const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"] as const;

/** One line of visitor text: control characters out, trimmed, capped. */
const line = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]+/g, " ").trim().slice(0, max) : "");
/** A paragraph: like `line`, but keeps line breaks. */
const para = (v: unknown, max: number) =>
  typeof v === "string" ? v.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0009\u000b-\u001f\u007f]+/g, " ").trim().slice(0, max) : "";

/** "@name" from "@name", "name" or an instagram.com link. Anything else is kept as typed. */
function handle(raw: string): string {
  const m = raw.match(/^(?:https?:\/\/)?(?:www\.)?(?:instagram\.com\/)?@?([a-z0-9._]{1,30})\/?$/i);
  return m ? `@${m[1]}` : raw;
}

/** An error for the page to show. `field` names the field it's about, so the page can mark that one. */
const fail = (error: string, status: number, field?: string) => Response.json(field ? { error, field } : { error }, { status });

/**
 * A few tries per visitor and per inbox, so nobody can use the forms to flood someone's inbox. Kept in this server
 * process's memory, which is enough to slow a script down. A refused try isn't counted, so waiting works.
 */
const hits = new Map<string, number[]>();
let sweepAfter = 0;
function tooMany(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  const over = recent.length >= max;
  if (!over) recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000 && now > sweepAfter) {
    sweepAfter = now + 60_000;
    for (const [k, v] of hits) if (!v.length || now - v[v.length - 1] > 60 * 60_000) hits.delete(k);
  }
  return over;
}

/** One key per inbox: "+anything" and Gmail's dots reach the same one. */
function inboxKey(email: string): string {
  const at = email.lastIndexOf("@");
  let local = email.slice(0, at).split("+")[0];
  let domain = email.slice(at + 1);
  if (domain === "googlemail.com") domain = "gmail.com";
  if (domain === "gmail.com") local = local.replace(/\./g, "");
  return `${local}@${domain}`;
}

/**
 * The visitor as the host's proxy saw them: the last X-Forwarded-For entry is the one the proxy adds, and anything
 * before it could be whatever the visitor sent. Behind a shared proxy or CDN address many visitors can share one
 * key, which is why the limit per visitor is generous.
 */
function visitorKey(h: Headers): string {
  const hops = (h.get("x-forwarded-for") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  return hops.at(-1) ?? "unknown";
}

const dev = process.env.NODE_ENV === "development";

export async function POST(request: Request) {
  // A browser says where a request came from: another site's page posting here is turned away.
  const from = request.headers.get("sec-fetch-site");
  if (from && from !== "same-origin") return fail("Sign up on 18kintelligence.com.", 403);

  const raw: unknown = await request.json().catch(() => null);
  const body = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const f = isFunnelSlug(body.page) ? funnels[body.page] : null;
  if (!f) return fail("Something went wrong. Refresh the page and try again.", 400);
  // The hidden field only a bot fills in. It gets the same answer as a person, and nothing is sent or saved.
  if (line(body.botcheck, 50)) return Response.json({ ok: true, pack: null, emailed: true });

  const email = line(body.email, 200).toLowerCase();
  if (!EMAIL.test(email)) return fail("Enter a valid email address, like you@example.com.", 422, "email");
  if (tooMany(`ip:${visitorKey(request.headers)}`, 60, 10 * 60_000) || tooMany(`inbox:${inboxKey(email)}`, 6, 60 * 60_000)) {
    return fail("That's a lot of tries in a short time. Wait a few minutes, then try again.", 429);
  }

  if (body.action === "waitlist") return joinWaitlist(f, email);

  const name = line(body.name, 80);
  if (!name) return fail("Enter your name.", 422, "name");
  const app = f.fields === "application";
  const business = f.fields === "basic" ? "" : line(body.business, 120);
  if (f.fields !== "basic" && !business) return fail("Enter your business name.", 422, "business");
  const website = app ? line(body.website, 200) : "";
  if (app && !website) return fail("Add your website or Instagram, so I can see your business.", 422, "website");
  const need = app && typeof body.need === "string" && Object.hasOwn(WIN_NEEDS, body.need) ? (body.need as WinNeed) : "";
  if (app && !need) return fail("Pick what you need: video marketing, a software build, or not sure yet.", 422, "need");
  const why = app ? para(body.why, 2000) : "";
  if (app && !why) return fail("Tell me why your business should win.", 422, "why");
  const utmIn = body.utm && typeof body.utm === "object" ? (body.utm as Record<string, unknown>) : {};
  const utm = Object.fromEntries(UTM_KEYS.map((k) => [k, line(utmIn[k], 100)] as const).filter(([, v]) => v));

  const entry: Entry = {
    name,
    email,
    business,
    instagram: f.fields === "business" ? handle(line(body.instagram, 100)) : "",
    website,
    need,
    why,
    // Packs are given in exchange for the emails the form's note describes. Entering the competition never
    // signs anyone up: that's the separate, unticked box on /win.
    marketing: app ? body.marketing === true : true,
    utm,
  };
  const pack = f.pack ? { url: packLink(f.pack), video: f.pack.video ?? "" } : null;
  const shown = pack && (pack.url || pack.video) ? pack : null;

  const m = mailer();
  if (!m) {
    if (dev) {
      console.info("[funnel dry run] would send and save", entry, "for", f.slug);
      return Response.json({ ok: true, pack: shown, emailed: true });
    }
    console.error("funnel: RESEND_API_KEY is not set");
    return fail("Sign-ups are paused for a moment. Please try again shortly.", 503);
  }

  // One key per sign-up, so a retry after a send that did go through isn't a second email.
  const key = crypto.randomUUID();
  const mail = app ? winEmail(entry) : packEmail(f, entry);
  const sent = await withRetry(() =>
    m.resend.emails.send({ from: m.from, to: email, subject: mail.subject, html: layout(mail.html) }, { idempotencyKey: `${key}:visitor` }),
  );
  if (sent.error) {
    console.error("funnel: email failed", f.slug, sent.error);
    // Resend refusing the address is the one thing the visitor can fix. Anything else (the day's sending limit, an
    // outage) is on this end, so the sign-up still counts and Kwame is told.
    if (sent.error.name === "validation_error" && /\bto\b/i.test(sent.error.message)) {
      return fail("That email address didn't work. Check it and try again.", 422, "email");
    }
  }
  const emailed = !sent.error;

  after(async () => {
    // Everyone on a pack page joins, and /win applicants who ticked the box. One who didn't isn't put on any
    // list: their application reaches Kwame by email.
    if (entry.marketing) {
      const properties: Record<string, string> = { source: f.slug };
      const extra: Record<string, string> = { business_name: entry.business, instagram: entry.instagram, website: entry.website, ...entry.utm };
      for (const [k, v] of Object.entries(extra)) if (v && CONTACT_FIELDS.includes(k)) properties[k] = v;
      await upsertContact({
        email,
        name,
        properties,
        // Learners also join the weekly-email list. Business owners hear about working together instead, so
        // they stay off it.
        segments: [f.audience === "learner" ? m.segmentId : "", SEGMENTS.page[f.slug], SEGMENTS.audience[f.audience]],
        optIn: true,
      });
    }

    const note = f.audience === "business" ? ownerEmail(f, entry, emailed) : !shown || !emailed ? sendByHandEmail(f, entry, emailed) : null;
    if (!note) return;
    // If Kwame's copy can't go either, the server log keeps what they sent, so nothing is lost.
    const keep = () => console.error(`funnel: kept here because "${note.subject}" didn't reach Kwame:`, JSON.stringify({ page: f.slug, ...entry }));
    if (!m.ownerTo) {
      console.error("funnel: OWNER_EMAIL is not set");
      keep();
      return;
    }
    const told = await withRetry(() =>
      m.resend.emails.send(
        { from: m.from, to: m.ownerTo, replyTo: email, subject: note.subject, html: layout(note.html) },
        { idempotencyKey: `${key}:owner` },
      ),
    );
    if (told.error) {
      console.error("funnel: owner email failed", f.slug, told.error);
      keep();
    }
  });

  return Response.json({ ok: true, pack: shown, emailed });
}

/**
 * The one-tap waitlist after a learner's sign-up, with the address they just gave. The page confirms it, so no
 * email goes to them: the current Resend plan allows 100 a day across bybhub, 4angles and 18K. Kwame's note is the
 * record until there's a waitlist segment.
 */
async function joinWaitlist(f: Funnel, email: string) {
  if (f.next.kind !== "waitlist") return fail("Something went wrong. Refresh the page and try again.", 400);
  const m = mailer();
  if (!m) {
    if (dev) {
      console.info("[funnel dry run] would add to the waitlist", email, "from", f.slug);
      return Response.json({ ok: true });
    }
    return fail("The waitlist is paused for a moment. Please try again shortly.", 503);
  }
  after(async () => {
    if (SEGMENTS.waitlist) await upsertContact({ email, properties: { source: f.slug }, segments: [SEGMENTS.waitlist], optIn: true });
    const keep = () => console.error("funnel: waitlist join kept here because Kwame's note didn't go:", JSON.stringify({ page: f.slug, email }));
    if (!m.ownerTo) {
      console.error("funnel: OWNER_EMAIL is not set");
      keep();
      return;
    }
    const note = waitlistOwnerEmail(f, email);
    const told = await withRetry(() =>
      m.resend.emails.send(
        { from: m.from, to: m.ownerTo, replyTo: email, subject: note.subject, html: layout(note.html) },
        { idempotencyKey: `${crypto.randomUUID()}:waitlist` },
      ),
    );
    if (told.error) {
      console.error("funnel: waitlist owner email failed", f.slug, told.error);
      keep();
    }
  });
  return Response.json({ ok: true });
}
