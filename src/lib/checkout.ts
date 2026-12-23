import type Stripe from "stripe";
import { clubPlan } from "@/club";
import { CURRENCY, dropBySlug, dropPrice, productBySlug } from "@/content";
import { startClubCheckout } from "@/lib/club";
import { saleMetadata } from "@/lib/meta-server";
import { accessUrl, stripe } from "@/lib/server";

export type CheckoutResult = { url: string } | { error: string; status: number };

/**
 * Starts Stripe Checkout for one pack or drop. Used by the Buy and Pre-order buttons (api/checkout) and by
 * the direct links in PDFs and emails (/buy/<slug>).
 *
 * Prices come from content.ts on the server, never from the browser, so a visitor can't edit the amount they
 * pay. A pack only sells once it is marked live and has an access link to deliver. A drop (site.drops) sells
 * as a pre-order at its pre-order price until it comes out, then at its full price once its access link is set.
 *
 * `shown` is the price on the button they pressed. Only the Club uses it (lib/club), because its price goes up by itself.
 *
 * For a buyer who said yes to advertising cookies, the checkout also keeps what the webhook needs to report
 * the sale to Meta (lib/meta-server).
 *
 * Refunds (the /refunds page): a pre-order can be refunded in full until it comes out, and nothing once the buyer
 * has it. That only holds under UK law if the buyer agrees, before paying, that access starts on delivery and
 * their 14-day right to cancel ends then. So checkout asks for that with Stripe's terms tick box. Stripe refuses
 * the tick box until a terms of service URL is saved in the Dashboard's public details; until then checkout still
 * works and shows the policy beside the pay button instead.
 */
export async function startCheckout(slug: string, request: Request, shown?: number): Promise<CheckoutResult> {
  if (clubPlan(slug)) return startClubCheckout(slug, request, shown);
  const product = productBySlug(slug);
  const drop = product ? undefined : dropBySlug(slug);
  if (!product && !drop) return { error: "That product isn't available.", status: 404 };

  let item: { slug: string; name: string; description: string; amount: number; currency: string; preorder: boolean; back: string };
  if (product) {
    if (!product.live || !accessUrl(product.slug)) {
      return { error: `${product.name} isn't on sale yet. Join the waitlist to hear when it is.`, status: 409 };
    }
    item = { slug: product.slug, name: product.name, description: product.summary, amount: product.price, currency: CURRENCY, preorder: false, back: `#${product.slug}` };
  } else {
    const d = drop!;
    const { amount, preorder } = dropPrice(d);
    if (!preorder && !accessUrl(d.slug)) {
      return { error: `${d.name} isn't ready yet. Join the waitlist and I'll email you the moment it is.`, status: 409 };
    }
    item = {
      slug: d.slug,
      name: preorder ? `${d.name} (pre-order)` : d.name,
      description: preorder ? `${d.summary} It drops on ${d.day}, and I'll email it to you that day. Full refund any time before then.` : d.summary,
      amount,
      currency: d.currency,
      preorder,
      back: `#${d.slug}`,
    };
  }

  if (!stripe) {
    console.error("checkout: STRIPE_SECRET_KEY is not set");
    return { error: "Checkout is paused for a moment. Please try again shortly.", status: 503 };
  }

  const base = process.env.NEXT_PUBLIC_SITE_URL ?? new URL(request.url).origin;
  const policy = `${base}/refunds`;
  const agree = item.preorder
    ? `I agree to the [refund policy](${policy}): a full refund any time before it comes out, and no refunds once I have it, because my 14-day right to cancel ends when it's delivered.`
    : `I want access straight away. I agree to the [refund policy](${policy}): no refunds once I have it, because my 14-day right to cancel ends when it's delivered.`;
  const params: Stripe.Checkout.SessionCreateParams = {
    mode: "payment",
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: item.currency,
          unit_amount: item.amount,
          product_data: { name: item.name, description: item.description },
        },
      },
    ],
    metadata: { slug: item.slug, preorder: item.preorder ? "yes" : "no", ...saleMetadata(request) },
    customer_creation: "always",
    allow_promotion_codes: true,
    success_url: `${base}/thanks?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${base}/${item.back}`,
  };
  try {
    let session: Stripe.Checkout.Session;
    try {
      session = await stripe.checkout.sessions.create({
        ...params,
        consent_collection: { terms_of_service: "required" },
        custom_text: { terms_of_service_acceptance: { message: agree } },
      });
    } catch (err) {
      const e = err as { type?: string; message?: string };
      if (e.type !== "StripeInvalidRequestError" || !/terms of service/i.test(e.message ?? "")) throw err;
      console.error(`checkout: no tick box, because Stripe has no terms of service URL. Save ${policy} in Dashboard > Settings > Public details.`);
      session = await stripe.checkout.sessions.create({
        ...params,
        custom_text: { submit: { message: `By paying, you agree to the refund policy at ${policy}` } },
      });
    }
    if (!session.url) throw new Error("Stripe returned no checkout URL");
    return { url: session.url };
  } catch (err) {
    console.error("checkout: session failed", err);
    return { error: "We couldn't start checkout. Please try again.", status: 502 };
  }
}
