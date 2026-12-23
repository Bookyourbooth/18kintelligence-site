/**
 * The 18K Club: its prices, places and what members get. Facts only, safe for the browser.
 * The payment side (Stripe prices, places left, welcome emails) is in lib/club.ts.
 *
 * It opens once ACCESS_URL_18K_CLUB holds the Telegram invite link. Until then /club shows the waitlist,
 * so nobody can pay before there's a group to join.
 */

export type ClubSlug = "18k-club" | "18k-club-one-to-one";

export type ClubPlan = {
  slug: ClubSlug;
  name: string;
  /** Pence a month. */
  price: number;
  /** Days free before the first payment. 0 means they pay when they join. */
  freeDays: number;
  summary: string;
};

export const club = {
  currency: "gbp",
  /** The first members pay the founding price for as long as they stay. After that, new members pay `standardPrice`. */
  foundingPlaces: 30,
  standardPrice: 7900,
  /** One-to-one members at any one time. Each gets an hour of Kwame's month. */
  oneToOnePlaces: 5,
  /** Full refund within this many days of the first payment. Covers the UK's 14-day right to cancel. */
  refundDays: 14,
  /** How long before a free month ends the reminder email goes. The page and the terms promise it. */
  reminderDays: 7,
  plans: [
    {
      slug: "18k-club",
      name: "The 18K Club",
      price: 4900,
      freeDays: 30,
      summary: "Three live sessions a month, a London meetup, and the private group where you get my feedback.",
    },
    {
      slug: "18k-club-one-to-one",
      name: "The 18K Club + one to one",
      price: 19900,
      freeDays: 0,
      summary: "Everything in the Club, plus one 60-minute call a month with me, just on what you're working on.",
    },
  ] as ClubPlan[],

  /** Dated sessions. Each one leaves the page once it has ended; add the next month before the last one goes. */
  sessions: [
    {
      when: "Wednesday 6 January, 7pm",
      ends: "2027-01-06T20:00:00Z",
      kind: "Seminar",
      title: "Turn your idea into a plan AI can build from",
      text: "Bring an idea for a website, app or automation. You leave with a one-page plan for it.",
    },
    {
      when: "Wednesday 13 January, 7pm",
      ends: "2027-01-13T20:00:00Z",
      kind: "Live build",
      title: "Build a one-page website with me",
      text: "I build one from scratch in Claude Code on screen, and you build yours alongside me.",
    },
    {
      when: "Wednesday 20 January, 7pm",
      ends: "2027-01-20T20:00:00Z",
      kind: "Feedback night",
      title: "Bring what you've made",
      text: "Your website, app, video or page. I go through it live and tell you what I'd change first.",
    },
    {
      when: "Saturday 30 January, 2pm",
      ends: "2027-01-30T18:00:00Z",
      kind: "London meetup",
      title: "Meet me and the other members",
      text: "In person. I post the place in the group a week before.",
    },
  ],

  /** What the first three months cover. */
  months: [
    { month: "January", topic: "Building with AI", text: "Websites, apps and automations with Claude Code." },
    { month: "February", topic: "Filming and editing", text: "Shots, sound and cutting it together, on a phone or a camera." },
    { month: "March", topic: "Marketing and sales", text: "Getting seen, turning viewers into customers, and closing them." },
  ],
};

export const clubPlan = (slug: string): ClubPlan | undefined => club.plans.find((p) => p.slug === slug);
