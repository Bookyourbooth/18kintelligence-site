import { dropBySlug, dropPrice, formatMoney, kitItems, site } from "@/content";
import { clubEmail, clubOwnerEmail, groupUrl } from "@/lib/club";
import { accessUrl, button, esc, layout, mailer, saveContact } from "@/lib/server";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** A short line of text someone typed, on one line. */
const line = (v: unknown) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, 80) : "");

/** "a, b and c" */
const listOf = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);

/** ", on 10 January" before the shot list guide's release day, ", and it's out now" from then on. */
function guideWhen(): string {
  const d = dropBySlug("shot-list-video-guide");
  if (!d) return "";
  return dropPrice(d).preorder ? `, on ${d.day}` : ", and it's out now";
}

/** The free shot list pack's email: the pack, a print copy, then the video guide while it's on pre-order or out. */
function shotListPack(): string {
  const pdf = `${site.url}/packs/shot-list-pack.pdf`;
  const print = `${site.url}/packs/shot-list-pack-print.pdf`;
  const d = dropBySlug("shot-list-video-guide");
  let guide = "";
  if (d) {
    const { amount, preorder } = dropPrice(d);
    const buy = `<a href="${site.url}/buy/${d.slug}" style="color:#d4af5a">`;
    if (preorder) {
      guide = `<p>Want to see the shots in a video? My shot list video guide drops on ${d.day}. It's ${formatMoney(d.preorderPrice, d.currency)} to pre-order now, and ${formatMoney(d.fullPrice, d.currency)} from that day. ${buy}Pre-order it here</a>.</p>`;
    } else if (accessUrl(d.slug)) {
      guide = `<p>Want to see the shots in a video? My shot list video guide is out now for ${formatMoney(amount, d.currency)}. ${buy}Get it here</a>.</p>`;
    }
  }
  return `<p>Hey,</p><p>Here's my shot list pack: the 50 shots I use on client jobs, each with a picture, plus a real chauffeur job shot by shot.</p>
${button(pdf, "Open the pack")}
<p>Want it on paper? <a href="${print}" style="color:#d4af5a">Here's a copy with white pages</a> for printing.</p>
${guide}
<p>Every week I'll send you my free newsletter on building, filming, editing and marketing, and you'll hear first when each pack and video drops. Try a shot on your next video and tag me @18kscales. I want to see it.</p><p>Kwame<br>18K Intelligence</p>`;
}

const SOURCES = {
  kit: {
    subject: "Your Creator-Builder Starter Kit",
    body: (kitUrl: string) =>
      `<p>Hey,</p><p>Thanks for joining. Here's your Creator-Builder Starter Kit: ${listOf(kitItems().map((k) => k.phrase))}.</p>
${kitUrl ? button(kitUrl, "Get the kit") : "<p>I'll send your download link in a separate email shortly.</p>"}
<p>Every week I'll send you one email on building, filming, editing and marketing. Reply any time and tell me what you're working on.</p><p>Kwame<br>18K Intelligence</p>`,
  },
  courses: {
    subject: "You're on the list for the 18K courses",
    body: () =>
      `<p>Hey,</p><p>You're on the list. I'll email you as soon as a course opens, before anyone else hears about it.</p><p>Reply any time and tell me what you most want to learn.</p><p>Kwame<br>18K Intelligence</p>`,
  },
  newsletter: {
    subject: "You're on the 18K Intelligence list",
    body: () =>
      `<p>Hey,</p><p>You're in. Once a week I'll send you what I'm building, filming and learning, with the tools and workflows behind it.</p><p>Reply any time and tell me what you're working on.</p><p>Kwame<br>18K Intelligence</p>`,
  },
  waitlist: {
    subject: "You're on the 18K waitlist",
    body: (kitUrl: string) =>
      `<p>Hey,</p><p>You're on the waitlist. You'll hear first when each pack and video drops. The first one is my shot list video guide${guideWhen()}.</p>
<p>Here's your free Starter Kit: ${listOf(kitItems().map((k) => k.phrase))}.</p>
${kitUrl ? button(kitUrl, "Get the kit") : "<p>I'll send your download link in a separate email shortly.</p>"}
<p>Every week I'll also send you my free newsletter on building, filming, editing and marketing. Reply any time and tell me what you want to learn first.</p><p>Kwame<br>18K Intelligence</p>`,
  },
  club: {
    subject: "Your link to join the 18K Club on Telegram",
    body: () => clubEmail(),
  },
  shotlist: {
    subject: "Your free shot list pack",
    body: () => shotListPack(),
  },
  early: {
    subject: "You're on the list for 18K courses and the Club",
    body: () =>
      `<p>Hey,</p><p>You're on the list. You'll hear first when a course or the 18K Club opens, before anyone else, and founding members keep their price for life.</p><p>Reply any time and tell me what you most want to learn.</p><p>Kwame<br>18K Intelligence</p>`,
  },
} as const;

