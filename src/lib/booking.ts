import { site } from "@/content";

/**
 * The booking sheet's state, shared by every control that opens it (the cards, the nav, the
 * phone bar, the story and footer links). One sheet per page; the Cal.com calendar inside it
 * loads only when someone asks to see times, never on page load.
 */

/** `from` is the page a booking started on when it isn't the home page, such as "/growth". */
type State = { open: boolean; focus: string; from: string };

let state: State = { open: false, focus: "", from: "" };
const listeners = new Set<() => void>();

const set = (next: State) => {
  state = next;
  listeners.forEach((l) => l());
};

export function subscribeToBooking(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const bookingState = () => state;
export const SERVER_STATE: State = { open: false, focus: "", from: "" };

/** Where bookings from this site say they came from, so Kwame can tell them apart in Cal.com. */
export const BOOKED_FROM = "Booked from 18kintelligence.com";

/** The note Cal.com prefills on its form, e.g. "Booked from 18kintelligence.com/growth". Visitors can still edit it there. */
export const bookingNote = (focus: string, from = "") => {
  const where = `${BOOKED_FROM}${from}`;
  return focus ? `Help with: ${focus}. ${where}` : where;
};

/** The Cal.com page, dark to match the site, with the note prefilled. */
export function bookingSrc(focus = "", from = "") {
  const q = new URLSearchParams({ theme: "dark", notes: bookingNote(focus, from) });
  return `${site.call.url}?${q}`;
}

/** Whether this browser can show the sheet. Older ones (iOS before 15.4) get Cal.com in a new tab. */
export const canShowSheet = () => typeof HTMLDialogElement !== "undefined" && "showModal" in HTMLDialogElement.prototype;

let from: HTMLElement | null = null;
/**
 * The control that opened the sheet, so focus goes back to it on close. Passed in rather than read
 * from document.activeElement, because Safari doesn't focus a button or link when it's clicked.
 */
export const takeOpener = () => {
  const el = from;
  from = null;
  return el;
};

export function openBooking(focus = "", opener?: Element | null, page = "") {
  from = opener instanceof HTMLElement ? opener : document.activeElement instanceof HTMLElement ? document.activeElement : null;
  set({ open: true, focus, from: page });
}

export function closeBooking() {
  if (state.open) set({ ...state, open: false });
}

/** A link or form aimed at the booking page: anything starting with the Cal.com event's address. */
export const isBookingHref = (href: string | null | undefined) => Boolean(href && href.startsWith(site.call.url));

let warmed = false;
/**
 * Opens the connection to Cal.com when the visitor presses a booking control with a mouse or pen, so the calendar
 * arrives sooner. Never on load, on hover or on a touch (which may be the start of a scroll).
 */
export function warmUpBooking() {
  if (warmed || typeof document === "undefined") return;
  warmed = true;
  const link = document.createElement("link");
  link.rel = "preconnect";
  link.href = new URL(site.call.url).origin;
  document.head.append(link);
}
