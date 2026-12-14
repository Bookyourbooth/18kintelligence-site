"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { site } from "@/content";
import { SERVER_STATE, bookingSrc, bookingState, subscribeToBooking } from "@/lib/booking";
import { cookieChoice, cookieSettingsOpen, subscribeToCookies } from "@/lib/meta-pixel";

const cookieQuestionOpen = () => cookieChoice() === "ask" || cookieSettingsOpen();

/**
 * Phones and tablets: the free call one tap away from anywhere on the long page. It stays out of
 * the way of everything that matters more: it hides while a booking card or any gold call button is on screen, while the
 * calendar sheet or the cookie question is open, and while someone is typing (so it never rides
 * above the keyboard). Hidden, it leaves the tab order too.
 *
 * The same watch sets html[data-book-away] once no gold booking control is on screen, which is when the
 * desktop nav's "Book a free call" turns gold. So a screen never shows two gold bars.
 */
export function MobileBar() {
  const [cardOnScreen, setCardOnScreen] = useState(true);
  const [typing, setTyping] = useState(false);
  const { open } = useSyncExternalStore(subscribeToBooking, bookingState, () => SERVER_STATE);
  const asking = useSyncExternalStore(subscribeToCookies, cookieQuestionOpen, () => false);

  useEffect(() => {
    // The two booking cards and every gold call button in the page. A copy hidden with display:none never
    // intersects, so it can't hold the bar down.
    const golds = [...document.querySelectorAll<HTMLElement>("#book, #close, main a.btn.au")];
    if (!golds.length || !("IntersectionObserver" in window)) {
      setCardOnScreen(false);
      return;
    }
    const seen = new Map<Element, boolean>();
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => seen.set(e.target, e.isIntersecting));
        setCardOnScreen([...seen.values()].some(Boolean));
      },
      // Hidden under the sticky header doesn't count as on screen. The header is 72px, or 64px on phones.
      { rootMargin: `-${parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--nav")) || 72}px 0px 0px 0px` },
    );
    golds.forEach((c) => io.observe(c));
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    document.documentElement.toggleAttribute("data-book-away", !cardOnScreen);
  }, [cardOnScreen]);

  useEffect(() => {
    const isField = (t: EventTarget | null) => t instanceof HTMLElement && t.matches("input:not([type=radio]):not([type=checkbox]), textarea, select");
    const onIn = (e: FocusEvent) => setTyping(isField(e.target));
    const onOut = () => setTyping(false);
    // Safari and Firefox send no focusout when a focused field is removed (an email form once it has sent),
    // so check again on scroll: a field that's gone, or no longer focused, can't keep the bar hidden.
    const onScroll = () => {
      const a = document.activeElement;
      setTyping(isField(a) && (a as HTMLElement).isConnected);
    };
    document.addEventListener("focusin", onIn);
    document.addEventListener("focusout", onOut);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      document.removeEventListener("focusin", onIn);
      document.removeEventListener("focusout", onOut);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const away = cardOnScreen || open || asking || typing;

  return (
    <aside className={`mbar${away ? " away" : ""}`} aria-label="Book a free call">
      <p>
        <b>Free {site.call.length.replace(" min", "-min")} call</b>
        <span>On {site.call.format}</span>
      </p>
      <a className="btn au" href={bookingSrc()} target="_blank" rel="noopener noreferrer">
        Pick a time
      </a>
    </aside>
  );
}
