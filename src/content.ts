/**
 * Everything on the site that is a fact about 18K Intelligence rather than design.
 *
 * Sections built on lists (stats, videos, testimonials) are hidden while
 * their list is empty, so the live site never shows invented numbers or
 * quotes. A product only takes payment once `live` is true.
 */

/** The four things Kwame does, in the order Kwame gave them (29 Dec 2026). Every pack goes under one of them on the home page. */
export const SKILLS = [
  { id: "ai", name: "Build with AI", line: "Websites, apps, AI agents and automations. You don't need to know how to code." },
  { id: "marketing", name: "Marketing", line: "Get people to find you and want what you sell." },
  { id: "content", name: "Content", line: "Plan it, film it, edit it and post it." },
  { id: "sales", name: "Sales", line: "Turn the people watching into people who pay." },
] as const;
export type SkillId = (typeof SKILLS)[number]["id"];

/** A free pack on the home page. `href` is its own page (src/funnels.ts); without one, it comes with the waitlist. */
export type FreePack = { skill: SkillId; name: string; line: string; href?: string };

export type Product = {
  slug: string;
  /** The heading it sits under. */
  skill: SkillId;
  name: string;
  kind: string;
  flagship?: boolean;
  summary: string;
  points: string[];
  /** Short facts, e.g. "12 lessons", "3h 40m". */
  meta: string[];
  /** In the smallest currency unit: 9700 = $97.00. */
  price: number;
  /**
   * Off until the price is final and the access link is set
   * (ACCESS_URL_<SLUG> in the environment). While off, its row says
   * "Coming soon" instead of taking payment.
   */
  live: boolean;
};

export const CURRENCY = "usd";

/** A pack or video with a release date, sold as a pre-order until then. Prices are in pence. */
export type Drop = {
  slug: string;
  /** The heading it sits under. */
  skill: SkillId;
  name: string;
  kind: string;
  /** Shown beside the name, e.g. "Drops 10 January". */
  when: string;
  /** The day alone, for sentences: "10 January". */
  day: string;
  summary: string;
  preorderPrice: number;
  fullPrice: number;
  currency: string;
  /** ISO time it comes out. Pre-orders close then. */
  dropsAt: string;
};

export type Video = {
  title: string;
  tag: string;
  src: string;
  poster: string;
  href: string;
  /** Extra numbers shown under the title, read from the post's Insights. */
  stats?: { value: string; label: string }[];
  /** Where and when the numbers were read. */
  note?: string;
  /** The Insights screenshots behind the numbers. */
  receipts?: { src: string; alt: string }[];
};

