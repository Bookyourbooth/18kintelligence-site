import { startCheckout } from "@/lib/checkout";

/** The Buy and Pre-order buttons: starts Stripe Checkout for one pack or drop and returns its URL (lib/checkout). */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const result = await startCheckout(typeof body.slug === "string" ? body.slug : "", request);
  return "url" in result ? Response.json({ url: result.url }) : Response.json({ error: result.error }, { status: result.status });
}
