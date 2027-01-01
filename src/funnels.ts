/**
 * The Instagram comment-to-DM pages, one per keyword. The auto-reply app (Bookyourbooth/ig-autoreply,
 * config/rules.json) sends people to these exact addresses, so a page's slug never changes.
 *
 * GAPS. Anything written as `todo("…")` is something Kwame still has to supply. It shows on the page in a
 * dashed "To add" box, so it can never pass for finished work, and `gaps()` lists it. Switch a keyword on in
 * the auto-reply app only once its page has no gaps left.
 *
 * DELIVERY. A pack goes out on screen and by email once its `url` is set: a file in /public, or a Notion,
 * Google Drive or YouTube link. Until then the form still works. The email says the pack will follow, and
 * Kwame gets a note to send it by hand.
 *
 * TAGS. Every sign-up is saved in Resend with its page as `source`. Learners (system, edit, prompt, learn, shotlist, roadmap, content, setup, app, launch) also
 * join the "18K Intelligence list", the weekly email. Business owners (growth, win) don't: they hear about
 * working together instead. Once the segments below exist, each sign-up also joins its page's segment and its
 * audience's.
 */

export type Todo = { todo: string };
export type Copy = string | Todo;
export const todo = (what: string): Todo => ({ todo: what });
export const isTodo = (c: unknown): c is Todo => typeof c === "object" && c !== null && "todo" in c;

export const FUNNEL_SLUGS = ["growth", "system", "edit", "prompt", "learn", "win", "shotlist", "roadmap", "content", "setup", "app", "launch"] as const;
export type FunnelSlug = (typeof FUNNEL_SLUGS)[number];
export const isFunnelSlug = (s: unknown): s is FunnelSlug => typeof s === "string" && (FUNNEL_SLUGS as readonly string[]).includes(s);

export type Pack = {
  /** How the email and the page name it, e.g. "the growth playbook". */
  name: string;
  /** Where it lives: a file in /public ("/packs/prompts.pdf") or a full Notion, Google Drive or YouTube link. Empty until it exists. */
  url: string;
  /** A lesson's YouTube video id, to play it on the page (an unlisted video is fine). */
  video?: string;
  /** The button that opens it. */
  open: string;
  /** What the page shows where the pack goes, until `url` is set. */
  missing: Todo;
  /** A line under it, in Kwame's words from the DM. */
  after?: string;
  subject: string;
};

export type Next =
  | { kind: "call"; heading: string; text: string; button: string }
  | { kind: "waitlist"; heading: string; text: string; button: string; done: string }
  | { kind: "link"; heading: string; text: Copy; button: string; href: string; hrefTodo?: Todo };

export type Funnel = {
  slug: FunnelSlug;
  audience: "business" | "learner";
  /** The comment keyword(s) in the auto-reply app. */
  keyword: string;
  /** The browser tab, and the link preview in the DM. */
  title: string;
  description: string;
  /** The second half of the 750 hallmark. */
  stamp: string;
  h1: string;
  lede: string;
  /** "business" adds business name and Instagram handle. "application" is /win's form. */
  fields: "basic" | "business" | "application";
  button: string;
  /** What it holds, under the form. */
  inside: { heading: string; items: Copy[] };
  /** What they get. /win has none: it's an application. */
  pack?: Pack;
  next: Next;
};

/** The /win closing date, shown under the form and in the rules. Write it as a sentence, e.g. "Closes Friday 30 January 2027 at 11:59pm UK time." */
export const WIN_CLOSES: Copy = todo("Closing date and time (UK time)");

/**
 * /win/rules. Each gap is a decision only Kwame can make. Have the finished rules checked before the competition
 * opens: this is a plain-English draft, not legal advice.
 */
export const winRules = {
  promoter: todo("Who runs it: your full name or business name, and a business address"),
  prize: todo("The prize: exactly what the winner gets (for example how many videos or which software), roughly what it's worth, and by when it's delivered"),
  winners: todo("How many winners"),
  judging: todo("How winners are picked: the criteria, and the judges. One judge must be independent of you and of the entrants, and their full name given on request"),
  told: todo("When and how winners are told, for example by email within 7 days of the closing date, and how long they have to reply"),
  announced: todo("How winners are announced, for example the business name on Instagram, with their permission"),
  series: todo("If the work is filmed for the challenge series: say so, and what winners agree to"),
};

