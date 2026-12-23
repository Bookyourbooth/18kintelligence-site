import { BookCard } from "@/components/book-card";
import { BookSheet } from "@/components/book-sheet";
import { BuyButton } from "@/components/buy-button";
import { CaptureForm } from "@/components/capture-form";
import { HeroMedia } from "@/components/hero-media";
import { KitLink } from "@/components/kit-link";
import { MobileBar } from "@/components/mobile-bar";
import { MobileMenu } from "@/components/mobile-menu";
import { ContactForm } from "@/components/contact-form";
import { CookieSettingsButton } from "@/components/cookie-consent";
import { Reels } from "@/components/reels";
import { Journey } from "@/components/journey";
import { OpenOnHash } from "@/components/open-on-hash";
import { club, showsPrice } from "@/club";
import { CURRENCY, dropPrice, formatMoney, formatPrice, journey, kitItems, site } from "@/content";
import { bookingSrc } from "@/lib/booking";
import { clubOffer, clubOpen, comingUp } from "@/lib/club";
import { accessUrl } from "@/lib/server";

/**
 * Rebuilt at most every 10 minutes, so a drop changes from pre-order to "out now" by itself on its release
 * day (site.drops dropsAt), and shows a Buy button once its access link is set in the environment.
 */
export const revalidate = 600;

/** "a, b and c" */
const listOf = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);

/**
 * Every booking link points at the Cal.com event itself, dark and tagged as booked from this site, so it works
 * without script and in a new tab; book-sheet opens it in the page.
 */
const CALL = { label: "Book a free call", href: bookingSrc() };
const ext = { target: "_blank", rel: "noopener noreferrer" } as const;

/** Beside the FAQ heading on wide screens: send a question on the site, or talk it through on a call. */
function FaqAsk({ className }: { className: string }) {
  return (
    <div className={className}>
      <p>Still got a question? Send it to me here and I&apos;ll reply by email, or ask me on a free call.</p>
      <a className="text-link" href="#ask">
        Send me a question
      </a>
      <a className="btn au" href={CALL.href} {...ext}>
        Book a free 30-min call
      </a>
    </div>
  );
}