export const site = {
  name: "18K Intelligence",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  /** Shown in the footer and privacy page when set. */
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "",
  instagram: "https://instagram.com/18kscales",
  /** Path to a portrait in /public, e.g. "/portrait.jpg". Shown as the "Now" chapter of the journey when set. */
  portrait: "",
  socials: [
    { label: "Instagram", href: "https://instagram.com/18kscales" },
    { label: "YouTube", href: "https://www.youtube.com/@18kintelligence" },
  ] as { label: string; href: string }[],

  /**
   * The free Creator-Builder Starter Kit, served at /kit (link it with KIT_URL).
   * A part only appears on the kit page, the hero card and the welcome email
   * once it has content, so the site never promises a part that isn't there.
   */
  kitParts: {
    checklist: [
      {
        stage: "Before you build",
        items: [
          "Buy a domain you'd happily say out loud, at a registrar where you can edit the DNS yourself.",
          "Write one sentence: who the site is for and what they should do next.",
          "Pick one main action: book a call, buy, or join your email list. Everything on the page points at it.",
        ],
      },
      {
        stage: "Build",
        items: [
          "Start with one page: headline, what you do, proof, the action, then a short FAQ.",
          "Keep the headline to about six words. Put the detail in the line underneath.",
          "Use real photos of you and your work. Stock photos make you look like everyone else.",
          "Never invent numbers, logos or testimonials. Leave the section out until you have real ones.",
          "Set up an email on your own domain that forwards to the inbox you already check.",
          "Design for your phone first. Most visitors will see it there.",
        ],
      },
      {
        stage: "Launch",
        items: [
          "Connect the domain and check the padlock (HTTPS) shows.",
          "Fill in every form and click every button yourself, using a real email address.",
          "Run payments in test mode first, then switch to live keys and make one real purchase.",
          "Add a privacy page if you collect emails or take payments.",
          "Add the site to Google Search Console so you can see how people find it.",
        ],
      },
      {
        stage: "After launch",
        items: ["Read your enquiries every week.", "Change one thing a month, and note what happened."],
      },
    ],
    /** Confirm these are the tools you use before this ships. */
    aiTools: [
      { name: "Claude Code", use: "Builds and edits my websites and apps from plain-English instructions, including this one." },
      { name: "Higgsfield", use: "AI images and video for ads, b-roll and concept frames." },
      { name: "ElevenLabs", use: "AI voiceover when a video needs narration." },
    ],
    /** The stack this site runs on, listed under the AI tools. */
    stack: [
      { name: "Next.js", use: "The website framework" },
      { name: "Hostinger", use: "Hosting and domain email" },
      { name: "Resend", use: "Emails and the mailing list" },
      { name: "Stripe", use: "Payments" },
      { name: "Cal.com", use: "Call bookings" },
    ],
    /** e.g. { name: "Sony FX3", use: "Main camera" } */
    gear: [] as { name: string; use: string }[],
    /** A file in /public, e.g. "/kit/18k-presets.zip". */
    presetsFile: "",
  },

  /**
   * Instagram Insights for the reach reel, each backed by a screenshot in /public/proof.
   * Reported by Kwame; the same numbers appear on 4anglesagency.com.
   */
  stats: [
    { value: "280,776", label: "views on one 7‑second reel", period: "Nov 2026", proof: "/proof/reel-summary.jpg" },
    { value: "101,678", label: "of those in its first week", period: "June 2026", proof: "/proof/reel-views.jpg" },
    { value: "396", label: "new followers from that reel", period: "Nov 2026", proof: "/proof/reel-summary.jpg" },
    { value: "3,349", label: "saves and 3,110 reposts", period: "Nov 2026", proof: "/proof/reel-engagement.jpg" },
  ] as { value: string; label: string; period: string; proof: string }[],
  /** Looping clips of real posts. Each tile opens the post on Instagram. */
  videos: [
    { title: "How I made my first client £10,000 in less than 30 days", tag: "Client story", src: "/work/reels/ten-k.mp4", poster: "/work/ten-k.jpg", href: "https://www.instagram.com/reel/DgfgvQyIucw/" },
    {
      title: "A 7‑second reel that reached the most people",
      tag: "280,776 views",
      src: "/work/reels/reach.mp4",
      poster: "/work/reach.jpg",
      href: "https://www.instagram.com/reel/DZ5alo8M8sv/",
      // The same Insights numbers as `stats` above, shown under the reel's own tile.
      stats: [
        { value: "101,678", label: "in week one" },
        { value: "396", label: "new followers" },
        { value: "3,349", label: "saves" },
        { value: "3,110", label: "reposts" },
      ],
      note: "From Instagram Insights, June and Nov 2026",
      receipts: [
        { src: "/proof/reel-summary.jpg", alt: "Instagram Insights screenshot: 280,776 views on one 7-second reel and 396 new followers from it" },
        { src: "/proof/reel-views.jpg", alt: "Instagram Insights screenshot: 101,678 views in the reel's first week" },
        { src: "/proof/reel-engagement.jpg", alt: "Instagram Insights screenshot: 3,349 saves and 3,110 reposts" },
      ],
    },
    // From Kwame's Insights screenshots, 14 Dec 2026 at 17:26-17:28. Views include 238 from Facebook;
    // shares are the reel's own share count (Insights shows "--"). A snapshot: these don't update themselves.
    {
      title: "What it cost me to launch my web app",
      tag: "5,439 views",
      src: "/work/reels/web-app-cost.mp4",
      poster: "/work/web-app-cost.jpg",
      href: "https://www.instagram.com/reel/Dg0sGmoA4NJ/",
      stats: [
        { value: "168", label: "saves" },
        { value: "63", label: "shares" },
        { value: "60", label: "follows" },
        { value: "285", label: "profile visits" },
        { value: "38", label: "bio link clicks" },
        { value: "22s", label: "average watch" },
      ],
      note: "From Instagram Insights, 14 Dec 2026",
      receipts: [
        { src: "/proof/web-app-summary.jpg", alt: "Instagram Insights summary for the web app cost reel: 5,439 views, 3,973 viewers, 22 seconds average watch time, 60 follows" },
        { src: "/proof/web-app-engagement.jpg", alt: "Instagram Insights engagement for the reel: 285 profile visits, 60 follows, 38 bio link clicks, 168 saves" },
        { src: "/proof/web-app-views.jpg", alt: "Instagram Insights views for the reel: 5,201 on Instagram and 238 on Facebook, a 41.8% skip rate and a 1.5% share rate" },
      ],
    },
    { title: "Losing £70k and starting again", tag: "Story", src: "/work/reels/story.mp4", poster: "/work/story.jpg", href: "https://www.instagram.com/reel/DVLc9KQDDKr/" },
  ] as Video[],
  testimonials: [] as { quote: string; name: string; role: string }[],

  /**
   * The free 30-minute call, the main action on the home page. Every booking control opens this
   * Cal.com event inside the page (components/book-sheet), or in a new tab without script.
   * It's a public link, also used by 4anglesagency.com: change the event's description in Cal.com
   * together with the copy here, and never put a price on it while the site calls it free.
   */
  call: {
    url: "https://cal.com/kwame-afrifah-owusu-n6tvpg/strategy-call",
    length: "30 min",
    format: "Google Meet",
    /** Optional answers on the booking card. The one picked goes to Cal.com as the booking's notes. */
    focuses: ["More bookings or enquiries", "More sales", "Build a project", "Build with AI", "Learn the skills myself"],
  },

  /**
   * The free packs, each under its heading. The words come from the packs and their pages. The free shot list pack isn't
   * here: Kwame had it taken off the home page (PR 34), and it's still at /shotlist for the SHOTLIST comment.
   */
  freePacks: [
    {
      skill: "ai",
      name: "The Claude Code starter kit",
      line: "Six steps to get set up, then five messages to copy that take you from an idea to your first demo.",
      href: "/setup",
    },
    { skill: "ai", name: "The AI roadmap", line: "LLMs, skills, MCP servers, automation and agents, in the order to learn them.", href: "/roadmap" },
    { skill: "ai", name: "Creator-Builder Starter Kit", line: "The AI tools I build with and a checklist for your first website. It comes with the waitlist." },
    { skill: "content", name: "The $39 content stack", line: "The 13 tools from my video, what each one costs and how to set it up.", href: "/content" },
  ] as FreePack[],

  /**
   * Packs and videos that have a date. Shown under their heading, each with a Stripe pre-order button
   * (api/checkout). Before `dropsAt` a checkout is a pre-order at `preorderPrice` and the buyer gets a
   * "your pre-order is in" email; from `dropsAt` it costs `fullPrice` and only sells once
   * ACCESS_URL_<SLUG> is set, like a pack. Matches the closing card of the free shot list pack.
   */
  drops: [
    {
      slug: "shot-list-video-guide",
      skill: "content",
      name: "Shot list video guide",
      kind: "Video guide",
      when: "Drops 10 January",
      /** For emails: "It drops on 10 January". */
      day: "10 January",
      summary: "I explain and show you the shots and how they come out in a video.",
      preorderPrice: 3000,
      fullPrice: 5000,
      currency: "gbp",
      /** Midnight UK time on 10 January 2027 (GMT, so the same as UTC). */
      dropsAt: "2027-01-10T00:00:00Z",
    },
  ] as Drop[],

  /** What's on the way, each under its heading. Marketing and Sales were one pack until 29 Dec 2026. */
  products: [
    {
      slug: "build-with-ai",
      skill: "ai",
      name: "Build With AI pack",
      kind: "Packs and videos",
      flagship: true,
      summary: "Plan, build and launch software with AI, step by step. If you can describe it, you can build it.",
      points: [
        "Turn any idea into a clear plan an AI can build from",
        "Websites and apps, from the first screen to taking payments",
        "AI agents and automations that take repetitive work off your plate",
        "Content pipelines that turn one idea into posts for every platform",
        "Launch it, get your first users and keep improving it",
      ],
      meta: [],
      price: 29700,
      live: false,
    },
    {
      slug: "film-it-yourself",
      skill: "content",
      name: "Film It Yourself",
      kind: "Packs and videos",
      summary: "Shoot and edit cinematic brand videos on a phone or camera.",
      points: [
        "Camera settings and framing that look expensive",
        "My editing workflow, start to export",
        "Lighting and audio on a small budget",
      ],
      meta: [],
      price: 9700,
      live: false,
    },
    {
      slug: "edit-it-yourself",
      skill: "content",
      name: "Edit It Yourself",
      kind: "Packs and videos",
      summary: "Edit your own videos the way I edit mine, from the first cut to captions, sound and colour.",
      points: [],
      meta: [],
      /** No price yet: set one before `live` goes on. */
      price: 0,
      live: false,
    },
    {
      slug: "content-os",
      skill: "content",
      name: "Content OS",
      kind: "Template pack",
      summary: "The planning system behind my weekly posting, ready to copy in Notion and Sheets.",
      points: ["Content calendar and idea bank", "Shot lists and script templates", "A weekly routine for one-person teams"],
      meta: ["Notion + Sheets"],
      price: 3700,
      live: false,
    },
    {
      slug: "marketing-pack",
      skill: "marketing",
      name: "Marketing pack",
      kind: "Packs and videos",
      summary: "Marketing, funnels and digital ads, the way I do them.",
      points: [],
      meta: [],
      /** No price yet: set one before `live` goes on. */
      price: 0,
      live: false,
    },
    {
      slug: "sales-pack",
      skill: "sales",
      name: "Sales pack",
      kind: "Packs and videos",
      summary: "How I turn viewers into paying customers.",
      points: [],
      meta: [],
      /** No price yet: set one before `live` goes on. */
      price: 0,
      live: false,
    },
  ] as Product[],
};

