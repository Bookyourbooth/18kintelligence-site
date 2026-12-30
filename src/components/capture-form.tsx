"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { trackSignUp } from "@/lib/meta-pixel";

const DONE = {
  kit: "You're in. Check your inbox for the Starter Kit.",
  courses: "You're on the list. I'll email you when a course opens.",
  newsletter: "You're in. Check your inbox for a welcome email.",
  waitlist: "You're on the waitlist. Check your inbox for the Starter Kit.",
  club: "Got it. Check your inbox for how to get into the group.",
  early: "You're on the list. You'll hear first when a course or the Club opens.",
} as const;

/** A text field besides the email address. It has to be filled in when it has an `error`. */
type Extra = { name: string; label: string; hint?: string; error?: string };

type Props = {
  id: string;
  source: keyof typeof DONE;
  label: string;
  button: string;
  note?: ReactNode;
  formId?: string;
  /** More fields to ask for. With these, every field gets its own label and the button sits underneath. */
  extras?: Extra[];
};

/**
 * Email signup, one field unless it's given `extras`. Posts to /api/subscribe and swaps to a confirmation once sent.
 * Its button is quiet on purpose: gold on this site means "book the call".
 */
export function CaptureForm({ id, source, label, button, note, formId, extras = [] }: Props) {
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [msg, setMsg] = useState("");
  /** The Club's group link, which the server sends back once someone has signed up. */
  const [group, setGroup] = useState<{ link: string; emailed: boolean } | null>(null);
  const [copied, setCopied] = useState<"" | "yes" | "no">("");
  const next = useRef<HTMLDivElement>(null);

  // The fields go once it's sent, so the page gets shorter and the next step can land off screen.
  useEffect(() => {
    if (!group) return;
    const box = next.current?.getBoundingClientRect();
    if (box && (box.top < 80 || box.bottom > window.innerHeight)) next.current?.scrollIntoView({ block: "center" });
  }, [group]);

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
    const more = Object.fromEntries(extras.map((x) => [x.name, String(d.get(x.name) ?? "").trim()]));
    const missing = extras.find((x) => x.error && !more[x.name]);
    if (missing) {
      setMsg(missing.error!);
      (form.elements.namedItem(missing.name) as HTMLInputElement | null)?.focus();
      return;
    }
    setState("sending");
    setMsg("");
    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...more, email, source, website: d.get("website") }),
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
      const link = typeof data.link === "string" && data.link.startsWith("https://t.me/") ? data.link : "";
      setGroup(link ? { link, emailed: data.emailed !== false } : null);
      setState("done");
      setMsg(link ? "One more step: press the button and ask to join the group." : DONE[source]);
    } catch {
      setState("idle");
      setMsg("You seem to be offline. Check your connection and try again.");
    }
  }

  return (
    <form className="capture" id={formId} method="post" onSubmit={onSubmit} noValidate>
      {group ? null : extras.length > 0 ? (
        <p className="label g">{label}</p>
      ) : (
        <label className="label g" htmlFor={id}>
          {label}
        </label>
      )}
      {state !== "done" && extras.length > 0 && (
        <>
          <div className="cap-field">
            <label htmlFor={id}>Your email address</label>
            <input id={id} name="email" type="email" autoComplete="email" required />
          </div>
          {extras.map((x) => (
            <div className="cap-field" key={x.name}>
              <label htmlFor={`${id}-${x.name}`}>{x.label}</label>
              {x.hint && <small id={`${id}-${x.name}-hint`}>{x.hint}</small>}
              <input
                id={`${id}-${x.name}`}
                name={x.name}
                type="text"
                autoComplete="off"
                maxLength={80}
                required={Boolean(x.error)}
                aria-describedby={x.hint ? `${id}-${x.name}-hint` : undefined}
              />
            </div>
          ))}
          <button className="btn quiet" type="submit" disabled={state === "sending"}>
            {state === "sending" ? "Sending…" : button}
          </button>
        </>
      )}
      {state !== "done" && extras.length === 0 && (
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
      {state === "done" && group && (
        <div className="cap-next" ref={next}>
          <a className="btn" href={group.link} target="_blank" rel="noopener noreferrer">
            Ask to join on Telegram
          </a>
          <small>
            I check everyone myself, so it can take a few hours.{" "}
            {group.emailed ? "I've emailed you this link too. If you can't see it, look in your junk folder." : "Keep this link, because my email didn't go through."}
          </small>
          {/* From inside Instagram or TikTok the link can open Telegram without the group. Tapped inside Telegram, it finds it. */}
          <small>
            Telegram opened but not the group? Copy the link, paste it into your Saved Messages in Telegram and tap it there.
          </small>
          {copied === "no" ? (
            <small className="cap-link">{group.link}</small>
          ) : (
            <button
              className="cap-copy"
              type="button"
              onClick={() =>
                Promise.resolve()
                  .then(() => navigator.clipboard.writeText(group.link))
                  .then(
                    () => setCopied("yes"),
                    () => setCopied("no"),
                  )
              }
            >
              {copied === "yes" ? "Copied" : "Copy the link"}
            </button>
          )}
        </div>
      )}
    </form>
  );
}
