import type { Metadata } from "next";
import { club, showsPrice } from "@/club";
import { BookSheet } from "@/components/book-sheet";
import { BuyButton } from "@/components/buy-button";
import { CaptureForm } from "@/components/capture-form";
import { CookieSettingsButton } from "@/components/cookie-consent";
import { formatMoney } from "@/content";
import { bookingSrc } from "@/lib/booking";
import { clubOffer, clubTakesCards, comingUp } from "@/lib/club";

const description =
  "Learn to build with AI, film, edit, market and sell with Kwame: three live sessions a month, a London meetup, a private group for feedback on your work, and all his courses and packs for free.";

export const metadata: Metadata = {
  title: "The 18K Club",
  description,
  openGraph: { title: "The 18K Club", description, type: "website" },
};

/** Places left and past sessions are worked out again every 10 minutes. */
export const revalidate = 600;

const money = (pence: number) => formatMoney(pence, club.currency);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** What Kwame needs to match a sign-up to a request in the Telegram group, and to know who sent them. */
const JOIN_FIELDS = [
  {
    name: "telegram",
    label: "Your name on Telegram",
    hint: "Your name or @username, so I know it's you when you ask to join the group.",
    error: "Add your name on Telegram, so I know it's you.",
  },
  { name: "invitedBy", label: "Who invited you? (optional)" },
];