/** The kit's parts that have content, in the order they're listed everywhere. */
/** `phrase` is how the welcome email names each part. */
export function kitItems(): { id: string; item: string; format: string; phrase: string }[] {
  const k = site.kitParts;
  const checks = k.checklist.reduce((n, s) => n + s.items.length, 0);
  return [
    k.gear.length > 0 && { id: "gear", item: "My filmmaking gear list", format: "LIST", phrase: "my filmmaking gear list" },
    k.presetsFile && { id: "presets", item: "Editing presets & LUTs", format: "PACK", phrase: "my editing presets and LUTs" },
    k.aiTools.length > 0 && { id: "ai-tools", item: "The AI tools I build with", format: "GUIDE", phrase: k.stack.length > 0 ? "the AI tools and stack I build with" : "the AI tools I build with" },
    k.checklist.length > 0 && { id: "checklist", item: "First-website checklist", format: "CHECKLIST", phrase: `a ${checks}-point checklist for your first website` },
  ].filter((x): x is { id: string; item: string; format: string; phrase: string } => Boolean(x));
}

export function formatPrice(minor: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: CURRENCY.toUpperCase(),
    minimumFractionDigits: minor % 100 === 0 ? 0 : 2,
  }).format(minor / 100);
}

export function productBySlug(slug: string): Product | undefined {
  return site.products.find((p) => p.slug === slug);
}

