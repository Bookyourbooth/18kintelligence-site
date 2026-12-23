import type { Metadata } from "next";
import { club, showsPrice } from "@/club";
import { formatMoney, site } from "@/content";

export const metadata: Metadata = {
  title: "18K Club terms",
  description: "How the 18K Club membership works: what you get, what you pay, cancelling, refunds and the group rules.",
};

const money = (pence: number) => formatMoney(pence, club.currency);

/** Stripe Checkout links here from the box people tick before paying (lib/club). Keep it in step with src/club.ts. */
export default function ClubTerms() {
  const [main] = club.plans;
  /** UK sellers have to give customers a business address. Set by Kwame in Hostinger, never written in the code. */
  const address = (process.env.BUSINESS_ADDRESS ?? "").trim();
  return (
    <main className="gut">
      <div className="wrap page">
        <a className="label g" href="/club" style={{ textDecoration: "none" }}>
          ← The 18K Club
        </a>
        <h1>Club terms</h1>
        <p>
          The 18K Club is run by Kwame Afrifah-Owusu, trading as 18K Intelligence. These terms are between you and me. They apply from the
          day you join.{address ? ` You can write to me at ${address}.` : ""} Last updated 23 December 2026.
        </p>
        {!club.payments && (
          <>
            <h2>Joining</h2>
            <p>I look at every request myself before I let anyone into the group, and I can turn one down.</p>
          </>
        )}
        <h2>What you get</h2>
        <p>
          Each month: three live online sessions of about an hour, recordings of them, a meetup in London, and a place in the private Telegram
          group, where I give feedback every Tuesday and Friday.
        </p>
        <p>
          While you&apos;re a member you also get all my courses and packs for free, including the ones I sell. New packs come to you before they go
          on the site.
        </p>
        <p>
          One to one is everything in the Club, plus {club.oneToOne.calls} with me each month on video, at times we agree. Calls you don&apos;t
          book don&apos;t carry over to the next month. Need to move one? Tell me at least 24 hours before. If I have to cancel one, we pick a
          new time, or I refund it if we can&apos;t.
        </p>
        <p>
          If I have to move or cancel a session, I&apos;ll post in the group and give you a new date. If a month has fewer sessions than I promised
          and I can&apos;t make it up, ask me and I&apos;ll refund that part.
        </p>
        <h2>What you pay</h2>
        <p>
          {showsPrice()
            ? `The Club is ${money(main.price)} a month for the first ${club.foundingPlaces} members and ${money(club.standardPrice)} a month for people who join after that.`
            : `The Club is free for now. ${club.feeNote} You can leave if you'd rather not pay it.`}{" "}
          {club.payments
            ? "You pay by card through Stripe when you join, then on the same date every month until you cancel."
            : "You don't pay on this site. I'll message you myself about when and how to pay, and nothing is taken without you paying it."}{" "}
          The price you {showsPrice() ? "join" : "start"} at stays the same for as long as your membership runs without a break.
        </p>
        <p>
          One to one is paid from the start. I give you the price before you agree to anything, then send you a payment link for each month. Your
          calls for that month are booked once it&apos;s paid.
        </p>
        <h2>Cancelling</h2>
        <p>
          {club.payments ? (
            <>
              Cancel online at any time on <a href="/club/manage">your membership page</a>, or reply to any email from me.
            </>
          ) : (
            "Cancel at any time by messaging me privately on Telegram or replying to any email from me."
          )}{" "}
          There&apos;s no notice period and
          no fee. You keep access until the end of the month you&apos;ve paid for, and then you leave the group.
        </p>
        <h2>Refunds</h2>
        <p>
          You can change your mind within {club.refundDays} days of {club.payments ? "joining" : "your first payment"} and get all your money back, even if you&apos;ve been to a session. Reply to your
          welcome email{site.email ? <> or write to <a href={`mailto:${site.email}`}>{site.email}</a></> : null}. You don&apos;t need to give a
          reason. I refund you {club.payments ? "to the card you paid with" : "the same way you paid"}, within 14 days of you asking. After that, I don&apos;t refund months that have already started, unless
          something went wrong on my side.
        </p>
        <h2>The group rules</h2>
        <ul>
          <li>You need to be 18 or over.</li>
          <li>Treat people with respect, online and at meetups.</li>
          <li>What members share in the group stays in the group.</li>
          <li>No spam, and no selling to members in their messages unless they ask.</li>
          <li>Your place is for you. Don&apos;t share the recordings or packs.</li>
          <li>You can invite people. Send them the <a href="/club">Club page</a> and I&apos;ll check them before they join.</li>
        </ul>
        <p>If someone breaks these, I may remove them. If it&apos;s serious, that happens straight away and I refund the unused part of the month.</p>
        <h2>Recordings and photos</h2>
        <p>
          I record the online sessions for members, so your name, voice or video may be in them if you take part. Keep your camera and mic off if
          you&apos;d rather not be. I won&apos;t post you publicly, online or from a meetup, without asking you first.
        </p>
        <h2>Results</h2>
        <p>
          I can show you the right tools and systems to make money and scale. Ultimately it comes down to you, though. You have to be committed and consistent, put in the
          work and follow my teaching to make it work. Nothing in the Club is legal, tax or investment advice.
        </p>
        <h2>If I change something</h2>
        <p>
          I&apos;ll email you at least 30 days before any change that matters, so you can cancel first if you don&apos;t like it. If I ever close the Club,
          I&apos;ll refund whatever you&apos;ve paid for and not had.
        </p>
        <p>
          None of this affects your legal rights as a consumer. These terms are under the law of England and Wales.
        </p>
      </div>
    </main>
  );
}