export default async function Club() {
  const cards = clubTakesCards();
  const offer = await clubOffer();
  const [main] = club.plans;
  const sessions = comingUp();

  return (
    <div className="gut">
      <div className="wrap club">
        <header className="fn-top">
          <a className="wordmark" href="/">
            <b>18k</b>intelligence
          </a>
        </header>

        <main>
          <section className="club-hero" aria-labelledby="club-h">
            <div className="club-say">
              <h1 id="club-h">The 18K Club</h1>
              <p className="lede">Learn to build with AI, film, edit, market and sell with me, live, every month. {club.included}</p>
              <div className="club-offer" id="join">
                {showsPrice() ? (
                  <>
                    <p className="club-price">
                      <b>{money(offer.amount)}</b> a month
                    </p>
                    <p>
                      {offer.founding
                        ? `That's the price for the first ${club.foundingPlaces} members, and it stays ${money(offer.amount)} for as long as you're in. After that it's ${money(club.standardPrice)}.`
                        : "Your price stays the same for as long as you're a member."}
                    </p>
                  </>
                ) : (
                  <>
                    <p className="club-price">
                      <b>Free</b> for now
                    </p>
                    <p>{club.feeNote}</p>
                  </>
                )}
                {cards ? (
                  <>
                    <div className="club-buy">
                      <BuyButton slug={main.slug} name={main.name} value={offer.amount / 100} currency={club.currency} label={`Join for ${money(offer.amount)} a month`} />
                    </div>
                    <small>
                      Cancel online any time. Full refund within {club.refundDays} days. <a href="/club/terms">Terms</a>
                    </small>
                  </>
                ) : (
                  <CaptureForm
                    id="club-email"
                    source={club.payments ? "waitlist" : "club"}
                    label={club.payments ? "It opens soon. Join the waitlist and you'll get the link first." : "Ask to join. I check everyone myself before I let them in."}
                    button={club.payments ? "Join the waitlist" : "Ask to join"}
                    extras={club.payments ? undefined : JOIN_FIELDS}
                    note={
                      <>
                        Plus my free newsletter, one email a week. Unsubscribe anytime. <a href="/privacy">Privacy</a>
                      </>
                    }
                  />
                )}
              </div>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="club-photo" src="/journey/ch09.jpg" width={1280} height={800} alt="Kwame on a hillside at dusk with a laptop in his hand and city lights behind him" />
          </section>

          <section aria-labelledby="club-get">
            <h2 id="club-get">What you get every month</h2>
            <dl className="club-list">
              <div>
                <dt>A seminar</dt>
                <dd>I teach one skill from start to finish, then take your questions.</dd>
              </div>
              <div>
                <dt>A live build</dt>
                <dd>I make something on screen and you make yours alongside me.</dd>
              </div>
              <div>
                <dt>A feedback night</dt>
                <dd>Bring your website, app, video or page and I tell you what I&apos;d change first.</dd>
              </div>
              <div>
                <dt>A London meetup</dt>
                <dd>Meet me and the other members in person.</dd>
              </div>
              <div>
                <dt>The private group</dt>
                <dd>It&apos;s on Telegram. Ask questions, share wins and post your work. I give feedback in there every Tuesday and Friday, and every online session&apos;s recording goes in there too.</dd>
              </div>
              <div>
                <dt>All my courses and packs, free</dt>
                <dd>
                  You get every one as a member, including the ones I sell. New packs come to you before they go on the site, and the courses
                  come out {club.coursesWhen}.
                </dd>
              </div>
            </dl>
          </section>

          {sessions.length > 0 && (
            <section aria-labelledby="club-next">
              <h2 id="club-next">Coming up</h2>
              <ul className="club-dates">
                {sessions.map((s) => (
                  <li key={s.when}>
                    <p className="when">
                      {s.when}
                      <span>
                        {s.kind}. {s.where}.
                      </span>
                    </p>
                    <div>
                      <h3>{s.title}</h3>
                      <p>{s.text}</p>
                      <p>
                        <b>Bring:</b> {s.bring}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
              <p className="club-note">All times are UK time. I record the online ones, so you can catch up if you miss one.</p>
            </section>
          )}

          <section aria-labelledby="club-plan">
            <h2 id="club-plan">What we cover first</h2>
            <dl className="club-list three">
              {club.months.map((m) => (
                <div key={m.month}>
                  <dt>
                    {m.month}: {m.topic.charAt(0).toLowerCase() + m.topic.slice(1)}
                  </dt>
                  <dd>{m.text}</dd>
                </div>
              ))}
            </dl>
          </section>

          {/* Gold, because this button is the free call. */}
          <section id="more" aria-labelledby="club-more">
            <h2 id="club-more">More ways to learn with me</h2>
            <div className="club-more">
              <div id="one-to-one">
                <h3>One to one</h3>
                <p>
                  {cap(club.oneToOne.calls)} a month with me, just on what you&apos;re working on, plus everything in the Club. I take{" "}
                  {club.oneToOne.places} people at a time.
                </p>
                <p>It&apos;s paid. Book a free call first and tell me what you want to do. If it&apos;s right for you, I&apos;ll give you the price there.</p>
                <a className="btn au" href={bookingSrc(club.oneToOne.focus, "/club")} target="_blank" rel="noopener noreferrer" data-booked-from="/club" data-focus={club.oneToOne.focus}>
                  Book a free call
                </a>
              </div>
              <div id="courses">
                <h3>My courses</h3>
                <p>They come out {club.coursesWhen}, and Club members get them all for free. Join the Club and I&apos;ll email you as soon as they&apos;re ready.</p>
                <a className="btn ink" href="#join">
                  Join the Club
                </a>
              </div>
            </div>
          </section>

          <section aria-labelledby="club-faq">
            <h2 id="club-faq">Before you join</h2>
            <div className="faq club-faq">
              <details>
                <summary>I&apos;m a complete beginner. Is it for me?</summary>
                <p>Yes. You don&apos;t need to have written code or edited a video before. You&apos;ll want a laptop for the build sessions, and your phone is fine for filming.</p>
              </details>
              <details>
                <summary>Do I need to pay for any tools?</summary>
                <p>For building with AI I use Claude Code, which needs a paid Claude plan. You can watch the first build and decide after. You don&apos;t have to buy anything else to take part.</p>
              </details>
              <details>
                <summary>What if I can&apos;t make a session?</summary>
                <p>I record the online ones and post them in the group, so you can catch up and ask me questions there.</p>
              </details>
              <details>
                <summary>I don&apos;t live in London. Is it still worth it?</summary>
                <p>Everything except the monthly meetup is online: the three live sessions, the recordings, the group and my feedback.</p>
              </details>
              {!club.payments && (
                <details>
                  <summary>{showsPrice() ? "How do I pay?" : "Is it free?"}</summary>
                  <p>
                    {showsPrice()
                      ? "Not on this page. I'll message you about payment myself once you've joined."
                      : `Yes, for now. ${club.feeNote} When I do, I'll message you about how to pay, and you can leave if you'd rather not. Nothing gets charged without you paying it.`}
                  </p>
                </details>
              )}
              <details>
                <summary>How does one to one work?</summary>
                <p>
                  Book a free 30-minute call and tell me what you&apos;re working on. If it&apos;s right for both of us, I send you a payment link and we pick your two
                  calls for the month. You pay a month at a time and you can stop whenever you like.
                </p>
              </details>
              <details>
                <summary>Can I invite someone?</summary>
                <p>Yes. Send them this page. I check everyone myself before they join, so an invite doesn&apos;t guarantee a place.</p>
              </details>
              <details id="cancel">
                <summary>How do I cancel?</summary>
                {club.payments ? (
                  <p>
                    <a href="/club/manage">Go to your membership page</a>, sign in with your email and press cancel. You keep access until the
                    end of the month you&apos;ve paid for. If you get stuck, reply to your welcome email and I&apos;ll do it for you.
                  </p>
                ) : (
                  <p>Message me privately on Telegram, or reply to any email from me. There&apos;s no notice period. If you&apos;ve paid for the month, you keep access until it ends.</p>
                )}
              </details>
              <details>
                <summary>What if it isn&apos;t for me?</summary>
                <p>{showsPrice() ? "Reply" : "It's free for now, so you can leave whenever you like. Once there's a fee, reply"} to your welcome email within {club.refundDays} days of {club.payments ? "joining" : "your first payment"} and I&apos;ll refund you in full. You don&apos;t need to give a reason.</p>
              </details>
              <details>
                <summary>Will I make money from this?</summary>
                <p>I can show you the right tools and systems to make money and scale. Ultimately it comes down to you, though. You have to be committed and consistent, put in the work and follow my teaching to make it work.</p>
              </details>
            </div>
          </section>
        </main>

        <footer className="fn-foot">
          <span>© {new Date().getFullYear()} 18K Intelligence · Run by Kwame Afrifah-Owusu</span>
          <a href="/club/terms">Club terms</a>
          {club.payments && <a href="/club/manage">Manage membership</a>}
          <a href="/privacy">Privacy</a>
          <CookieSettingsButton>Cookie settings</CookieSettingsButton>
        </footer>
      </div>
      <BookSheet />
    </div>
  );
}