/**
 * Email-list signups. "shotlist" was the home page's free pack form, taken off in December 2026 and kept so a cached page still works. "club" is the Club page's join form. The "On the way" form is the waitlist (the same, with the Starter Kit); the kit form is the kit. "courses", "newsletter" and "early" are older forms, kept so a cached page still works.
 */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  if (body.website) return Response.json({ ok: true }); // honeypot

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase().slice(0, 200) : "";
  const source = typeof body.source === "string" && body.source in SOURCES ? (body.source as keyof typeof SOURCES) : null;
  if (!EMAIL.test(email)) return Response.json({ error: "Enter a valid email address, like you@example.com." }, { status: 422 });
  if (!source) return Response.json({ error: "Something went wrong. Refresh the page and try again." }, { status: 400 });

  const m = mailer();
  if (!m) {
    console.error("subscribe: RESEND_API_KEY is not set");
    return Response.json({ error: "Sign-ups are paused for a moment. Please try again shortly." }, { status: 503 });
  }

  // A club sign-up gets the group link on the page as well as by email, because emails end up in junk. It's safe to show:
  // Kwame approves each request to join.
  const link = source === "club" ? groupUrl() : "";

  const s = SOURCES[source];
  const sent = await m.resend.emails.send({
    from: m.from,
    to: email,
    subject: s.subject,
    html: layout(s.body(process.env.KIT_URL ?? "")),
  });
  if (sent.error) {
    console.error("subscribe: email failed", sent.error);
    // The free pack and the Club's link also show on the page, so a send that fails on this end (the day's limit, an outage) still counts.
    // A bad address is the one thing the visitor can fix.
    const badAddress = sent.error.name === "validation_error" && /\bto\b/i.test(sent.error.message);
    if ((source !== "shotlist" && !link) || badAddress) {
      return Response.json({ error: "We couldn't send your email. Check the address and try again." }, { status: badAddress ? 422 : 502 });
    }
  }

  await saveContact(email, source);
  // With no KIT_URL the kit can't go out automatically, so tell the owner rather than leave the promise hanging.
  if ((source === "kit" || source === "waitlist") && !process.env.KIT_URL && m.ownerTo) {
    await m.resend.emails.send({ from: m.from, to: m.ownerTo, subject: "Send the Starter Kit by hand", html: layout(`<p>${esc(email)} asked for the kit. KIT_URL isn't set, so they haven't got a download link yet.</p>`) });
  }
  if (source === "waitlist" && m.ownerTo) {
    await m.resend.emails.send({ from: m.from, to: m.ownerTo, subject: "New 18K waitlist signup", html: layout(`<p>${esc(email)} joined the waitlist for the packs and videos.</p>`) });
  }
  if (source === "club" && m.ownerTo) {
    // A page left open from before the form asked for a Telegram name sends none, so the note says when it's missing.
    const telegram = line(body.telegram);
    const note = clubOwnerEmail({ email, telegram, invitedBy: line(body.invitedBy) });
    await m.resend.emails.send({ from: m.from, to: m.ownerTo, replyTo: email, subject: `Wants to join the Club: ${telegram || email}`, html: layout(note) });
  }
  if (source === "early" && m.ownerTo) {
    await m.resend.emails.send({ from: m.from, to: m.ownerTo, subject: "New 18K early-access signup", html: layout(`<p>${esc(email)} joined the list for courses and the Club.</p>`) });
  }
  return Response.json({ ok: true, emailed: !sent.error, ...(link ? { link } : {}) });
}
