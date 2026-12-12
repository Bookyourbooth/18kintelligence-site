import { FunnelPage, funnelMetadata } from "@/components/funnel-page";

/** /prompt: an Instagram DM page. Its copy, pack and next step are in src/funnels.ts. */
export const metadata = funnelMetadata("prompt");

export default function Page() {
  return <FunnelPage slug="prompt" />;
}
