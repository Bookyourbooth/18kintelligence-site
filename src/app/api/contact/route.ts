import { esc, layout, mailer } from "@/lib/server";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * "Send me a question" on the homepage: the visitor's question goes to Kwame (OWNER_EMAIL) with their
 * address as the reply-to, so he answers from his own inbox and can move it to a call. Nothing is
 * saved and nobody is added to a list. The visitor gets no email from here, only the message on the page.
 */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  if (body.website) return Response.json({ ok: true }); // honeypot

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase().slice(0, 200) : "";
  const name = typeof body.name === "string" ? body.name.trim().slice(0, 100) : "";
  const message = typeof body.message === "string" ? body.message.trim().slice(0, 4000) : "";
  if (!EMAIL.test(email)) return Response.json({ error: "Enter a valid email address, like you@example.com." }, { status: 422 });
  if (message.length < 2) return Response.json({ error: "Write your question first." }, { status: 422 });

  const m = mailer();
  if (!m || !m.ownerTo) {
    console.error("contact: RESEND_API_KEY or OWNER_EMAIL is not set");
    return Response.json({ error: "Sending is paused for a moment. Please try again shortly." }, { status: 503 });
  }

  const sent = await m.resend.emails.send({
    from: m.from,
    to: m.ownerTo,
    replyTo: email,
    subject: `Question from ${name || email} (18kintelligence.com)`,
    html: layout(
      `<p><b>${esc(name || "Someone")}</b> (${esc(email)}) asked on the website:</p><p style="white-space:pre-wrap">${esc(message)}</p><p>Reply to this email to answer them.</p>`,
    ),
  });
  if (sent.error) {
    console.error("contact: email failed", sent.error);
    return Response.json({ error: "Your question didn't send. Please try again." }, { status: 502 });
  }
  return Response.json({ ok: true });
}
