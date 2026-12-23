import { clubPortalUrl } from "@/lib/club";

export const dynamic = "force-dynamic";

/** Where members cancel or change their card: sends them to Stripe's page, which signs them in by email. */
export async function GET(request: Request) {
  const url = await clubPortalUrl().catch((err) => {
    console.error("club: portal failed", err);
    return null;
  });
  return Response.redirect(url ?? new URL("/club#cancel", process.env.NEXT_PUBLIC_SITE_URL ?? request.url), 303);
}
