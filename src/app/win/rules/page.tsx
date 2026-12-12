import type { Metadata } from "next";
import { CopyText } from "@/components/gap";
import { site } from "@/content";
import { WIN_CLOSES, funnels, winRules } from "@/funnels";

export const metadata: Metadata = {
  title: "Competition rules",
  description: `The rules for "${funnels.win.h1}".`,
  robots: { index: false, follow: true },
};

/**
 * The terms for /win, in plain English. The gaps (winRules in src/funnels.ts) are Kwame's decisions. Have the
 * finished rules checked before the competition opens: this is a draft, not legal advice.
 */
export default function WinRules() {
  return (
    <main className="gut">
      <div className="wrap page rules-page">
        <a className="label g" href="/win" style={{ textDecoration: "none" }}>
          ← Back to the application
        </a>
        <h1>Competition rules</h1>
        <p>The rules for &ldquo;{funnels.win.h1}&rdquo;, run by 18K Intelligence.</p>

        <h2>Who runs it</h2>
        <p>
          <CopyText c={winRules.promoter} />{" "}
          {site.email ? (
            <>
              Questions: <a href={`mailto:${site.email}`}>{site.email}</a>.
            </>
          ) : (
            "Questions: reply to any email from me."
          )}
        </p>

        <h2>Who can enter</h2>
        <ul>
          <li>Businesses based in the UK. You must be 18 or over, and allowed to act for the business you enter.</li>
          <li>One application per business. Extra applications from the same business aren&apos;t counted.</li>
          <li>It isn&apos;t open to anyone who helps run the competition, or to their close family.</li>
        </ul>

        <h2>How to enter</h2>
        <ul>
          <li>Fill in the application at 18kintelligence.com/win. It&apos;s free.</li>
          <li>
            No purchase necessary. You don&apos;t have to buy anything, or follow, like, comment on or share anything, to enter,
            and doing so won&apos;t improve your chances.
          </li>
          <li>Incomplete applications, and applications sent any other way, aren&apos;t counted.</li>
        </ul>

        <h2>Closing date</h2>
        <p>
          <CopyText c={WIN_CLOSES} /> Applications that arrive after that aren&apos;t counted.
        </p>

        <h2>The prize</h2>
        <p>
          <CopyText c={winRules.prize} />
        </p>
        <ul>
          <li>There&apos;s no cash alternative, and the prize can&apos;t be swapped or passed on.</li>
          <li>If something outside my control means I can&apos;t provide the prize as described, I&apos;ll offer one of equal or greater value.</li>
        </ul>

        <h2>How winners are picked</h2>
        <p>
          <CopyText c={winRules.winners} /> <CopyText c={winRules.judging} />
        </p>
        <p>The judges&apos; decision is final.</p>

        <h2>Winners</h2>
        <ul>
          <li>
            <CopyText c={winRules.told} />
          </li>
          <li>
            <CopyText c={winRules.announced} />
          </li>
          <li>If a winner doesn&apos;t reply in time, or can&apos;t take the prize, I may pick another winner the same way.</li>
        </ul>

        <h2>The challenge series</h2>
        <p>
          <CopyText c={winRules.series} />
        </p>

        <h2>Your details</h2>
        <p>
          I use what you send to run the competition and deliver the prize. You only get emails about growing a business if you
          ticked the box for them. There&apos;s more in the <a href="/privacy">privacy policy</a>.
        </p>

        <h2>Instagram</h2>
        <p>
          This promotion is not sponsored, endorsed or administered by Instagram. It isn&apos;t associated with Instagram, and by
          entering you release Instagram from any responsibility for it.
        </p>

        <h2>Everything else</h2>
        <ul>
          <li>
            If something outside my control stops the competition running as planned, I may change or cancel it, and I&apos;ll tell
            everyone who applied.
          </li>
          <li>These rules are governed by the laws of England and Wales.</li>
        </ul>
      </div>
    </main>
  );
}
