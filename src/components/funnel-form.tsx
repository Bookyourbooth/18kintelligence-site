"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import type { FunnelSlug } from "@/funnels";
import { finishDmForm, trackSignUp } from "@/lib/meta-pixel";

const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];
/** What a half-filled form keeps for the visit, so a look at the rules or the privacy page doesn't lose it. */
const DRAFT_FIELDS = ["name", "email", "business", "instagram", "website", "need", "why", "marketing"];

export type NextStep = {
  kind: "call" | "waitlist" | "link";
  heading: string;
  text: ReactNode;
  button: string;
  /** The Cal.com link for a call, or the link's address. */
  href?: string;
  /** A gap to show under the button, while its address is a stand-in. */
  note?: ReactNode;
  /** What the waitlist button turns into once they've joined. */
  done?: string;
};

type Props = {
  page: FunnelSlug;
  fields: "basic" | "business" | "application";
  button: string;
  /** Under the button: what they're agreeing to, with the privacy link. */
  note: ReactNode;
  /** /win's choices for "What do you need?". */
  needs?: [string, string][];
  /** The heading once it's sent. */
  heading: string;
  /** What they asked for. /win has none. */
  pack?: { name: string; open: string; after?: string; missing: ReactNode };
  next: NextStep;
};

type Delivered = { url: string; video: string } | null;

/** UTM tags in the address, read when the form is sent. Nothing is stored in the browser for them. */
function utmTags(): Record<string, string> {
  const q = new URLSearchParams(location.search);
  return Object.fromEntries(UTM_KEYS.map((k) => [k, q.get(k) ?? ""]).filter(([, v]) => v));
}

const noSubscribe = () => () => {};
/** False in the server's HTML and while React takes the page over, then true: the form can't be sent before. */
const useReady = () => useSyncExternalStore(noSubscribe, () => true, () => false);

