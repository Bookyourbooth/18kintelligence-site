"use client";

import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { trackSignUp } from "@/lib/meta-pixel";

/** The free shot list pack: the phone copy (dark pages) and the print copy (white pages). */
export const SHOT_LIST_PACK = { pdf: "/packs/shot-list-pack.pdf", print: "/packs/shot-list-pack-print.pdf" };

type Props = {
  /** The email field's id: the hero's and the Packs row's forms are both on the home page. */
  id: string;
  /** Under the button: what they're signing up to, with the privacy link. */
  note: ReactNode;
};

/**
 * The free shot list pack for an email. It joins the weekly email list (where they hear first when each pack drops),
 * the pack opens on the page straight away, and a copy goes to their inbox. Posts to /api/subscribe as "shotlist".
 */
export function PackSignup({ id, note }: Props) {
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [msg, setMsg] = useState("");
  const [sent, setSent] = useState({ email: "", emailed: true });
  const doneLine = useRef<HTMLParagraphElement>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const d = new FormData(form);
    const email = String(d.get("email") ?? "").trim();
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setMsg("Enter a valid email address, like you@example.com.");
      (form.elements.namedItem("email") as HTMLInputElement | null)?.focus();
      return;
    }
    setState("sending");
    setMsg("");
    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, source: "shotlist", website: d.get("website") }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setState("idle");
        setMsg(data.error ?? "Something went wrong. Please try again.");
        return;
      }
      // The server quietly turns away anything that filled in the hidden field, so that isn't a lead.
      if (!d.get("website")) trackSignUp("shotlist", { email });
      setSent({ email, emailed: data.emailed !== false });
      setState("done");
      requestAnimationFrame(() => doneLine.current?.focus({ preventScroll: true }));
    } catch {
      setState("idle");
      setMsg("You seem to be offline. Check your connection and try again.");
    }
  }

  if (state === "done") {
    return (
      <div className="ps-done">
        <p ref={doneLine} tabIndex={-1} role="status">
          {sent.emailed ? (
            <>
              You&apos;re in. A copy is on its way to <b>{sent.email}</b>, and you can open it now.
            </>
          ) : (
            <>You&apos;re in. My email didn&apos;t go out just now, so open it here and save it.</>
          )}
        </p>
        <div className="ps-open">
          <a className="btn ink" href={SHOT_LIST_PACK.pdf} target="_blank" rel="noopener">
            Open the pack
          </a>
          <a className="text-link" href={SHOT_LIST_PACK.print} target="_blank" rel="noopener">
            Print copy (white pages)
          </a>
        </div>
      </div>
    );
  }

  return (
    <form className="capture ps-form" method="post" onSubmit={onSubmit} noValidate>
      <label className="sr-only" htmlFor={id}>
        Your email address
      </label>
      <div className="capture-row">
        <input id={id} name="email" type="email" autoComplete="email" placeholder="Your email address" required />
        <button className="btn ink" type="submit" disabled={state === "sending"}>
          {state === "sending" ? "Sending…" : "Send me the pack"}
        </button>
      </div>
      <div className="hp" aria-hidden="true">
        <label htmlFor={`${id}-website`}>Website</label>
        <input id={`${id}-website`} name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      <small>{note}</small>
      <p className={`msg${msg ? " bad" : ""}`} role="status">
        {msg}
      </p>
    </form>
  );
}
