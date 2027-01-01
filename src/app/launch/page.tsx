import { FunnelPage, funnelMetadata } from "@/components/funnel-page";

/** /launch: an Instagram DM page for the free app launch starter kit. Its copy, pack and next step are in src/funnels.ts. */
export const metadata = funnelMetadata("launch");

export default function Page() {
  return <FunnelPage slug="launch" />;
}