const WAITLIST: Next = {
  kind: "waitlist",
  heading: "Want to go further?",
  text: "My courses open soon. Join the waitlist to hear first. The 18K Club is open, and it's free for now: 18kintelligence.com/club.",
  button: "Join the waitlist",
  done: "You're on the waitlist. I'll email you when doors open.",
};

const OPENS_HERE = "Fill this in and it opens here, with a copy sent to your inbox.";

export const funnels: Record<FunnelSlug, Funnel> = {
  growth: {
    slug: "growth",
    audience: "business",
    keyword: "GROWTH",
    title: "The growth playbook I use with brands",
    description: "Free for business owners. It opens straight away, and I'll email you a copy.",
    stamp: "Free playbook",
    h1: "The growth playbook I use with brands",
    lede: "Free for business owners. Fill this in and it opens here, with a copy sent to your inbox.",
    fields: "business",
    button: "Send me the playbook",
    inside: {
      heading: "What's in it",
      items: [todo("One line on what a business owner gets from the playbook"), todo("Three to five short points on what's inside")],
    },
    pack: {
      name: "the growth playbook",
      url: "",
      open: "Open the playbook",
      missing: todo("The playbook itself: a PDF, or a Notion or Google Drive link. It opens here and goes out in the email."),
      subject: "Your growth playbook",
    },
    next: {
      kind: "call",
      heading: "Want help putting it to work?",
      text: "Book a free 30-minute call. Tell me what your business does, and I'll tell you where I'd start.",
      button: "Book a free 30-min call",
    },
  },

  system: {
    slug: "system",
    audience: "learner",
    keyword: "SYSTEM",
    title: "The system I run my content and business on",
    description: "Free. It opens straight away, and I'll email you a copy.",
    stamp: "Free system",
    h1: "The system I run my content and business on",
    lede: OPENS_HERE,
    fields: "basic",
    button: "Send me the system",
    inside: { heading: "What's in it", items: [todo("What the system covers, in three to five short points")] },
    pack: {
      name: "the system",
      url: "",
      open: "Open the system",
      missing: todo("The system itself: a Notion template, a doc or a video link."),
      subject: "The system I run my content and business on",
    },
    next: WAITLIST,
  },

  edit: {
    slug: "edit",
    audience: "learner",
    keyword: "EDIT",
    title: "My editing style, broken down step by step",
    description: "Free. It opens straight away, and I'll email you a copy.",
    stamp: "Free breakdown",
    h1: "My editing style, broken down step by step",
    lede: OPENS_HERE,
    fields: "basic",
    button: "Send me the breakdown",
    inside: { heading: "What's in it", items: [todo("The steps the breakdown walks through")] },
    pack: {
      name: "the editing breakdown",
      url: "",
      open: "Open the breakdown",
      missing: todo("The breakdown itself: a video, PDF or Notion link."),
      after: "Try it on your next video and tag me @18kscales. I want to see it.",
      subject: "My editing style, broken down",
    },
    next: WAITLIST,
  },

  prompt: {
    slug: "prompt",
    audience: "learner",
    keyword: "PROMPT, PROMPTS",
    title: "My free prompt pack",
    description: "It opens straight away, and I'll email you a copy.",
    stamp: "Free prompts",
    h1: "My free prompt pack",
    lede: OPENS_HERE,
    fields: "basic",
    button: "Send me the prompts",
    inside: { heading: "What's in it", items: [todo("How many prompts there are, and what they're for")] },
    pack: {
      name: "the prompt pack",
      url: "",
      open: "Open the prompt pack",
      missing: todo("The prompt pack itself: a PDF, Notion or Google Doc link."),
      after: "Save it. You'll be using these every week.",
      subject: "Your free prompt pack",
    },
    next: WAITLIST,
  },

  learn: {
    slug: "learn",
    audience: "learner",
    keyword: "LEARN",
    title: "A free lesson from my course",
    description: "Watch it straight away, and I'll email you the link.",
    stamp: "Free lesson",
    h1: "A free lesson from my course",
    lede: "Fill this in and the lesson plays right here. I'll email you the link too.",
    fields: "basic",
    button: "Watch the lesson",
    inside: { heading: "About the lesson", items: [todo("Which course it's from, and what the lesson teaches")] },
    pack: {
      name: "the free lesson",
      url: "",
      video: "",
      open: "Watch the lesson",
      missing: todo("The lesson: a YouTube link (unlisted is fine) to play here, or a written lesson."),
      subject: "Your free lesson",
    },
    next: {
      kind: "waitlist",
      heading: "If it clicked, join the waitlist",
      text: "The course opens soon, and people on the waitlist hear first. The 18K Club is open, and it's free for now: 18kintelligence.com/club.",
      button: "Join the waitlist",
      done: "You're on the waitlist. I'll email you when doors open.",
    },
  },

  win: {
    slug: "win",
    audience: "business",
    keyword: "WIN",
    title: "Win a free video campaign or software build",
    description: "Apply for your business. UK businesses only, free to enter.",
    stamp: "Free to enter",
    h1: "Win a free video campaign or software build for your business",
    lede: "For UK businesses. Tell me about yours and what you need. It takes a few minutes.",
    fields: "application",
    button: "Send my application",
    inside: {
      heading: "How it works",
      items: [
        "It's free to apply, and you don't have to buy, follow or share anything.",
        winRules.prize,
        winRules.judging,
        WIN_CLOSES,
        winRules.series,
      ],
    },
    next: {
      kind: "link",
      heading: "What happens next",
      text: winRules.told,
      button: "Watch the challenge series",
      href: "https://instagram.com/18kscales",
      hrefTodo: todo("Where the challenge series lives. The button opens your Instagram for now."),
    },
  },

  // The pack is the free shot list PDF (18kintelligence/shot-list-pack on Kwame's Mac, the dark phone version).
  // Its words come from the pack itself. Rebuild the pack there and copy it over this file to update it.
  shotlist: {
    slug: "shotlist",
    audience: "learner",
    keyword: "SHOTLIST",
    title: "My free shot list pack",
    description: "The shots I use on client jobs. It opens straight away, and I'll email you a copy.",
    stamp: "Free pack",
    h1: "My free shot list pack",
    lede: OPENS_HERE,
    fields: "basic",
    button: "Send me the pack",
    inside: {
      heading: "What's in it",
      items: [
        "The shots I use on client jobs: what each one does to the viewer, and when to use it",
        "50 shots and tips, each with a picture, so you can see it before you film it",
        "A cheat sheet: pick the feeling, then the shot",
        "A real chauffeur job, shot by shot",
        "A blank shot list for your next shoot",
      ],
    },
    pack: {
      name: "the shot list pack",
      url: "/packs/shot-list-pack.pdf",
      open: "Open the shot list pack",
      missing: todo("The shot list pack PDF."),
      after: "Try a shot on your next video and tag me @18kscales. I want to see it.",
      subject: "Your shot list pack",
    },
    next: {
      kind: "link",
      heading: "Want the full video guide?",
      text: "This pack is the short version. In the full video guide, I explain and show you the shots and how they come out in a video.",
      button: "See the video guide",
      href: "/#shot-list-video-guide",
    },
  },
  // The pack is the free three-page AI roadmap (18kintelligence/roadmap-pack on Kwame's Mac, the dark phone version),
  // for the ROADMAP comment on his AI basics video. Rebuild it there and copy it over public/packs/ai-roadmap.pdf.
  roadmap: {
    slug: "roadmap",
    audience: "learner",
    keyword: "ROADMAP",
    title: "My free AI roadmap",
    description: "Everything you need to know to start building with AI, with how I use each part. It opens straight away, and I'll email you a copy.",
    stamp: "Free pack",
    h1: "My free AI roadmap",
    lede: OPENS_HERE,
    fields: "basic",
    button: "Send me the roadmap",
    inside: {
      heading: "What's in it",
      items: [
        "LLMs, skills, MCP servers, automation and agents, in the order to learn them",
        "What each one is in plain words, and how I use it",
        "Three steps to start, what to watch out for, and the tools with what they cost",
        "A simple plan for your first five weeks",
      ],
    },
    pack: {
      name: "the AI roadmap",
      url: "/packs/ai-roadmap.pdf",
      open: "Open the AI roadmap",
      missing: todo("The AI roadmap PDF."),
      after: "Pick one part and try it this week. Tag me @18kscales when you build something. I want to see it.",
      subject: "Your AI roadmap",
    },
    next: {
      kind: "link",
      heading: "Want to learn it properly?",
      text: "I'm making packs and videos that teach every part of this. Join the waitlist and you'll hear first.",
      button: "Join the waitlist",
      href: "/#join",
    },
  },
  // The pack is the $39 content stack (18kintelligence/content-pack on Kwame's Mac, the dark phone version), for the
  // CONTENT comment on his $39 video. Rebuild it there and copy it over public/packs/content-stack.pdf.
  content: {
    slug: "content",
    audience: "learner",
    keyword: "CONTENT",
    title: "The $39 content stack",
    description: "My free pack on the 13 tools from my video, with how to set each one up. It opens straight away, and I'll email you a copy.",
    stamp: "Free pack",
    h1: "The $39 content stack",
    lede: OPENS_HERE,
    fields: "basic",
    button: "Send me the stack",
    inside: {
      heading: "What's in it",
      items: [
        "All 13 tools, what each one does and what it costs",
        "How to set each one up with Claude, and what to watch out for",
        "Prompts to copy that take one video from idea to post",
      ],
    },
    pack: {
      name: "the $39 content stack",
      url: "/packs/content-stack.pdf",
      open: "Open the content stack",
      missing: todo("The $39 content stack PDF."),
      after: "Set up Claude Code first, then add one tool at a time. Tag me @18kscales when you post your first one. I want to see it.",
      subject: "Your $39 content stack",
    },
    next: {
      kind: "link",
      heading: "Want to learn it properly?",
      text: "I'm making packs and videos that teach every part of this. Join the waitlist and you'll hear first.",
      button: "Join the waitlist",
      href: "/#join",
    },
  },
  // The pack is the Claude Code starter kit (18kintelligence/setup-kit on Kwame's Mac, the dark phone version), for the
  // SETUP comment on his Claude Code video. Rebuild it there and copy it over
  // public/packs/claude-code-starter-kit.pdf. Not the Starter Kit at /kit, which is a different thing.
  setup: {
    slug: "setup",
    audience: "learner",
    keyword: "SETUP",
    title: "The Claude Code starter kit",
    description: "My free kit to get you set up with Claude Code. There's no code in it. It opens straight away, and I'll email you a copy.",
    stamp: "Free kit",
    h1: "The Claude Code starter kit",
    lede: OPENS_HERE,
    fields: "basic",
    button: "Send me the kit",
    inside: {
      heading: "What's in it",
      items: [
        "Which plan to start on, and what each one costs",
        "Six steps to get set up, with no code",
        "Five messages to copy that take you from an idea to your first demo",
        "How to teach it the way you like things, so you don't have to keep saying it",
        "Five jobs to start your own team: sales, marketing, creative, engineering and a chief of staff",
        "What to do when it goes wrong, and a plan for your first week",
      ],
    },
    pack: {
      name: "the Claude Code starter kit",
      url: "/packs/claude-code-starter-kit.pdf",
      open: "Open the starter kit",
      missing: todo("The Claude Code starter kit PDF."),
      after: "Start with pages 2 and 3 today. Tag me @18kscales when you've built something. I want to see it.",
      subject: "Your Claude Code starter kit",
    },
    next: {
      kind: "link",
      heading: "Want to build with other people?",
      text: "The 18K Club is a community of like-minded people with big goals, where I teach everything I know. It's free for now.",
      button: "See the 18K Club",
      href: "/club",
    },
  },
  // The pack is the app starter kit (18kintelligence/app-kit on Kwame's Mac, the dark phone version), for the APP
  // comment on "Launch an app in under 60 seconds". Rebuild it there and copy it over
  // public/packs/app-starter-kit.pdf. The prices and store rules in it were checked on 31 December 2026.
  app: {
    slug: "app",
    audience: "learner",
    keyword: "APP",
    title: "The app starter kit",
    description: "My free kit to help you build your first app. There's no code in it. It opens straight away, and I'll email you a copy.",
    stamp: "Free kit",
    h1: "The app starter kit",
    lede: OPENS_HERE,
    fields: "basic",
    button: "Send me the kit",
    inside: {
      heading: "What's in it",
      items: [
        "What everything costs, and what's free until you launch",
        "Four messages that turn your idea into a document Claude can build from",
        "What one page of that document looks like, from my own app",
        "Two ways to build it, and what to type",
        "How to set up log-ins and payments safely with Supabase and Stripe",
        "What Apple looks for before it lets you on the App Store",
        "How to get your first users, and a plan for your first two weeks",
      ],
    },
    pack: {
      name: "the app starter kit",
      url: "/packs/app-starter-kit.pdf",
      open: "Open the starter kit",
      missing: todo("The app starter kit PDF."),
      after: "Start with page 2 today. Tag me @18kscales when you've got it on your phone. I want to see it.",
      subject: "Your app starter kit",
    },
    next: {
      kind: "link",
      heading: "Want to build with other people?",
      text: "The 18K Club is a community of like-minded people with big goals, where I teach everything I know. It's free for now.",
      button: "See the 18K Club",
      href: "/club",
    },
  },
  // The pack is the app launch starter kit (18kintelligence/launch-kit on Kwame's Mac, the dark phone version), for the
  // LAUNCH comment on "What it costs to launch an app in 2027". Rebuild it there and copy it over
  // public/packs/app-launch-starter-kit.pdf. The prices, sizes and store rules in it were checked on 1 January 2027.
  launch: {
    slug: "launch",
    audience: "learner",
    keyword: "LAUNCH",
    title: "The app launch starter kit",
    description: "My free kit to help you launch your first app. There's no code in it. It opens straight away, and I'll email you a copy.",
    stamp: "Free kit",
    h1: "The app launch starter kit",
    lede: OPENS_HERE,
    fields: "basic",
    button: "Send me the kit",
    inside: {
      heading: "What's in it",
      items: [
        "What it all costs, line by line: $144 and a web address",
        "A six-week plan, and what to do on launch day",
        "Which accounts to open today, because Google can take weeks",
        "The four web pages you need, even for a phone app",
        "Messages to copy for GitHub, Supabase, Resend and Stripe",
        "What to put on your store page, and the exact picture sizes",
        "What Apple and Google ask for, and the message to send your 12 testers",
      ],
    },
    pack: {
      name: "the app launch starter kit",
      url: "/packs/app-launch-starter-kit.pdf",
      open: "Open the launch kit",
      missing: todo("The app launch starter kit PDF."),
      after: "Start with page 2 today. Tag me @18kscales when it's out. I want to see it.",
      subject: "Your app launch starter kit",
    },
    next: {
      kind: "link",
      heading: "Want to build with other people?",
      text: "The 18K Club is a community of like-minded people with big goals, where I teach everything I know. It's free for now.",
      button: "See the 18K Club",
      href: "/club",
    },
  },
};