export function dropBySlug(slug: string): Drop | undefined {
  return site.drops.find((d) => d.slug === slug);
}

/** What a drop costs right now, and whether buying it now is a pre-order. */
export function dropPrice(d: Drop, now = Date.now()): { amount: number; preorder: boolean } {
  const preorder = now < Date.parse(d.dropsAt);
  return { amount: preorder ? d.preorderPrice : d.fullPrice, preorder };
}

/** "£30", "£49.50", "$97": pounds in UK style, anything else as formatPrice does. */
export function formatMoney(minor: number, currency: string): string {
  return new Intl.NumberFormat(currency.toLowerCase() === "gbp" ? "en-GB" : "en-US", {
    style: "currency",
    currency: currency.toUpperCase(),
    minimumFractionDigits: minor % 100 === 0 ? 0 : 2,
  }).format(minor / 100);
}

export type JourneyStep = {
  /** Shown as the chapter's date, and as the big type when it has no media. */
  when: string;
  year: string;
  /** Short date on the story line, e.g. "Sep 21". */
  mark: string;
  /**
   * How high the story line sits at this chapter, 0 (lowest point) to 1.
   * An editorial reading of Kwame's account, not a measurement.
   */
  rise: number;
  title: string;
  body: string[];
  /**
   * Optional: a looping clip or photo. `ratio` is its shape (default 4:5).
   * Landscape screen recordings use 16:10 and fit "contain".
   */
  media?: {
    kind: "video" | "image";
    src: string;
    poster?: string;
    alt: string;
    caption: string;
    fit?: "contain";
    ratio?: "4:5" | "9:16" | "16:10";
    /**
     * For a montage: when each shot starts (seconds into the loop) and what it shows.
     * The caption under the clip follows the shot that is playing. Written by the montage script.
     */
    shots?: { t: number; caption: string }[];
  };
  /** What this chapter turned into on 18K, linked to that part of the page. */
  became?: { label: string; href: string };
  links?: { label: string; href: string }[];
  /** Shows the Starter Kit signup in this chapter. */
  kit?: boolean;
};

