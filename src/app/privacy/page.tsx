import type { Metadata } from "next";
import { CookieSettingsButton } from "@/components/cookie-consent";
import { site } from "@/content";
import { PIXEL_ID } from "@/lib/meta-pixel";

export const metadata: Metadata = { title: "Privacy" };

export default function Privacy() {
  return (
    <main className="gut">
      <div className="wrap page">
        <a className="label g" href="/" style={{ textDecoration: "none" }}>
          ← 18K Intelligence
        </a>
        <h1>Privacy policy</h1>
        <p>This page explains what 18K Intelligence collects through this website and what I do with it.</p>
        <h2>What I collect</h2>
        <ul>
          <li>Your email address when you get the free kit, join the weekly email or join the community waitlist.</li>
          <li>Your name, email and payment when you buy a product. Card details go to Stripe and never reach me.</li>
          <li>Your booking details when you book a call through Cal.com.</li>
        </ul>
        <h2>How I use it</h2>
        <ul>
          <li>To send what you signed up for: the kit, the weekly email or waitlist news.</li>
          <li>To deliver products you buy and help if something goes wrong.</li>
          <li>Every email has an unsubscribe link, and you can leave at any time.</li>
        </ul>
        <h2>Who processes it</h2>
        <p>
          Emails and the mailing list run on Resend, payments on Stripe, call bookings on Cal.com, and the site is hosted on
          Hostinger. I don&apos;t sell your information.
          {PIXEL_ID && (
            <>
              {" "}Meta only gets details of your visit if you accept advertising cookies (see{" "}
              <a href="#cookies">Cookies</a>). Meta is a controller in its own right for this; see{" "}
              <a href="https://www.facebook.com/privacy/policy/">Meta&apos;s privacy policy</a>.
            </>
          )}
        </p>
        <p>
          The booking calendar on the home page comes from Cal.com. It only loads when you ask to see available times, and the
          answer you picked, if any, goes with it as the booking&apos;s note. From then on Cal.com handles your booking under{" "}
          <a href="https://cal.com/privacy">its own privacy policy</a>.
        </p>
        {PIXEL_ID && (
          <>
            <h2 id="cookies">Cookies</h2>
            <p>
              Advertising cookies only run if you say yes when this site asks. They come from Meta, which runs Facebook
              and Instagram, and show me which of my ads bring people here, and help Meta show them to people likely to
              want what I make. Meta sets its own cookies (_fbp, and _fbc if you arrived from one of my ads), and your
              browser tells Meta the address of each page you visit here, apart from the page you see after paying,
              when you sign up with your email, and when you press to buy, with the product and its price. Meta&apos;s
              code also reads those pages, such as their titles and prices, and records the buttons and links you press
              and the words on them. Meta also sees your IP address and browser.
            </p>
            <p>
              I also give Meta the email address you sign up with, and Meta&apos;s code may take it from the form too.
              If you buy something, my server tells Meta about the sale once it is paid: the product, the amount, the
              email address, name and country you gave Stripe, and your IP address and browser as they were when you
              pressed to buy. Email addresses, names and countries are scrambled into a code before they are sent (a
              SHA-256 hash), and Meta uses the codes to match your visit to a Facebook or Instagram account, so it can
              count which ads worked and choose who sees them next. My server also sends Meta a copy of everything your
              browser sends it, with your IP address and browser, so it still arrives if your browser blocks
              Meta&apos;s code. Your card details never go to Meta.
            </p>
            <p>
              If you decline, none of this loads, and nothing about your visit, or anything you buy, goes to Meta from
              your browser or from my server. One small cookie of mine keeps your answer for six months.{" "}
              <CookieSettingsButton>Change your answer</CookieSettingsButton>
            </p>
          </>
        )}
        <h2>Your choices</h2>
        <p>
          You can ask to see, correct or delete what I hold about you
          {site.email ? (
            <>
              {" "}by emailing <a href={`mailto:${site.email}`}>{site.email}</a>
            </>
          ) : (
            " by replying to any email from me"
          )}
          .
        </p>
      </div>
    </main>
  );
}
