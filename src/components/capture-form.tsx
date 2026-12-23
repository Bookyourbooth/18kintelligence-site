"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { trackSignUp } from "@/lib/meta-pixel";

const DONE = {
  kit: "You're in. Check your inbox for the Starter Kit.",
  courses: "You're on the list. I'll email you when a course opens.",
  newsletter: "You're in. Check your inbox for a welcome email.",
  waitlist: "You're on the waitlist. Check your inbox for the Starter Kit.",
  club: "You're in. Check your inbox for how to get into the group.",
  early: "You're on the list. You'll hear first when a course or the Club opens.",
} as const;

type Props = {
  id: string;
  source: keyof typeof DONE;
  label: string;
  button: string;
  note?: ReactNode;
  formId?: string;
};

/**
 * One-field email signup. Posts to /api/subscribe and swaps to a confirmation once sent.
 * Its button is quiet on purpose: gold on this site means "book the call".
 */
export function CaptureForm({ id, source, label, button, note, formId }: Props) {
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [msg, setMsg] = useState("");

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const d = new FormData(form);
    const email = String(d.get("email") ?? "").trim();
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setMsg("Enter a valid email address, like you@example.com.");
      (e.currentTarget.elements.namedItem("email") as HTMLInputElement | null)?.focus();
      return;
    }
    setState("sending");
    setMsg("");
    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, source, website: d.get("website") }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setState("idle");
        setMsg(data.error ?? "Something went wrong. Please try again.");
        return;
      }
      // The server quietly turns away anything that filled in the hidden field, so that isn't a lead.
      if (!d.get("website")) trackSignUp(source, { email });
      // The field is about to go: blur it first, since Safari sends no focusout for a removed field.
      (form.elements.namedItem("email") as HTMLInputElement | null)?.blur();
      setState("done");
      setMsg(DONE[source]);
    } catch {
      setState("idle");
      setMsg("You seem to be offline. Check your connection and try again.");
    }
  }

  return (
    <form className="capture" id={formId} method="post" onSubmit={onSubmit} noValidate>
      <label className="label g" htmlFor={id}>
        {label}
      </label>
      {state !== "done" && (
        <div className="capture-row">
          <input id={id} name="email" type="email" autoComplete="email" placeholder="Your email address" required />
          <button className="btn quiet" type="submit" disabled={state === "sending"}>
            {state === "sending" ? "Sending…" : button}
          </button>
        </div>
      )}
      <div className="hp" aria-hidden="true">
        <label htmlFor={`${id}-website`}>Website</label>
        <input id={`${id}-website`} name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      {note && state !== "done" && <small>{note}</small>}
      <p className={`msg${state === "done" ? " ok" : msg ? " bad" : ""}`} role="status">
        {msg}
      </p>
    </form>
  );
}
