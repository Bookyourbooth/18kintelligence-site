import { FunnelPage, funnelMetadata } from "@/components/funnel-page";

/** /shotlist: an Instagram DM page for the free shot list pack. Its copy, pack and next step are in src/funnels.ts. */
export const metadata = funnelMetadata("shotlist");

export default function Page() {
  return <FunnelPage slug="shotlist" />;
}
