"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { site } from "@/content";
import {
  SERVER_STATE,
  bookingSrc,
  bookingState,
  canShowSheet,
  closeBooking,
  isBookingHref,
  openBooking,
  takeOpener,
  subscribeToBooking,
  warmUpBooking,
} from "@/lib/booking";

/** How long the calendar may take before the sheet says so and points at the new-tab link. */
const SLOW_MS = 10_000;

/**
 * The one place the Cal.com calendar lives: a native dialog, centred on wide screens and full
 * screen on phones, so Cal.com's own scroll is the only one on screen. The calendar's address is
 * set only when someone opens the sheet. A link to open it in a new tab shows from the start, in
 * case a browser or an extension blocks the frame.
 *
 * Every plain click on a link to the Cal.com event (nav, phone bar, story, footer) opens the sheet
 * instead; Cmd, Ctrl, Shift and middle clicks still get a new tab. Arriving at /#pick-a-time opens it.
 */
export function BookSheet() {
  const { open, focus, from } = useSyncExternalStore(subscribeToBooking, bookingState, () => SERVER_STATE);
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const [src, setSrc] = useState("");
  const [ready, setReady] = useState(false);
  const [slow, setSlow] = useState(false);

  // Links to the booking page anywhere on the site open the sheet.
  useEffect(() => {
    if (!canShowSheet()) return;
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      // The sheet's own new-tab link is the way out when the frame won't load, so it stays a link.
      if (!a || !isBookingHref(a.getAttribute("href")) || a.closest("dialog")) return;
      e.preventDefault();
      // A call button away from the home page says where it is and what it's about (data-booked-from, data-focus), so the booking's note can too.
      const { focus = "", bookedFrom = "" } = (a as HTMLElement).dataset;
      openBooking(focus, a, bookedFrom);
    };
    const onPointer = (e: PointerEvent) => {
      // A touch may be the start of a scroll, so only a mouse or pen press warms up the connection.
      if (e.pointerType === "touch") return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (a && isBookingHref(a.getAttribute("href"))) warmUpBooking();
    };
    document.addEventListener("click", onClick);
    document.addEventListener("pointerdown", onPointer, { passive: true });
    if (location.hash === "#pick-a-time") openBooking();
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, []);

  // Open and close the dialog with the shared state.
  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) {
      opener.current = takeOpener();
      const next = bookingSrc(focus, from);
      // Same answer as last time: keep the frame, and any half-filled booking in it.
      if (next !== src) {
        setReady(false);
        setSlow(false);
        setSrc(next);
      }
      d.showModal();
      heading.current?.focus();
    } else if (!open && d.open) {
      d.close();
    }
  }, [open, focus, from, src]);

  // Say so if the calendar is slow, so the new-tab link is the obvious next step.
  useEffect(() => {
    if (!open || !src || ready) return;
    const t = window.setTimeout(() => setSlow(true), SLOW_MS);
    return () => window.clearTimeout(t);
  }, [open, src, ready]);

  const onClose = () => {
    closeBooking();
    const back = opener.current;
    opener.current = null;
    // Next frame: the phone bar hides while the sheet is open, and comes back only once this close has rendered.
    if (back) requestAnimationFrame(() => back.isConnected && back.focus({ preventScroll: true }));
    if (location.hash === "#pick-a-time") history.replaceState(history.state, "", location.pathname + location.search);
  };

  const newTab = src || bookingSrc();

  return (
    <dialog id="pick-a-time" className="book-sheet" ref={dialog} aria-labelledby="pick-h" onClose={onClose}>
      <header className="bs-head">
        <div>
          <h2 id="pick-h" ref={heading} tabIndex={-1}>
            Pick a time
          </h2>
          <p>
            Free {site.call.length.replace(" min", "-min")} call with Kwame on {site.call.format}
            {focus && <span className="bs-focus"> · Help with: {focus}</span>}
          </p>
        </div>
        <button type="button" className="bs-close" aria-label="Close the calendar" onClick={() => closeBooking()}>
          <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" />
          </svg>
          <span>Close</span>
        </button>
      </header>
      <div className="bs-frame" data-ready={ready || undefined}>
        <p className="bs-status" role="status">
          {ready ? <span className="sr-only">Calendar ready</span> : slow ? "The calendar is slow to load. Open it in a new tab." : "Loading my calendar…"}
        </p>
        {src && (
          <iframe
            src={src}
            title="Booking calendar for a free 30-minute call with Kwame, on Cal.com"
            onLoad={() => setReady(true)}
          ></iframe>
        )}
      </div>
      <footer className="bs-foot">
        <a href={newTab} target="_blank" rel="noopener noreferrer">
          Calendar not loading? Open it in a new tab
        </a>
      </footer>
    </dialog>
  );
}
