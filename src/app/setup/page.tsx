import { FunnelPage, funnelMetadata } from "@/components/funnel-page";

/** /setup: an Instagram DM page for the free Claude Code starter kit. Its copy, pack and next step are in src/funnels.ts. */
export const metadata = funnelMetadata("setup");

export default function Page() {
  return <FunnelPage slug="setup" />;
}
