/**
 * The 18K Club: its prices, places and what members get. Facts only, safe for the browser.
 * The payment side (Stripe prices, places left, welcome emails) is in lib/club.ts.
 *
 * Card payments are off (`payments`): people join with their email and Kwame sorts payment with them himself.
 */

export type ClubSlug = "18k-club";

export type ClubPlan = {
  slug: ClubSlug;
  name: string;
  /** Pence a month. */
  price: number;
  summary: string;
};

export const club = {
  /**
   * Paying by card on the page. While it's false, /club asks for an email and nothing else, and checkout refuses.
   * To open it: set this to true and check the terms, the webhook's events in Stripe and BUSINESS_ADDRESS (README).
   */
  payments: false as boolean,
  /**
   * Whether the site says what the Club costs. Off while it's free: the pages and the welcome email say `freeNote` and
   * `feeNote` instead, and Kwame announces the fee himself. Read it through `showsPrice()`, because prices always show once
   * people can pay by card.
   */
  showPrices: false as boolean,
  freeNote: "It's free for now.",
  feeNote: "There will be a monthly fee to be part of the group. I'll announce it when the time is right.",
  currency: "gbp",
  /** The first members pay the founding price for as long as they stay. After that, new members pay `standardPrice`. */
  foundingPlaces: 30,
  standardPrice: 7900,
  /** Full refund within this many days of joining. Covers the UK's 14-day right to cancel. */
  refundDays: 14,
  plans: [
    {
      slug: "18k-club",
      name: "The 18K Club",
      price: 4900,
      summary: "Three live sessions a month, a London meetup, and the private group where you get my feedback.",
    },
  ] as ClubPlan[],

  /**
   * One to one: a free call first, then Kwame sends a payment link. It's never sold on the site, and its price stays out of
   * this file on purpose: he gives it on the call, and this code is public.
   */
  oneToOne: {
    calls: "two 60-minute calls",
    /** People at any one time. Two calls each is 20 hours of Kwame's month when it's full. */
    places: 10,
    /** What the booking says they want, so he can tell these calls from the others in Cal.com. */
    focus: "One to one teaching",
  },
  /** Members get every course and pack free while they're in, the ones for sale included. Said wherever the Club lists what they get. */
  included: "Members get all my courses and packs for free.",
  /** Said wherever the Club mentions his courses. Change it once one has a name, a date and a page. */
  coursesWhen: "in the new year",

  /** Dated sessions. Each one leaves the page once it has ended; add the next month before the last one goes. */
  sessions: [
    {
      when: "Monday 4 January, 7pm to 8pm",
      ends: "2027-01-04T20:00:00Z",
      kind: "Seminar",
      where: "Online, in the Telegram group",
      title: "Turn your idea into a plan AI can build from",
      text: "I take one idea and plan it on screen: who it's for, what it has to do and what to build first. Then you plan yours and ask me questions. You leave with one page you can hand to AI.",
      bring: "An idea for a website, app or automation, and something to write on.",
    },
    {
      when: "Wednesday 13 January, 7pm to 8pm",
      ends: "2027-01-13T20:00:00Z",
      kind: "Live build",
      where: "Online, in the Telegram group",
      title: "Build a one-page website with me",
      text: "I build one from scratch in Claude Code while you build yours alongside me. Use the plan you made on the 4th if you have one.",
      bring: "A laptop. To build along you need Claude Code, which comes with a paid Claude plan. You can watch without it.",
    },
    {
      when: "Wednesday 20 January, 7pm to 8pm",
      ends: "2027-01-20T20:00:00Z",
      kind: "Feedback night",
      where: "Online, in the Telegram group",
      title: "Show me what you've made",
      text: "I go through members' work live and tell you what I'd change first.",
      bring: "A link or a file: your website, app, video or page. Post it in the group before we start.",
    },
    {
      when: "Saturday 30 January, 2pm",
      ends: "2027-01-30T18:00:00Z",
      kind: "Meetup",
      where: "In person, in London",
      title: "Meet me and the other members",
      text: "We go through what everyone's building and what you want to make in February. I post the place in the group a week before.",
      bring: "What you're working on, on your phone or laptop.",
    },
  ],

  /** What the first three months cover. */
  months: [
    { month: "January", topic: "Building with AI", text: "Websites, apps and automations with Claude Code." },
    { month: "February", topic: "Filming and editing", text: "Shots, sound and cutting it together, on a phone or a camera." },
    { month: "March", topic: "Marketing and sales", text: "Getting seen, turning viewers into customers, and closing them." },
  ],
};

/** Whether the pages say what the Club costs. */
export const showsPrice = () => club.showPrices || club.payments;

export const clubPlan = (slug: string): ClubPlan | undefined => club.plans.find((p) => p.slug === slug);
