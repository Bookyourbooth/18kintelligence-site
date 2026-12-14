import { CURRENCY, dropBySlug, dropPrice, productBySlug, site } from "@/content";
import { saleMetadata } from "@/lib/meta-server";
import { accessUrl, stripe } from "@/lib/server";

/**
 * Starts Stripe Checkout for one pack or drop and returns its URL.
 *
 * Prices come from content.ts on the server, never from the browser, so a
 * visitor can't edit the amount they pay. A pack only sells once it is
 * marked live and has an access link to deliver. A drop (site.drops) sells
 * as a pre-order at its pre-order price until it comes out, then at its full
 * price once its access link is set.
 *
 * For a buyer who said yes to advertising cookies, the checkout also keeps
 * what the webhook needs to report the sale to Meta (lib/meta-server).
 */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const slug = typeof body.slug === "string" ? body.slug : "";
  const product = productBySlug(slug);
  const drop = product ? undefined : dropBySlug(slug);
  if (!product && !drop) return Response.json({ error: "That product isn't available." }, { status: 404 });

  let item: { slug: string; name: string; description: string; amount: number; currency: string; preorder: boolean; back: string };
  if (product) {
    if (!product.live || !accessUrl(product.slug)) {
      return Response.json({ error: `${product.name} isn't on sale yet. Join the waitlist to hear when it is.` }, { status: 409 });
    }
    item = { slug: product.slug, name: product.name, description: product.summary, amount: product.price, currency: CURRENCY, preorder: false, back: "#products" };
  } else {
    const d = drop!;
    const { amount, preorder } = dropPrice(d);
    if (!preorder && !accessUrl(d.slug)) {
      return Response.json({ error: `${d.name} isn't ready yet. Join the waitlist and I'll email you the moment it is.` }, { status: 409 });
    }
    item = {
      slug: d.slug,
      name: preorder ? `${d.name} (pre-order)` : d.name,
      description: preorder ? `${d.summary} It drops on ${d.day}, and I'll email it to you that day.` : d.summary,
      amount,
      currency: d.currency,
      preorder,
      back: `#${d.slug}`,
    };
  }

  if (!stripe) {
    console.error("checkout: STRIPE_SECRET_KEY is not set");
    return Response.json({ error: "Checkout is paused for a moment. Please try again shortly." }, { status: 503 });
  }

  const origin = new URL(request.url).origin;
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? origin;
  try {
    const session = await stripe.checkout.sessions.create({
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
    });
    return Response.json({ url: session.url });
  } catch (err) {
    console.error("checkout: session failed", err);
    return Response.json({ error: `We couldn't start checkout for ${site.name}. Please try again.` }, { status: 502 });
  }
}
