import { FunnelPage, funnelMetadata } from "@/components/funnel-page";

/** /learn: an Instagram DM page. Its copy, pack and next step are in src/funnels.ts. */
export const metadata = funnelMetadata("learn");

export default function Page() {
  return <FunnelPage slug="learn" />;
}
