"use client";

import { useState, type FormEvent } from "react";

/** Ask Kwame a question on the site. It reaches his inbox (api/contact) and he replies by email. */
export function ContactForm({ id }: { id: string }) {
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [msg, setMsg] = useState("");

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const d = new FormData(form);
    const email = String(d.get("email") ?? "").trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setMsg("Enter a valid email address, like you@example.com.");
      (form.elements.namedItem("email") as HTMLInputElement | null)?.focus();
      return;
    }
    if (String(d.get("message") ?? "").trim().length < 2) {
      setMsg("Write your question first.");
      (form.elements.namedItem("message") as HTMLTextAreaElement | null)?.focus();
      return;
    }
    setState("sending");
    setMsg("");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: d.get("name"), email, message: d.get("message"), website: d.get("website") }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setState("idle");
        setMsg(data.error ?? "Something went wrong. Please try again.");
        return;
      }
      (document.activeElement as HTMLElement | null)?.blur();
      setState("done");
      setMsg(`Thanks. I'll reply to ${email} by email.`);
    } catch {
      setState("idle");
      setMsg("You seem to be offline. Check your connection and try again.");
    }
  }

  return (
    <form className="ask-form" id={id} onSubmit={onSubmit} noValidate>
      {state !== "done" && (
        <>
          <div className="ask-row">
            <div className="ask-field">
              <label htmlFor={`${id}-name`}>
                Your name <span>(optional)</span>
              </label>
              <input id={`${id}-name`} name="name" type="text" autoComplete="name" maxLength={100} />
            </div>
            <div className="ask-field">
              <label htmlFor={`${id}-email`}>Your email</label>
              <input id={`${id}-email`} name="email" type="email" autoComplete="email" required />
            </div>
          </div>
          <div className="ask-field">
            <label htmlFor={`${id}-message`}>Your question</label>
            <textarea id={`${id}-message`} name="message" rows={4} maxLength={4000} required />
          </div>
          <div className="hp" aria-hidden="true">
            <label htmlFor={`${id}-website`}>Website</label>
            <input id={`${id}-website`} name="website" type="text" tabIndex={-1} autoComplete="off" />
          </div>
          <button className="btn quiet" type="submit" disabled={state === "sending"}>
            {state === "sending" ? "Sending…" : "Send my question"}
          </button>
        </>
      )}
      <p className={`msg${state === "done" ? " ok" : msg ? " bad" : ""}`} role="status">
        {msg}
      </p>
    </form>
  );
}
