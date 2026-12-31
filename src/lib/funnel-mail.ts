import "server-only";
import { site } from "@/content";
import { WIN_NEEDS, isTodo, winRules, type Funnel, type Pack, type WinNeed } from "@/funnels";
import { bookingSrc } from "@/lib/booking";
import { button, esc } from "@/lib/server";

/** What a visitor sent from a funnel page, already checked. */
export type Entry = {
  name: string;
  email: string;
  business: string;
  instagram: string;
  website: string;
  need: WinNeed | "";
  why: string;
  marketing: boolean;
  utm: Record<string, string>;
};

/** Where the pack is: a full link, or a file in /public made absolute for email. Empty while it doesn't exist. */
export function packLink(pack: Pack | undefined): string {
  if (!pack) return "";
  const url = pack.url || (pack.video ? `https://youtu.be/${pack.video}` : "");
  return url.startsWith("/") ? `${site.url}${url}` : url;
}

const SIGN_OFF = "<p>Kwame<br>18K Intelligence</p>";

/**
 * The first word of the name they gave, for "Hi …". Anything that doesn't look like a name (a link, say) becomes
 * "there": the address isn't checked, so a stranger could otherwise put their words in an email from this site.
 */
function first(name: string): string {
  const word = name.split(/\s+/)[0] ?? "";
  return /^[\p{L}\p{M}'’-]{1,30}$/u.test(word) ? esc(word) : "there";
}

/** A label and value table, for the owner's copy and the applicant's answers. Empty values are left out. */
function table(rows: [string, string][]): string {
  const cells = rows
    .filter(([, v]) => v)
    .map(
      ([k, v]) =>
        `<tr><td style="padding:6px 16px 6px 0;color:#a39e95;vertical-align:top;white-space:nowrap">${esc(k)}</td><td style="padding:6px 0;color:#eeeae3;white-space:pre-wrap">${esc(v)}</td></tr>`,
    )
    .join("");
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;margin:8px 0 20px">${cells}</table>`;
}

/** The opening line of each pack's email, in the words of its DM. */
const INTRO: Partial<Record<Funnel["slug"], string>> = {
  growth: "Here's the growth playbook I use with brands.",
  system: "Here's the system I run my content and business on.",
  edit: "Here's my editing style, broken down step by step.",
  prompt: "Here's my free prompt pack.",
  learn: "Here's the free lesson from my course.",
};

/**
 * The email a visitor gets from a pack page: the pack, then the page's next step. A pack without a link yet gets a
 * promise instead, and Kwame a note to send it by hand.
 */
export function packEmail(f: Funnel, e: Entry): { subject: string; html: string } {
  const pack = f.pack!;
  const link = packLink(pack);
  const parts = [`<p>Hi ${first(e.name)},</p>`];
  if (link) {
    parts.push(`<p>${esc(INTRO[f.slug] ?? `Here's ${pack.name}.`)}</p>`, button(link, pack.open));
    if (pack.after) parts.push(`<p>${esc(pack.after)}</p>`);
  } else {
    parts.push(`<p>Thanks for asking for ${esc(pack.name)}. I'll email it to you as soon as it's ready.</p>`);
  }
  if (f.next.kind === "call") {
    parts.push(
      `<p>What does your business do? Reply and tell me, and I'll tell you where I'd start. If you'd like help putting it to work, <a href="${esc(bookingSrc("", `/${f.slug}`))}" style="color:#d4af5a">book a free 30-minute call</a>.</p>`,
    );
  } else {
    // Learners joined the list with this sign-up, and the list hears first.
    parts.push(
      `<p>The 18K Club is open, and it's free for now. It's a community of like-minded people where I teach everything I know, with a webinar every week and in-person meetups. <a href="${esc(`${site.url}/club`)}" style="color:#d4af5a">See what you get</a>.</p><p>My courses open soon. You're on my list, so you'll hear first. Reply any time and tell me what you're working on.</p>`,
    );
  }
  parts.push(SIGN_OFF);
  return { subject: link ? pack.subject : `About ${pack.name}`, html: parts.join("\n") };
}

/**
 * The applicant's confirmation from /win. It doesn't repeat what they wrote: the address isn't checked, so that
 * would let a stranger send their own words from this site to anyone.
 */
export function winEmail(e: Entry): { subject: string; html: string } {
  const told = isTodo(winRules.told) ? "I'll be in touch by email." : winRules.told;
  return {
    subject: "Your application is in",
    html: [
      `<p>Hi ${first(e.name)},</p>`,
      "<p>Thanks for applying to win a free video campaign or software build. Your application is in, and I've got your answers.</p>",
      `<p>${esc(told)} The rules are at <a href="${esc(`${site.url}/win/rules`)}" style="color:#d4af5a">18kintelligence.com/win/rules</a>.</p>`,
      SIGN_OFF,
    ].join("\n"),
  };
}

const utmRows = (utm: Record<string, string>): [string, string][] => Object.entries(utm).map(([k, v]) => [k, v]);

/**
 * Kwame's copy of a business sign-up (growth) or an application (win), with everything they gave. Reply goes
 * straight to them. It says when they haven't got their email: the pack isn't linked yet, or the send failed.
 */
export function ownerEmail(f: Funnel, e: Entry, emailed: boolean): { subject: string; html: string } {
  const who = e.business || e.name;
  const missing = !emailed
    ? `<p><b>Their email didn't go out</b>, so they haven't got ${f.pack ? esc(f.pack.name) : "a confirmation"} by email. Reply to them by hand.</p>`
    : f.pack && !packLink(f.pack)
      ? `<p><b>They haven't got ${esc(f.pack.name)}:</b> its link isn't set yet, so send it by hand.</p>`
      : "";
  const rows: [string, string][] = [
    ["Name", e.name],
    ["Email", e.email],
    ["Business", e.business],
    [f.fields === "application" ? "Website or Instagram" : "Instagram", f.fields === "application" ? e.website : e.instagram],
    ["What they need", e.need ? WIN_NEEDS[e.need] : ""],
    ["Why they should win", e.why],
    ["Emails about growing a business", f.fields === "application" ? (e.marketing ? "Yes" : "No") : ""],
    ["Page", `${site.url}/${f.slug}`],
    ...utmRows(e.utm),
  ];
  const subject = f.fields === "application" ? `New application to win: ${who}` : `New ${f.slug} lead: ${who}`;
  return { subject, html: `${missing}${table(rows)}<p style="color:#a39e95">Reply to this email to write to them.</p>` };
}

/** Kwame's note when a learner hasn't got their pack by email: its link isn't set yet, or the send failed. */
export function sendByHandEmail(f: Funnel, e: Entry, emailed: boolean): { subject: string; html: string } {
  const why = emailed ? "Its link isn't set yet" : "The email to them didn't go out";
  return {
    subject: `Send ${f.pack?.name ?? "the pack"} by hand`,
    html: `<p>${esc(e.name)} (${esc(e.email)}) asked for ${esc(f.pack?.name ?? "the pack")} on ${esc(`${site.url}/${f.slug}`)}. ${why}, so they haven't got it by email.</p>`,
  };
}

export function waitlistOwnerEmail(f: Funnel, email: string): { subject: string; html: string } {
  return { subject: "New 18K early-access signup", html: `<p>${esc(email)} joined the waitlist for courses and the Club from ${esc(`${site.url}/${f.slug}`)}.</p>` };
}