/**
 * The About section: Kwame's journey, told by Kwame (Nov 2026).
 * Chapters without media show their year until a photo or clip is added.
 * The 2021 clip is made from Kwame's Canva uploads (Aug 2022 to Apr 2025), so its caption names no date.
 * Other pictures come from Kwame's Photos library and the LaCie drive (picked 8 Nov 2026); each caption gives when it was filmed.
 * Wanted: a screen recording of building with Claude Code for the rebuild chapter.
 * The line climbs slowly back from the low point, then turns sharply up from April 2026, when momentum
 * picked up, to a "Now" far above everything before it: the point he took off (Kwame's reading, 8 Nov 2026).
 * Earlier chapters keep their ups and downs in a low band.
 */
export const journey: JourneyStep[] = [
  {
    when: "September 2021",
    mark: "Sep 21",
    rise: 0.22,
    year: "2021",
    title: "The idea: Book Your Booth",
    body: [
      "In 2020, during Covid, I went to a studio for the first time, Pirate Studios, with friends. I loved it. Booking one was hard and jarring, so in September 2021 I came up with the idea: the Airbnb for studios.",
      "My co-founder and I put our own money in and bootstrapped it.",
    ],
    media: { kind: "video", src: "/journey/ch01.mp4", poster: "/journey/ch01.jpg", alt: "", caption: "Showing the app outside VixMix Studios in March 2024, and our first logos and app designs", shots: [{ t: 0.0, caption: "Showing the app outside VixMix Studios, March 2024" }, { t: 5.83, caption: "The app on my phone at our stand, August 2023" }, { t: 8.3, caption: "Browsing studios on the app, March 2024" }, { t: 12.35, caption: "Where it started: our first logos and app designs" }] },
  },
  {
    when: "From March 2022",
    mark: "Mar 22",
    rise: 0.17,
    year: "2022",
    title: "Becoming a software project manager",
    body: [
      "In March 2022 I found a developer in India on LinkedIn, and development started. I ran the project every day: prioritising tasks, shipping features, testing, fixing bugs, talking to users and mining the data. We launched in June 2023, 15 months in, with bugs everywhere.",
      "This was before tools like Claude Code. I paid the developer monthly until the end of 2024, and every fix cost money we didn't have. So we downsized and fixed what mattered most first. Over time I learned more from how people used the app than from what they told me.",
    ],
    media: { kind: "video", src: "/journey/byb-build-2022.mp4", poster: "/journey/byb-build-2022.jpg", ratio: "9:16", alt: "", caption: "An early build of the app on my phone, July 2022" },
  },
  {
    when: "2022 to 2023",
    mark: "2023",
    rise: 0.27,
    year: "2023",
    title: "Selling the app, one studio at a time",
    body: [
      "The app needed studios. I emailed over 300 of them and got one reply. So I went to the studios in person, pitched the app and got them to agree to our subscription package. That's how I learned to sell.",
      "I built the inbound side too. From November 2022 I'd been filming studios on my iPhone to build our Instagram and a waiting list. That content started doing more of the selling for me. It brought in warm leads while I chased the cold ones.",
    ],
    media: { kind: "video", src: "/journey/ch03.mp4", poster: "/journey/ch03.jpg", alt: "", caption: "Filming studio visits for our Instagram from March 2023, and me at a Book Your Booth stand in August 2023", shots: [{ t: 0.0, caption: "Walking into a studio, March 2023" }, { t: 2.47, caption: "Another studio visit, May 2023" }, { t: 5.92, caption: "A studio's page on the app, inside that studio, July 2023" }, { t: 9.63, caption: "SM Studios, July 2023" }, { t: 11.08, caption: "VixMix Studios on the app, inside VixMix, August 2023" }, { t: 12.93, caption: "Heading into a session, September 2023" }, { t: 16.38, caption: "The Book Your Booth hoodie, October 2023" }, { t: 17.53, caption: "Me at a Book Your Booth stand, August 2023" }] },
    became: { label: "Marketing and Sales", href: "#learn-marketing" },
  },
  {
    when: "2023 to January 2024",
    mark: "Jan 24",
    rise: 0.16,
    year: "2024",
    title: "Learning the art of marketing, because I had to",
    body: [
      "Around launch, studios started asking me to make content for them. I said no, to stay focused on Book Your Booth. I didn't see it then, but that was a business.",
      "From May to November 2023 I hired videographers and photographers, but they couldn't put what was in my head on screen. So in January 2024 I picked up a camera and taught myself, and spent that month in LA learning the craft.",
    ],
    media: { kind: "video", src: "/journey/ch04.mp4", poster: "/journey/ch04.jpg", alt: "", caption: "Filming the videographers I hired in 2023, then learning my own camera in January 2024", shots: [{ t: 0.0, caption: "A videographer I hired, at Spins Studio, May 2023" }, { t: 3.88, caption: "Same session: him, the artist and the booth" }, { t: 7.73, caption: "Filming into the booth at Spins Studio, May 2023" }, { t: 10.76, caption: "Filming the videographer at VixMix Studios, August 2023" }, { t: 12.61, caption: "Then I picked up a camera myself, January 2024" }, { t: 14.46, caption: "Learning my Sony, January 2024" }, { t: 16.11, caption: "With the camera in LA, January 2024" }, { t: 17.65, caption: "Filming myself in Los Angeles, January 2024" }] },
    became: { label: "Film It Yourself", href: "#film-it-yourself" },
  },
  {
    when: "July 2024",
    mark: "Jul 24",
    rise: 0.23,
    year: "2024",
    title: "Filming for other people",
    body: [
      "I started shooting for others: music videos, photography for brands and models, friends and family.",
      "It sharpened my skills and brought in extra cash. That kept me afloat, and every bit of it went back into Book Your Booth.",
    ],
    media: { kind: "video", src: "/journey/ch05.mp4", poster: "/journey/ch05.jpg", ratio: "9:16", alt: "", caption: "On set for a night shoot in July 2024, then shoots from December 2025 and January 2026", shots: [{ t: 0.0, caption: "On set for a night shoot, July 2024" }, { t: 2.47, caption: "A car shoot, December 2025" }, { t: 4.03, caption: "Same night, setting up inside the car" }, { t: 5.18, caption: "A shoot at a boxing gym, January 2026" }, { t: 7.12, caption: "Same day, filming the ring" }] },
    became: { label: "my client work", href: "#how" },
  },
  {
    when: "February 2025",
    mark: "Feb 25",
    rise: 0.32,
    year: "2025",
    title: "Becoming a full growth operator",
    body: [
      "In February 2025 I started Studio Crash. Artists came into studios on Book Your Booth and freestyled on camera. The only way in was to book through the app, so Studio Crash marketed the studios and brought in bookings. I ran live events alongside it, and they went really well.",
      "This is where I became a full growth operator. I was handling every part of the business at an extremely high level: sales, marketing, ads, software development, funnels, content creation and editing. Demand, retention and revenue went up, and profit rose tenfold. But it was too late, because I was doing it all on my own.",
    ],
    media: { kind: "video", src: "/journey/ch06.mp4", poster: "/journey/ch06.jpg", ratio: "9:16", alt: "", caption: "Directing artists for Studio Crash in February 2025, hosting our live event in March 2025, and the Studio Crash ad I made", shots: [{ t: 0.0, caption: "Directing an artist for Studio Crash, February 2025" }, { t: 3.88, caption: "Cueing the artist from behind my camera" }, { t: 6.53, caption: "Checking a take, February 2025" }, { t: 7.98, caption: "Camera rolling on an artist at SM Studios" }, { t: 9.53, caption: "A singer at the mic, same night" }, { t: 11.08, caption: "Checking the shot, February 2025" }, { t: 12.43, caption: "Our live event in the Orange Room, March 2025" }, { t: 13.78, caption: "Hosting on the mic" }, { t: 15.73, caption: "A full room that night" }, { t: 17.18, caption: "A full room in the Blue Room" }, { t: 20.28, caption: "Filming content on the floor after the show" }, { t: 22.93, caption: "Hyping up the artists from behind the camera" }, { t: 26.28, caption: "Closing the night on the mic" }, { t: 28.33, caption: "The Studio Crash ad I made" }] },
  },
  {
    when: "April 2025",
    mark: "Apr 25",
    rise: 0,
    year: "2025",
    title: "Putting it on hold",
    body: [
      "Momentum was picking up, but the technical problems never stopped. Just as I was finding product-market fit, I burned out, ran out of runway and lost the passion.",
      "In April 2025 I put Book Your Booth on hold. Building the app had cost more than £70,000.",
    ],
    media: { kind: "video", src: "/journey/ch07.mp4", poster: "/journey/ch07.jpg", alt: "", caption: "Filmed later that year, November 2025" },
  },
  {
    when: "February 2026",
    mark: "Feb 26",
    rise: 0.1,
    year: "2026",
    title: "Starting again, in public",
    body: [
      "I started posting with no fixed plan, trying out what I cared about: the gym, business, marketing and tech. My first video was the story of losing that £70k.",
      "4angles was born around the same time and started paying. That gave me room to step back and properly learn AI.",
    ],
    media: { kind: "video", src: "/work/story.mp4", ratio: "9:16", poster: "/work/story.jpg", alt: "", caption: "My first post: losing £70k and starting again" },
    became: { label: "Content OS", href: "#content-os" },
    links: [{ label: "4angles", href: "https://4anglesagency.com" }],
  },
  {
    when: "From April 2026",
    mark: "Apr 26",
    rise: 0.18,
    year: "2026",
    title: "Learning to build with AI",
    body: [
      "In April 2026 I went back to Book Your Booth and worked out how AI could cut my costs and let me build faster. In September, development began on bybhub, the new Book Your Booth.",
      "The first version took nearly three years of paying a developer. Within a few months, bybhub was fully built, bigger and better. So far I've built with AI for myself and for clients: the bybhub website, the Captain's Corner website, a WhatsApp agent, a content system and my own editing automation tool.",
    ],
    media: { kind: "video", src: "/journey/ch09.mp4", poster: "/journey/ch09.jpg", ratio: "16:10", alt: "", caption: "Working on my laptop in LA in January and February 2026", shots: [{ t: 0.0, caption: "On a hill above LA at sunset, January 2026" }, { t: 2.47, caption: "Working on the car in LA, January 2026" }, { t: 4.92, caption: "On the laptop in bed in LA, February 2026" }] },
    became: { label: "Build With AI", href: "#build-with-ai" },
    links: [{ label: "See bybhub", href: "https://bybhub.io" }],
  },
  {
    when: "Now",
    mark: "Now",
    rise: 1,
    year: "18K",
    title: "Growth operator",
    body: [
      "Somewhere between January 2026 and now, it all connected. I'm a growth operator now: I build the systems with AI, film and edit the content, and run the sales and marketing.",
      "This is where I started signing clients. I sit down with each owner, find the bottleneck holding their business back, then fix it with the skills I've picked up over the years, building systems into the business that help it scale. Right now I'm working with a boxing club, a chauffeur service, a men's essentials brand, an aesthetics studio and a family restaurant. Clients get whichever parts they need, and my own businesses get all of it.",
      "18K Intelligence is where I teach all of it, so you can learn every skill without the expensive parts.",
    ],
    media: site.portrait
      ? { kind: "image", src: site.portrait, alt: "Kwame, 18K Intelligence", caption: "Me, now" }
      : { kind: "video", src: "/journey/clients.mp4", poster: "/journey/clients.jpg", ratio: "9:16", alt: "", caption: "Clients I'm working with now, then me on camera, documenting what I've learned", shots: [{ t: 0.0, caption: "Finding what's holding a boxing club back, with its owner" }, { t: 2.8, caption: "His bottleneck: 50 to 60 WhatsApp enquiries a day, by hand" }, { t: 5, caption: "The fix I'm building: a booking site and a WhatsApp agent" }, { t: 6.68, caption: "A cinematic reel for a chauffeur service" }, { t: 8.16, caption: "Inside the van, from the same reel" }, { t: 10.16, caption: "Then a tutorial on how I shot it" }, { t: 12.76, caption: "Social videos for a men's essentials brand" }, { t: 13.76, caption: "A morning routine with their kit" }, { t: 15.52, caption: "Educational content for an aesthetics studio" }, { t: 17.52, caption: "Lip filler, mid-treatment" }, { t: 19.52, caption: "Launch day at a family food truck's first restaurant" }, { t: 22.12, caption: "The food on the counter that day" }, { t: 24.12, caption: "Me, on camera" }, { t: 27.32, caption: "Documenting and spreading what I've learned" }] },
    kit: true,
    links: [{ label: "Or book a free 30-min call", href: site.call.url }],
  },
];
