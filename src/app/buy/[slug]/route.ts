import { clubPlan } from "@/club";
import { dropBySlug, productBySlug } from "@/content";
import { startCheckout } from "@/lib/checkout";

/**
 * A direct pay link for PDFs, emails and bios: 18kintelligence.com/buy/<slug> goes straight to Stripe
 * Checkout. If it can't sell right now (not out yet, checkout paused), it lands on that item on the homepage
 * instead, where the visitor can join the waitlist or try again.
 */
export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const result = await startCheckout(slug, request);
  if ("url" in result) return Response.redirect(result.url, 303);
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? new URL(request.url).origin;
  if (clubPlan(slug)) return Response.redirect(`${base}/club`, 303);
  const known = Boolean(productBySlug(slug) || dropBySlug(slug));
  return Response.redirect(`${base}/${known ? `#${slug}` : "#learn"}`, 303);
}