export default async function Home() {
  const live = site.products.filter((p) => p.live);
  const clubIsOpen = clubOpen();
  const { amount: clubAmount, founding } = await clubOffer();
  const clubPrice = showsPrice() ? formatMoney(clubAmount, club.currency) : null;
  const sessions = comingUp();
  const coming = site.products.filter((p) => !p.live);
  const kitList = listOf(kitItems().map((k) => k.phrase));
  // Each drop: on pre-order before its day, then out (when there's an access link to send) or nearly ready.
  const drops = site.drops.map((d) => {
    const { amount, preorder } = dropPrice(d);
    return { ...d, amount, preorder, ready: preorder || Boolean(accessUrl(d.slug)) };
  });
  const guide = drops.find((d) => d.slug === "shot-list-video-guide");
  const [reach] = site.stats;
  // In page order, led by the Club while people can join it. The phone menu also lists the FAQ; the desktop nav leaves it out to stay short.
  const menu = [
    ...(clubIsOpen ? [{ label: "18K Club", href: "/club" }] : []),
    { label: "How I work", href: "#how" },
    ...(site.videos.length > 0 ? [{ label: "Work", href: "#work" }] : []),
    { label: "Packs", href: "#learn" },
    { label: "My story", href: "#about" },
    { label: "FAQ", href: "#faq" },
  ];
  const sections = menu.filter((l) => l.href !== "#faq");

  return (
    <>
      <a className="btn skip-link" href="#book">
        Skip to booking
      </a>
      <header className="nav gut">
        <div className="wrap nav-in">
          <a className="wordmark" href="#top">
            <b>18k</b>intelligence
          </a>
          <nav className="nav-links" aria-label="Main">
            {sections.map((l) => (
              <a key={l.href} href={l.href}>
                {l.label}
              </a>
            ))}
            <a className="btn nav-book" href={CALL.href} {...ext}>
              {CALL.label}
            </a>
            <MobileMenu links={menu} call={CALL} />
          </nav>
        </div>
      </header>

      <main id="top">
        {/* First screen: who it's for, what I do, and the call as a real control. */}
        <div className="gut hero-band">
          <div className="wrap hero">
            <div className="hero-copy">
              <h1>Learn the skills to grow a business</h1>
              <p className="hero-sub">
                <span className="k-face hs-face" aria-hidden="true"></span>
                I&apos;m Kwame, a growth operator. I build the systems with AI, make the content and run the sales and marketing that grows
                a business. <span className="hs-more">Now I&apos;m teaching you all of it, one pack and video at a time.</span>
              </p>
            </div>
            <div className="hero-book">
              {/* What most people come for right now, so it's the first thing to press. White, because gold is only for the call. */}
              {clubIsOpen && (
                <a className="club-row" href="/club">
                  <span>
                    <b>The 18K Club is open</b> <span className="cr-line">{clubPrice ? `Learn live with me for ${clubPrice} a month.` : "Learn live with me every month, free for now."}</span>
                  </span>
                  <span className="btn ink">Join</span>
                </a>
              )}
              <BookCard
                id="book"
                title="Book a free 30-minute call"
                line="Tell me where you want your business to go, or what you want to learn. I'll tell you where I'd start."
              >
                {/* Older links to the paid call (#consult) land here. */}
                <span id="consult" className="anchor" aria-hidden="true"></span>
              </BookCard>
              <p className="hero-learn">
                <KitLink className="text-link">Want to learn it yourself? Join the waitlist</KitLink>
              </p>
            </div>
            {/* Wide screens: the film beside the call. Phones: the film comes after it. */}
            <div className="hero-side">
              <HeroMedia />
            </div>
          </div>
        </div>

        {/* The Club in full: what it is, the price when it's shown, and the next dates. Joining happens on /club. */}
        {clubIsOpen && (
          <section id="club" className="gut" aria-labelledby="club-h">
            <div className="wrap club-band">
              <div className="cb-say">
                <h2 id="club-h">Learn it live with me in the 18K Club</h2>
                <p className="lede">Three live sessions a month, a London meetup, and a private group where I give you feedback on your work. {club.included}</p>
                {clubPrice ? (
                  <>
                    <p className="club-price">
                      <b>{clubPrice}</b> a month
                    </p>
                    <p className="cb-terms">
                      {founding
                        ? `That's the price for the first ${club.foundingPlaces} members, and it stays ${clubPrice} for as long as you're in. After that it's ${formatMoney(club.standardPrice, club.currency)}.`
                        : "Your price stays the same for as long as you're a member."}
                    </p>
                  </>
                ) : (
                  <p className="cb-terms">
                    {club.freeNote} {club.feeNote}
                  </p>
                )}
                <a className="btn ink" href="/club">
                  Join the Club
                </a>
              </div>
              {sessions.length > 0 && (
                <div className="cb-next">
                  <h3>Coming up</h3>
                  <ul>
                    {sessions.map((s) => (
                      <li key={s.when}>
                        <span>{s.when}</span>
                        <b>{s.title}</b>
                        <span>
                          {s.kind}. {s.where}.
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </section>
        )}

        <section id="how" className="gut band-raise" aria-labelledby="how-h">
          <div className="wrap how">
            <div className="how-intro">
                <h2 id="how-h">One person, from the plan to the work going live</h2>
                <p className="lede">
                  I picked up a camera in 2024 because the videographers I hired couldn&apos;t put what was in my head on screen. Two years
                  later I learned to build with AI, after nearly three years of paying a developer for my first app. Now I do either or both
                  for business owners, whatever they need, and teach them to anyone who wants to learn.
                </p>
                <a className="text-link" href="#about">
                  Read the whole story
                </a>
            </div>
            <div className="how-body">
              <div className="how-who">
                <h3>Who it&apos;s for</h3>
                <p>Business owners who want to scale.</p>
                <p>
                  People who want to learn the skills and systems I teach: sales, marketing, funnels, filmmaking, editing, content and
                  building with AI.
                </p>
              </div>
            </div>
            {/* After who it's for in the HTML and on screen: phones read it last, wide screens show it under who it's for. */}
            <div className="how-ask">
              <p className="face">
                <span className="k-face" aria-hidden="true"></span>
                <span>You&apos;ll speak to me, Kwame. I&apos;m the person who&apos;d do the work.</span>
              </p>
              <a className="btn au" href={CALL.href} {...ext}>
                Book a free 30-min call
              </a>
            </div>
          </div>
        </section>

        {site.videos.length > 0 && (
          <section id="work" className="gut" aria-labelledby="work-h">
            <div className="wrap">
              <div className="proof-top">
                <div className="sec-head">
                  <h2 id="work-h">I do it for my own business first</h2>
                  <p className="lede">
                    Real posts from @18kscales, and bybhub.io, the studio booking platform I rebuilt with AI. I use the same process on
                    client work.
                  </p>
                </div>
                {reach && (
                  <p className="figure">
                    <b>{reach.value}</b>
                    <span>{reach.label}</span>
                    <a className="text-link" href={reach.proof} target="_blank" rel="noopener noreferrer">
                      See the Insights screenshot
                    </a>
                  </p>
                )}
              </div>
              <Reels videos={site.videos} />
              <a className="build-card" href="https://bybhub.io" target="_blank" rel="noopener noreferrer">
                <span className="bc-pic">
                  <img src="/work/hero-site.jpg" width={960} height={600} alt="" loading="lazy" />
                </span>
                <span className="bc-copy">
                                    <b>bybhub.io, built with AI</b>
                  <span>
                    A platform for booking creative studios. The first version took nearly three years with a developer. I rebuilt it with AI in
                    a few months.
                  </span>
                  <span className="text-link">Visit bybhub.io</span>
                </span>
              </a>
              <div className="sec-foot">
                <p>
                  New videos every week.{" "}
                  <a className="text-link" href={site.instagram} target="_blank" rel="noopener noreferrer">
                    Follow @18kscales
                  </a>
                </p>
                <a className="btn au" href={CALL.href} {...ext}>
                  Book a free 30-min call
                </a>
              </div>
            </div>
          </section>
        )}

        {site.testimonials.length > 0 && (
          <section className="gut" aria-labelledby="q-h">
            <div className="wrap">
              <div className="sec-head">
                <h2 id="q-h">What people say</h2>
              </div>
              <div className="quotes">
                {site.testimonials.map((t) => (
                  <figure className="quote" key={t.name}>
                    <blockquote>“{t.quote}”</blockquote>
                    <figcaption className="who">
                      <span className="avatar" aria-hidden="true">
                        {t.name.charAt(0)}
                      </span>
                      <span>
                        <b>{t.name}</b>
                        <small>{t.role}</small>
                      </span>
                    </figcaption>
                  </figure>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* The second path: people who want to learn it rather than hire it. No gold here. */}
        <section id="learn" className="gut" aria-labelledby="learn-h">
          <div className="wrap">
            <div className="sec-head">
              <h2 id="learn-h">Learn to do it yourself</h2>
              <p className="lede">
                I&apos;m teaching every skill I use: building websites, apps and automations with AI, filmmaking, content creation and
                editing, marketing, sales, funnels and digital ads. Start with the free Starter Kit.
              </p>
            </div>

            {live.length > 0 && (
              <div id="products" className="products">
                {live.map((p) => (
                  <article className="product" id={p.slug} key={p.slug}>
                    <div className="cover">
                      {p.flagship && (
                        <span className="hallmark">
                          <span>750</span>
                          <span>Flagship</span>
                        </span>
                      )}
                      <b>
                        {p.cover[0]} <em>{p.cover[1]}</em>
                      </b>
                      <span className="kind">{[p.kind, ...p.meta].join(", ")}</span>
                    </div>
                    <div className="product-body">
                      <p>{p.summary}</p>
                      <ul className="ticks">
                        {p.points.map((pt) => (
                          <li key={pt}>{pt}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="price-row">
                      <span className="price">{formatPrice(p.price)}</span>
                      <BuyButton slug={p.slug} name={p.name} value={p.price / 100} currency={CURRENCY} />
                    </div>
                  </article>
                ))}
              </div>
            )}

            <div className="learn">
              <div className="learn-kit">
                <div className="lk-head">
                  <h3>Creator-Builder Starter Kit</h3>
                  <span className="hallmark" aria-label="Hallmark: 750, free">
                    <span>750</span>
                    <span>Free</span>
                  </span>
                </div>
                <p>
                  {kitList.charAt(0).toUpperCase() + kitList.slice(1)}. One page you can bookmark, and I add to it as I go.
                </p>
                <CaptureForm
                  formId="join"
                  id="learn-email"
                  source="waitlist"
                  label="Join the waitlist. You'll hear first when each pack drops, and get my free Starter Kit today."
                  button="Join the waitlist"
                  note={
                    <>
                      Plus my free newsletter, one email a week. Unsubscribe anytime. <a href="/privacy">Privacy</a>
                    </>
                  }
                />
              </div>
              <div id="next" className="learn-next">
                <div className="ln-head">
                  <h3>Packs and videos on the way</h3>
                  <p>
                    {clubIsOpen ? "The 18K Club is open now. " : coming.length > 0 ? "Packs, videos and a members' club. " : "A members' club. "}Join the
                    waitlist to hear first when each {clubIsOpen ? "pack and video" : "one"} drops.
                  </p>
                </div>
                {/* Each pack is one closed row: its name and where it stands; tap it to read what it is (and, for the guide, to pre-order). */}
                <ul className="ln-list">
                  <li id="community">
                    <details className="pack">
                      <summary>
                        <span className="pack-name">
                          <b>The 18K Club</b>
                        </span>
                        <span className={clubIsOpen ? "pack-status on" : "pack-status"}>{clubIsOpen ? "Open now" : "Coming soon"}</span>
                      </summary>
                      <div className="pack-body">
                        <span className="kind">Community</span>
                        <p>Three live sessions a month, a London meetup, and a private group for feedback on your work. {club.included}</p>
                        {clubIsOpen && !clubPrice && (
                          <p>
                            {club.freeNote} {club.feeNote}
                          </p>
                        )}
                        <p>
                          <a href="/club">{clubIsOpen ? "See the Club and join" : "See what's in the Club"}</a>
                        </p>
                      </div>
                    </details>
                  </li>
                  {drops.map((d) => (
                    <li id={d.slug} key={d.slug}>
                      <details className="pack">
                        <summary>
                          <span className="pack-name">
                            <b>{d.name}</b>
                          </span>
                          <span className={d.ready ? "pack-status on" : "pack-status"}>
                            {d.preorder ? `Pre-order ${formatMoney(d.amount, d.currency)}` : d.ready ? "Out now" : "Nearly ready"}
                          </span>
                        </summary>
                        <div className="pack-body">
                          <span className="kind">
                            {d.kind}, {d.preorder ? d.when : d.ready ? "Out now" : "Nearly ready"}
                          </span>
                          <p>{d.summary}</p>
                          {d.preorder ? (
                            <p className="drop-offer">
                              <b>{formatMoney(d.preorderPrice, d.currency)}</b> to pre-order. That&apos;s a special discounted price. It goes up to{" "}
                              {formatMoney(d.fullPrice, d.currency)} on the day it drops.
                            </p>
                          ) : d.ready ? (
                            <p className="drop-offer">
                              <b>{formatMoney(d.amount, d.currency)}</b>. Your access link comes by email straight after you pay.
                            </p>
                          ) : (
                            <p className="drop-offer">Join the waitlist and I&apos;ll email you the moment it&apos;s ready.</p>
                          )}
                          {d.ready && (
                            <div className="drop-buy">
                              <BuyButton
                                slug={d.slug}
                                name={d.name}
                                value={d.amount / 100}
                                currency={d.currency}
                                label={`${d.preorder ? "Pre-order" : "Buy"} for ${formatMoney(d.amount, d.currency)}`}
                              />
                              <small>
                                {d.preorder ? `Pay by card through Stripe. I'll email it to you on ${d.day}, and you can get a full refund until then.` : "Pay by card through Stripe."}{" "}
                                <a href="/refunds">Refunds</a>
                              </small>
                            </div>
                          )}
                        </div>
                      </details>
                    </li>
                  ))}
                  {coming.map((p) => (
                    <li id={p.slug} key={p.slug}>
                      <details className="pack">
                        <summary>
                          <span className="pack-name">
                            <b>{p.name}</b>
                            {p.flagship && (
                              <span className="hallmark">
                                <span>750</span>
                                <span>Flagship</span>
                              </span>
                            )}
                          </span>
                          <span className="pack-status">Coming soon</span>
                        </summary>
                        <div className="pack-body">
                          <span className="kind">{[p.kind, ...p.meta].join(", ")}</span>
                          <p>{p.summary}</p>
                        </div>
                      </details>
                    </li>
                  ))}
                </ul>
                <CaptureForm
                  id="early-email"
                  source="waitlist"
                  label="Join the waitlist to hear first when each one drops."
                  button="Join the waitlist"
                  note="Plus my free newsletter, one email a week. Unsubscribe anytime."
                />
              </div>
            </div>
          </div>
        </section>

        <section id="about" className="gut" aria-labelledby="ab-h">
          <div className="wrap">
            <div className="story-intro">
              <div className="sec-head">
                <h2 id="ab-h">How I became a growth operator</h2>
                <p className="lede">
                  Five years, two versions of the same app and more than £70,000. Here&apos;s how it happened, and the skill each part taught
                  me.
                </p>
              </div>
              <a className="btn quiet" href="#close">
                Skip the story
              </a>
            </div>
            <Journey steps={journey} />
          </div>
        </section>

        <section id="faq" className="gut band-raise" aria-labelledby="faq-h">
          <div className="wrap faq-wrap">
            <div className="sec-head">
              <h2 id="faq-h">Before you book</h2>
              <FaqAsk className="faq-ask wide-only" />
            </div>
            <div className="faq">
              <h3>The call and working together</h3>
              <details>
                <summary>Is the call really free?</summary>
                <p>Yes. It&apos;s 30 minutes with me on Google Meet. There&apos;s nothing to pay, and you don&apos;t need a card to book.</p>
              </details>
              <details>
                <summary>What happens on the call?</summary>
                <p>
                  If you run a business, tell me about it, who your customers are and what you want more of. I&apos;ll tell you what I&apos;d do
                  first and why. If you want to learn, tell me which skills and how often, and I&apos;ll tell you the best way to learn them with
                  me.
                </p>
              </details>
              <details>
                <summary>Will you try to sell me something?</summary>
                <p>
                  If I think I can help, I&apos;ll tell you how working together would look. If I can&apos;t, I&apos;ll say so. You don&apos;t
                  need to decide anything on the call.
                </p>
              </details>
              <details>
                <summary>How much does it cost to work with you?</summary>
                <p>
                  It depends on what you need. Some clients need marketing, some only need software built, like a website, an app, a system or
                  an automation, and some need both. If we&apos;re a fit, I tell you what it costs before you agree to
                  anything.
                </p>
              </details>
              <details>
                <summary>Do I need to prepare anything?</summary>
                <p>
                  Come knowing what you want to achieve or learn, and the problems you&apos;re facing right now. If you have a website or
                  social accounts, have the links to hand too.
                </p>
              </details>
              <details>
                <summary>Can I move or cancel the call?</summary>
                <p>Yes. Your confirmation email from Cal.com has links to reschedule or cancel.</p>
              </details>
              <details>
                <summary>Where are you based?</summary>
                <p>London. I can plan, build and report for a business anywhere. For filming, tell me where you are on the call.</p>
              </details>
              <details>
                <summary>How do you use AI?</summary>
                <p>
                  I build websites, apps, booking systems, business systems and automations with Claude Code. For video I film everything
                  myself, and use AI tools like Higgsfield and ElevenLabs where they help.
                </p>
              </details>
              <h3>Learning with me</h3>
              <details>
                <summary>I want to learn this myself. Where do I start?</summary>
                <p>
                  You can learn with me one to one, in my 18K Club community, where I&apos;ll teach in groups, or through my packs.{" "}
                  {clubIsOpen && !clubPrice
                    ? "The Club is free for now, with a monthly fee later, and members get all my courses and packs for free. You can buy some packs on their own too. "
                    : "They're all paid. "}
                  One to one is {club.oneToOne.calls} a month with me, on what you&apos;re working on. Book a free call and
                  I&apos;ll give you the price.{" "}
                  {guide?.preorder ? `The first pack drops on ${guide.day}. ` : ""}
                  {clubIsOpen ? (
                    <>
                      The Club is open now: <a href="/club">see what you get and join</a>.
                    </>
                  ) : (
                    "The Club is on the way, so join the waitlist to hear first."
                  )}
                </p>
              </details>
              {guide && (
                <details>
                  {guide.preorder ? (
                    <>
                      <summary>How does the pre-order work?</summary>
                      <p>
                        Press Pre-order and pay {formatMoney(guide.preorderPrice, guide.currency)} by card, securely through Stripe. The shot
                        list video guide drops on {guide.day} and I&apos;ll email it to you that day. From then on it&apos;s{" "}
                        {formatMoney(guide.fullPrice, guide.currency)}. Got a question first? Send it to me below, and we can talk it through by
                        email or on a call.
                      </p>
                    </>
                  ) : (
                    <>
                      <summary>How do I get the shot list video guide?</summary>
                      <p>
                        {guide.ready
                          ? `Press Buy and pay ${formatMoney(guide.amount, guide.currency)} by card, securely through Stripe. Your access link comes by email straight away.`
                          : "It's nearly ready. Join the waitlist and I'll email you the moment it is."}{" "}
                        Got a question first? Send it to me below, and we can talk it through by email or on a call.
                      </p>
                    </>
                  )}
                </details>
              )}
              {guide && (
                <details>
                  <summary>Can I get a refund?</summary>
                  <p>
                    {guide.preorder
                      ? `Yes, in full, any time before it drops on ${guide.day}. Just reply to your confirmation email. Once you have the video it's yours to keep, so there are no refunds after that, unless it doesn't work and I can't fix it.`
                      : "Once you have the video it's yours to keep, so there are no refunds, unless it doesn't work and I can't fix it."}{" "}
                    <a href="/refunds">Read the refund policy</a>.
                  </p>
                </details>
              )}
              {live.length > 0 && (
                <>
                  <details>
                    <summary>Do I need experience?</summary>
                    <p>No. Each pack and video starts from the basics and builds up to the workflows I use on client work.</p>
                  </details>
                  <details>
                    <summary>How long do I have access?</summary>
                    <p>For life, including future updates to what you bought.</p>
                  </details>
                  <details>
                    <summary>How do I get my pack after paying?</summary>
                    <p>Straight after checkout you get an email with your access link. Keep it: it&apos;s yours for life.</p>
                  </details>
                </>
              )}
              <h3 id="ask-h">Ask me something else</h3>
              <ContactForm id="ask" />
            </div>
            <div className="faq-ask narrow-only">
              <p>Rather talk it through?</p>
              <a className="btn au" href={CALL.href} {...ext}>
                Book a free 30-min call
              </a>
            </div>
          </div>
        </section>

        <section className="gut close-band" aria-labelledby="close-h">
          <div className="wrap close">
            <h2 id="close-h">Start with a free 30-minute call</h2>
            <p className="lede">Pick a time that suits you, whether you want to grow your business or learn the skills yourself.</p>
            <BookCard id="close" className="book-band" chips={false} labelledBy="close-h" />
          </div>
        </section>
      </main>

      <footer className="gut">
        <div className="wrap">
          <div className="foot-top">
            <div className="foot-about">
              <span className="hallmark" aria-label="Hallmark: 750, 18 karat">
                <span>750</span>
                <span>18K</span>
              </span>
              <p>Growth operator. I teach every skill I use, one pack and video at a time.</p>
            </div>
            <CaptureForm
              id="ft-email"
              source="kit"
              label="Not ready for a call? Get the free Starter Kit"
              button="Send me the kit"
              note={
                <>
                  Plus one email a week. Unsubscribe anytime. <a href="/privacy">Privacy</a>
                </>
              }
            />
          </div>
          <div className="foot-bot">
            <div className="socials">
              <a href={CALL.href} {...ext}>
                {CALL.label}
              </a>
              {site.socials.map((s) => (
                <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer">
                  {s.label}
                </a>
              ))}
              {site.email && <a href={`mailto:${site.email}`}>{site.email}</a>}
            </div>
            <span>
              © {new Date().getFullYear()} 18K Intelligence · Run by Kwame Afrifah-Owusu · <a href="/privacy">Privacy</a> ·{" "}
              <a href="/refunds">Refunds</a>
              <CookieSettingsButton before=" · ">Cookie settings</CookieSettingsButton>
            </span>
          </div>
          {/* The name closes the page. */}
          <a className="wordmark foot-mark" href="#top">
            <b>18k</b>intelligence
          </a>
        </div>
      </footer>

      <BookSheet />
      <OpenOnHash />
      <MobileBar />
    </>
  );
}
