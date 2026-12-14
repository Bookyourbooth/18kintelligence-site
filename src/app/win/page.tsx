import { FunnelPage, funnelMetadata } from "@/components/funnel-page";

/** /win: an Instagram DM page. Its copy, pack and next step are in src/funnels.ts. */
export const metadata = funnelMetadata("win");

export default function Page() {
  return <FunnelPage slug="win" />;
}
