import { FunnelPage, funnelMetadata } from "@/components/funnel-page";

/** /content: an Instagram DM page for the free $39 content stack pack. Its copy, pack and next step are in src/funnels.ts. */
export const metadata = funnelMetadata("content");

export default function Page() {
  return <FunnelPage slug="content" />;
}
