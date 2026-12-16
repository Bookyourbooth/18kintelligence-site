import { FunnelPage, funnelMetadata } from "@/components/funnel-page";

/** /roadmap: an Instagram DM page for the free AI roadmap pack. Its copy, pack and next step are in src/funnels.ts. */
export const metadata = funnelMetadata("roadmap");

export default function Page() {
  return <FunnelPage slug="roadmap" />;
}