export const WIN_NEEDS = { video: "Video marketing", software: "A software build", unsure: "Not sure yet" } as const;
export type WinNeed = keyof typeof WIN_NEEDS;

/**
 * Resend segments for the tags. An empty id is skipped, so sign-ups still work before the segments exist.
 * Learners who opt in also join the "18K Intelligence list" (RESEND_SEGMENT_ID). Business owners don't.
 */
export const SEGMENTS: { page: Record<FunnelSlug, string>; audience: Record<Funnel["audience"], string>; waitlist: string } = {
  page: { growth: "", system: "", edit: "", prompt: "", learn: "", win: "", shotlist: "", roadmap: "", content: "", setup: "", app: "", launch: "" },
  audience: { business: "", learner: "" },
  waitlist: "",
};

/**
 * Contact fields saved alongside `source`. Resend refuses a contact with a field it doesn't know, so a key
 * goes in here only once it exists in Resend (Audience, Properties).
 * The full set: business_name, instagram, website, utm_source, utm_medium, utm_campaign, utm_content, utm_term.
 */
export const CONTACT_FIELDS: readonly string[] = [];

/** Every gap on a page, as plain text, for the README and for checking before a keyword goes on. */
export function gaps(slug: FunnelSlug): string[] {
  const f = funnels[slug];
  const out = new Set<string>();
  const add = (c: Copy | undefined) => {
    if (isTodo(c)) out.add(c.todo);
  };
  f.inside.items.forEach(add);
  if (f.pack && !f.pack.url && !f.pack.video) add(f.pack.missing);
  if (f.next.kind === "link") {
    add(f.next.text);
    add(f.next.hrefTodo);
  }
  if (slug === "win") {
    add(WIN_CLOSES);
    Object.values(winRules).forEach(add);
  }
  return [...out];
}
