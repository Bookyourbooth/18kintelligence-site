import type { Metadata } from "next";
import { BookSheet } from "@/components/book-sheet";
import { CookieSettingsButton } from "@/components/cookie-consent";
import { FunnelForm, type NextStep } from "@/components/funnel-form";
import { CopyText, Gap } from "@/components/gap";
import { WIN_CLOSES, WIN_NEEDS, funnels, type FunnelSlug } from "@/funnels";
import { bookingSrc } from "@/lib/booking";

/** Tab title and the link preview in the DM. Kept out of search: these pages are for people who asked for them. */
export function funnelMetadata(slug: FunnelSlug): Metadata {
  const f = funnels[slug];
  return {
    title: f.title,
    description: f.description,
    alternates: { canonical: `/${slug}` },
    robots: { index: false, follow: true },
    openGraph: { title: f.title, description: f.description, url: `/${slug}`, siteName: "18K Intelligence", type: "website" },
    twitter: { card: "summary", title: f.title, description: f.description },
  };
}

const DONE: Record<FunnelSlug, string> = {
  growth: "Here's your playbook",
  system: "Here's the system",
  edit: "Here's the breakdown",
  prompt: "Here's the prompt pack",
  learn: "Here's your lesson",
  win: "Application sent",
  shotlist: "Here's the shot list pack",
  roadmap: "Here's the AI roadmap",
  content: "Here's the content stack",
  setup: "Here's the starter kit",
  app: "Here's the app starter kit",
  launch: "Here's the app launch starter kit",
};

const WHO = {
  business:
    "I'm Kwame, a growth operator for business owners. I plan the marketing and carry it out myself: I build websites, apps, systems and automations with AI, and film the content when a business needs it.",
  learner: "I'm Kwame. I teach what I use on client work: filmmaking, editing, marketing strategy and building with AI.",
};

/**
 * An Instagram DM page. Phone first: the promise from the DM, then the form, on the first screen. What it holds
 * and who I am come after. Nothing above the form but the hallmark, the headline and one line.
 */
export function FunnelPage({ slug }: { slug: FunnelSlug }) {
  const f = funnels[slug];
  const n = f.next;
  const next: NextStep =
    n.kind === "call"
      ? { kind: "call", heading: n.heading, text: n.text, button: n.button, href: bookingSrc("", `/${slug}`) }
      : n.kind === "waitlist"
        ? { kind: "waitlist", heading: n.heading, text: n.text, button: n.button, done: n.done }
        : {
            kind: "link",
            heading: n.heading,
            text: <CopyText c={n.text} />,
            button: n.button,
            href: n.href,
            note: n.hrefTodo && <Gap>{n.hrefTodo.todo}</Gap>,
          };
  const privacy = <a href="/privacy">Privacy</a>;
  const note =
    f.fields === "application" ? (
      <>
        <CopyText c={WIN_CLOSES} /> UK businesses only. Free to enter, no purchase necessary. By applying you agree to the{" "}
        <a href="/win/rules">rules</a>. {privacy}
      </>
    ) : f.audience === "business" ? (
      <>I&apos;ll also send the odd email about growing a business. Unsubscribe anytime. {privacy}</>
    ) : (
      <>Plus my weekly email, with news of my courses and the 18K Club. Unsubscribe anytime. {privacy}</>
    );

  return (
    <>
      <div className="fn gut">
        <header className="fn-top">
          <a className="wordmark" href="/">
            <b>18k</b>intelligence
          </a>
        </header>

        <main className="fn-main">
          <section className="fn-hero" aria-labelledby="fn-h">
            <span className="hallmark" aria-label={`Hallmark: 750, ${f.stamp.toLowerCase()}`}>
              <span>750</span>
              <span>{f.stamp.toUpperCase()}</span>
            </span>
            <h1 id="fn-h">{f.h1}</h1>
            <p className="lede">{f.lede}</p>
            <FunnelForm
              page={slug}
              fields={f.fields}
              button={f.button}
              note={note}
              needs={f.fields === "application" ? Object.entries(WIN_NEEDS) : undefined}
              heading={DONE[slug]}
              pack={f.pack && { name: f.pack.name, open: f.pack.open, after: f.pack.after, missing: <Gap>{f.pack.missing.todo}</Gap> }}
              next={next}
            />
          </section>

          <section className="fn-inside" aria-labelledby="fn-in">
            <h2 id="fn-in">{f.inside.heading}</h2>
            <ul className="ticks">
              {f.inside.items.map((c, i) => (
                <li key={i}>
                  <CopyText c={c} />
                </li>
              ))}
            </ul>
            {slug === "win" && (
              <p>
                <a href="/win/rules">Read the full rules</a>
              </p>
            )}
          </section>

          <aside className="fn-me">
            <span className="k-face" aria-hidden="true"></span>
            <p>
              {WHO[f.audience]} <a href="/">More about me</a>
            </p>
          </aside>
        </main>

        <footer className="fn-foot">
          <span>© {new Date().getFullYear()} 18K Intelligence</span>
          {slug === "win" && <a href="/win/rules">Rules</a>}
          <a href="/privacy">Privacy</a>
          <CookieSettingsButton>Cookie settings</CookieSettingsButton>
          {slug === "win" && <span className="fn-ig">This promotion is not sponsored, endorsed or administered by Instagram.</span>}
        </footer>
      </div>
      {n.kind === "call" && <BookSheet />}
    </>
  );
}
