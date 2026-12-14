"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { site } from "@/content";
import { bookingNote, canShowSheet, openBooking, warmUpBooking } from "@/lib/booking";

type Props = {
  /** The form's id, which is also the anchor links land on (#book, #close). */
  id: string;
  /** The heading inside the card. Leave it out when the section around the card has its own. */
  title?: ReactNode;
  line?: ReactNode;
  className?: string;
  /** The optional "what do you want help with?" answers. Off in the closing band, which asks for less. */
  chips?: boolean;
  /** The id of a heading outside the card that names it, when it has no title of its own. */
  labelledBy?: string;
  children?: ReactNode;
};

/**
 * The free call, as a real control: an optional "what do you want help with?" and a button that
 * opens Cal.com's calendar in the page (components/book-sheet). Without script, or on a browser
 * with no dialog support, it's a plain form that opens Cal.com in a new tab with the same notes.
 * Picking an answer never opens anything by itself.
 */
export function BookCard({ id, title, line, className, chips = true, labelledBy, children }: Props) {
  const [focus, setFocus] = useState("");
  const headingId = title ? `${id}-h` : undefined;
  // The call's facts as one quiet line, so the gold button is the only lit thing in the card.
  const facts = (
    <p className="book-facts">
      Free <span aria-hidden="true">·</span> {site.call.length.replace(" ", "\u00a0")} <span aria-hidden="true">·</span>{" "}
      {site.call.format.replace(" ", "\u00a0")}
    </p>
  );

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    if (!canShowSheet()) return;
    e.preventDefault();
    openBooking(focus, (e.nativeEvent as SubmitEvent).submitter ?? e.currentTarget.querySelector("button[type=submit]"));
  }

  return (
    <form
      id={id}
      className={`book${className ? ` ${className}` : ""}`}
      action={site.call.url}
      method="get"
      target="_blank"
      onSubmit={onSubmit}
      aria-labelledby={headingId ?? labelledBy}
    >
      {children}
      {title && (
        <div className="book-top">
          <h2 className="book-title" id={headingId}>
            {title}
          </h2>
          {facts}
        </div>
      )}
      {line && <p className="book-line">{line}</p>}
      <input type="hidden" name="theme" value="dark" />
      {chips && (
        <fieldset className="chips">
          <legend>
            What do you want help with? <span>(optional)</span>
          </legend>
          {site.call.focuses.map((f, i) => (
            <label className="chip" key={f}>
              <input
                id={`${id}-f${i}`}
                type="radio"
                name="notes"
                value={bookingNote(f)}
                checked={focus === f}
                onChange={() => setFocus(f)}
                onClick={() => focus === f && setFocus("")}
              />
              <span>{f}</span>
            </label>
          ))}
        </fieldset>
      )}
      {/* Without script, a booking with no answer picked still says where it came from. Comes after the answers, so a
          picked one is the first "notes" Cal.com reads; with script the sheet builds the address itself. */}
      <input type="hidden" name="notes" value={bookingNote("")} disabled={Boolean(focus)} />
      <div className="book-foot">
        <button className="btn au book-go" type="submit" onPointerDown={(e) => e.pointerType !== "touch" && warmUpBooking()}>
          See available times
          <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M3 8h10M9 4l4 4-4 4" />
          </svg>
        </button>
        {!title && facts}
        <small>No card needed. Times show in your own time zone.</small>
      </div>
    </form>
  );
}
