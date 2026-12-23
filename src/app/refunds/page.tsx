import type { Metadata } from "next";
import { site } from "@/content";

export const metadata: Metadata = {
  title: "Refunds",
  description: "Refunds on 18K Intelligence packs and videos: a full refund on a pre-order until it comes out, and when something's wrong.",
};

/**
 * The refund policy Kwame agreed on 14 Dec 2026. Stripe Checkout links here from its tick box (lib/checkout), once
 * this page's address is saved as the terms of service URL in the Stripe Dashboard's public details.
 */
export default function Refunds() {
  return (
    <main className="gut">
      <div className="wrap page">
        <a className="label g" href="/" style={{ textDecoration: "none" }}>
          ← 18K Intelligence
        </a>
        <h1>Refunds</h1>
        <p>
          This covers the packs and videos you buy on this site, pre-orders included. The 18K Club is a monthly membership with its own
          refunds and cancelling, in the <a href="/club/terms">Club terms</a>.
        </p>
        <h2>Pre-orders</h2>
        <p>
          Changed your mind? You can get a full refund any time before it comes out. Reply to your confirmation email and I&apos;ll
          refund you. You don&apos;t need to give a reason.
        </p>
        <h2>Once you have it</h2>
        <p>Packs and videos are digital, and once you have access they&apos;re yours to keep. So after that, there are no refunds.</p>
        <p>
          You agree to this when you pay, by ticking a box at checkout. It says that access starts as soon as it&apos;s delivered,
          and that your 14-day right to cancel ends once you have it.
        </p>
        <h2>If something&apos;s wrong</h2>
        <p>If it arrives late, or it doesn&apos;t work and I can&apos;t fix it, you get a full refund, any time.</p>
        <h2>How to ask</h2>
        <p>
          Reply to your confirmation email
          {site.email ? (
            <>
              , or email <a href={`mailto:${site.email}`}>{site.email}</a>
            </>
          ) : null}
          . I&apos;ll refund the card you paid with, through Stripe. Your bank usually shows it within 5 to 10 working days.
        </p>
        <p>
          None of this affects your legal rights. If a pack or video is faulty or not as described, you keep your rights under UK
          consumer law.
        </p>
      </div>
    </main>
  );
}