/** Grows a text box to fit what's in it, so the words never scroll up under its label. */
function fit(el: HTMLTextAreaElement) {
  el.style.height = "auto";
  el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`;
}

/**
 * The half-filled form, kept in this tab only until it's sent or closed. It's what the visitor typed, kept so
 * the form works, which the cookie rules allow without asking.
 */
const draftKey = (page: FunnelSlug) => `18k_draft_${page}`;

function saveDraft(page: FunnelSlug, form: HTMLFormElement) {
  const d = new FormData(form);
  const draft = Object.fromEntries(DRAFT_FIELDS.map((k) => [k, String(d.get(k) ?? "")]).filter(([, v]) => v));
  try {
    sessionStorage.setItem(draftKey(page), JSON.stringify(draft));
  } catch {
    // Private browsing can refuse storage. The form still works; it just isn't kept.
  }
}

function restoreDraft(page: FunnelSlug, form: HTMLFormElement) {
  let draft: unknown;
  try {
    draft = JSON.parse(sessionStorage.getItem(draftKey(page)) ?? "{}");
  } catch {
    return;
  }
  if (!draft || typeof draft !== "object") return;
  for (const [k, v] of Object.entries(draft)) {
    if (!DRAFT_FIELDS.includes(k) || typeof v !== "string") continue;
    const el = form.elements.namedItem(k);
    // Anything the browser has already put back is left as it is.
    if (el instanceof RadioNodeList) {
      if (!el.value) el.value = v;
    } else if (el instanceof HTMLInputElement && el.type === "checkbox") {
      el.checked = el.checked || v === el.value;
    } else if ((el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) && !el.value) {
      el.value = v;
      if (el instanceof HTMLTextAreaElement) fit(el);
    }
  }
}

function clearDraft(page: FunnelSlug) {
  try {
    sessionStorage.removeItem(draftKey(page));
  } catch {
    // Nothing was kept.
  }
}

/**
 * The opt-in on an Instagram DM page. On success the form gives way to the pack (a link, or a lesson that plays
 * here), and then the page's next step with one button. The email copy is sent by /api/funnel.
 */
export function FunnelForm({ page, fields, button, note, needs, heading, pack, next }: Props) {
  const ready = useReady();
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [msg, setMsg] = useState("");
  /** The field the message is about, marked invalid and described by it. */
  const [bad, setBad] = useState("");
  const [who, setWho] = useState({ name: "", email: "", emailed: true });
  const [delivered, setDelivered] = useState<Delivered>(null);
  const [wait, setWait] = useState<"idle" | "sending" | "done">("idle");
  const [waitMsg, setWaitMsg] = useState("");
  const form = useRef<HTMLFormElement>(null);
  const doneHeading = useRef<HTMLHeadingElement>(null);
  const waitStatus = useRef<HTMLParagraphElement>(null);
  const msgId = `${page}-msg`;
  const noteId = `${page}-note`;

  useEffect(() => {
    if (form.current) restoreDraft(page, form.current);
    // A turned phone wraps the words differently, so the text box fits itself again.
    const refit = () => {
      const why = form.current?.elements.namedItem("why");
      if (why instanceof HTMLTextAreaElement) fit(why);
    };
    window.addEventListener("resize", refit);
    return () => window.removeEventListener("resize", refit);
  }, [page]);

  useEffect(() => {
    if (state !== "done") return;
    doneHeading.current?.focus({ preventScroll: true });
    doneHeading.current?.closest(".fn-done")?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [state]);

  // The waitlist button goes once they've joined, so focus moves to the line that says so.
  useEffect(() => {
    if (wait === "done") waitStatus.current?.focus({ preventScroll: true });
  }, [wait]);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = e.currentTarget;
    const d = new FormData(f);
    const val = (k: string) => String(d.get(k) ?? "").trim();
    const stop = (text: string, field: string) => {
      setMsg(text);
      setBad(field);
      const el = f.elements.namedItem(field);
      if (el instanceof RadioNodeList) (el[0] as HTMLElement | undefined)?.focus();
      else (el as HTMLElement | null)?.focus();
    };
    if (!val("name")) return stop("Enter your name.", "name");
    if (!/^\S+@\S+\.\S+$/.test(val("email"))) return stop("Enter a valid email address, like you@example.com.", "email");
    if (fields !== "basic" && !val("business")) return stop("Enter your business name.", "business");
    if (fields === "application") {
      if (!val("website")) return stop("Add your website or Instagram, so I can see your business.", "website");
      if (!val("need")) return stop("Pick what you need.", "need");
      if (!val("why")) return stop("Tell me why your business should win.", "why");
    }

    setState("sending");
    setMsg("");
    setBad("");
    try {
      const res = await fetch("/api/funnel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          page,
          name: val("name"),
          email: val("email"),
          business: val("business"),
          instagram: val("instagram"),
          website: val("website"),
          need: val("need"),
          why: val("why"),
          marketing: d.get("marketing") === "yes",
          utm: utmTags(),
          botcheck: val("botcheck"),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; field?: string; pack?: Delivered; emailed?: boolean };
      if (!res.ok) {
        setState("idle");
        const text = data.error ?? "Something went wrong. Please try again.";
        if (data.field && f.elements.namedItem(data.field)) stop(text, data.field);
        else setMsg(text);
        return;
      }
      // The server quietly turns away anything that filled in the hidden field, so that isn't a lead.
      if (!val("botcheck")) trackSignUp(page, { email: val("email") });
      finishDmForm();
      clearDraft(page);
      // The field is about to go: blur it first, since Safari sends no focusout for a removed field.
      (document.activeElement as HTMLElement | null)?.blur();
      setWho({ name: val("name"), email: val("email"), emailed: data.emailed !== false });
      setDelivered(data.pack ?? null);
      setState("done");
    } catch {
      setState("idle");
      setMsg("You seem to be offline. Check your connection and try again.");
    }
  }

  async function joinWaitlist() {
    setWait("sending");
    setWaitMsg("");
    try {
      const res = await fetch("/api/funnel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ page, action: "waitlist", email: who.email }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setWait("idle");
        setWaitMsg(data.error ?? "Something went wrong. Please try again.");
        return;
      }
      setWait("done");
    } catch {
      setWait("idle");
      setWaitMsg("You seem to be offline. Check your connection and try again.");
    }
  }

  if (state === "done") {
    const first = who.name.split(/\s+/)[0];
    const got = delivered && (delivered.url || delivered.video);
    const sent =
      fields === "application" ? (
        who.emailed ? (
          <>
            Thanks, {first}. A confirmation is on its way to <b>{who.email}</b>.
          </>
        ) : (
          <>
            Thanks, {first}. Your application is in, and I&apos;ll be in touch at <b>{who.email}</b>.
          </>
        )
      ) : pack && !got ? (
        <>
          I&apos;ll email {pack.name} to <b>{who.email}</b> as soon as it&apos;s ready.
        </>
      ) : who.emailed ? (
        <>
          A copy is on its way to <b>{who.email}</b>.
        </>
      ) : (
        <>
          My email didn&apos;t go out just now, so I&apos;ll send a copy to <b>{who.email}</b> myself.
        </>
      );
    return (
      <div className="fn-done">
        <div className="fn-done-head">
          <h2 ref={doneHeading} tabIndex={-1}>
            {pack && !got ? "You're in" : heading}
          </h2>
          <p>{sent}</p>
        </div>

        {pack && (
          <div className="fn-pack">
            {delivered?.video ? (
              <div className="fn-video">
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(delivered.video)}?rel=0&playsinline=1`}
                  title={pack.name.replace(/^the /, "The ")}
                  allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                  allowFullScreen
                />
              </div>
            ) : delivered?.url ? (
              <a className="btn ink" href={delivered.url} target="_blank" rel="noopener noreferrer">
                {pack.open}
              </a>
            ) : (
              pack.missing
            )}
            {got && pack.after && <p>{pack.after}</p>}
          </div>
        )}

        <div className={`fn-next${next.kind === "call" ? " lit" : ""}`}>
          <h3>{next.heading}</h3>
          <p>{next.text}</p>
          {next.kind === "call" && (
            <a className="btn au" href={next.href} target="_blank" rel="noopener noreferrer" data-booked-from={`/${page}`}>
              {next.button}
            </a>
          )}
          {next.kind === "link" && (
            <a className="btn ink" href={next.href} target="_blank" rel="noopener noreferrer">
              {next.button}
            </a>
          )}
          {next.kind === "waitlist" && (
            <>
              {wait !== "done" && (
                <button className={`btn ${pack && delivered?.url ? "quiet" : "ink"}`} type="button" onClick={joinWaitlist} disabled={wait === "sending"}>
                  {wait === "sending" ? "Adding you…" : next.button}
                </button>
              )}
              <p ref={waitStatus} tabIndex={-1} className={`msg${wait === "done" ? " ok" : waitMsg ? " bad" : ""}`} role="status">
                {wait === "done" ? next.done : waitMsg}
              </p>
            </>
          )}
          {next.note}
        </div>
      </div>
    );
  }

  const choiceBad = bad === "need";
  return (
    <form
      ref={form}
      className="fn-form"
      method="post"
      onSubmit={onSubmit}
      onChange={(e) => {
        if (e.target instanceof HTMLTextAreaElement) fit(e.target);
        if (msg) {
          setMsg("");
          setBad("");
        }
        saveDraft(page, e.currentTarget);
      }}
      noValidate
    >
      <Field name="name" label="Your name" autoComplete="name" bad={bad} msgId={msgId} />
      <Field name="email" label="Email" type="email" autoComplete="email" inputMode="email" bad={bad} msgId={msgId} />
      {fields !== "basic" && <Field name="business" label="Business name" autoComplete="organization" bad={bad} msgId={msgId} />}
      {fields === "business" && (
        <Field name="instagram" label="Instagram handle (optional)" autoComplete="off" required={false} bad={bad} msgId={msgId} />
      )}
      {fields === "application" && (
        <>
          <Field name="website" label="Website or Instagram" autoComplete="url" bad={bad} msgId={msgId} />
          <fieldset
            className="fn-choice"
            role="radiogroup"
            aria-labelledby={`${page}-need`}
            aria-invalid={choiceBad || undefined}
            aria-describedby={choiceBad ? msgId : undefined}
          >
            <legend id={`${page}-need`}>What do you need?</legend>
            <div className="fn-opts">
              {needs?.map(([value, label]) => (
                <label className="fn-opt" key={value}>
                  <input type="radio" name="need" value={value} required />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <Field name="why" label="Why should your business win?" multiline bad={bad} msgId={msgId} />
          <label className="fn-check">
            <input type="checkbox" name="marketing" value="yes" />
            <span>Send me the odd email about growing a business too. It&apos;s optional and doesn&apos;t affect your entry.</span>
          </label>
        </>
      )}
      <div className="hp" aria-hidden="true">
        <label htmlFor={`${page}-botcheck`}>Leave this empty</label>
        <input id={`${page}-botcheck`} name="botcheck" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      {/* Off until the page's code has loaded, so an early tap can't send the form the browser's own way. */}
      <button className={`btn ink${ready ? "" : " wait"}`} type="submit" disabled={!ready || state === "sending"} aria-describedby={noteId}>
        {state === "sending" ? "Sending…" : button}
      </button>
      <p id={msgId} className={`msg${msg ? " bad" : ""}`} role="status">
        {msg}
      </p>
      <small id={noteId}>{note}</small>
    </form>
  );
}

/** A field with its label inside it, which moves up out of the way once there's something typed. */
function Field({
  name,
  label,
  type = "text",
  autoComplete,
  inputMode,
  multiline,
  required = true,
  bad,
  msgId,
}: {
  name: string;
  label: string;
  type?: string;
  autoComplete?: string;
  inputMode?: "email" | "text" | "url";
  multiline?: boolean;
  required?: boolean;
  /** The field the form's message is about. */
  bad: string;
  msgId: string;
}) {
  const id = `fn-${name}`;
  const invalid = bad === name;
  const aria = { "aria-invalid": invalid || undefined, "aria-describedby": invalid ? msgId : undefined };
  return (
    <div className={`field${multiline ? " multi" : ""}`}>
      {multiline ? (
        <textarea id={id} name={name} placeholder=" " required={required} maxLength={2000} rows={4} {...aria} />
      ) : (
        <input
          id={id}
          name={name}
          type={type}
          placeholder=" "
          autoComplete={autoComplete}
          inputMode={inputMode}
          required={required}
          maxLength={type === "email" ? 200 : 120}
          autoCapitalize={type === "email" ? "none" : undefined}
          spellCheck={type === "email" ? false : undefined}
          {...aria}
        />
      )}
      <label htmlFor={id}>{label}</label>
    </div>
  );
}
