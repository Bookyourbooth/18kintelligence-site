import { FunnelPage, funnelMetadata } from "@/components/funnel-page";

/** /growth: an Instagram DM page. Its copy, pack and next step are in src/funnels.ts. */
export const metadata = funnelMetadata("growth");

export default function Page() {
  return <FunnelPage slug="growth" />;
}
