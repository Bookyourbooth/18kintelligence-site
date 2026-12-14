import { FunnelPage, funnelMetadata } from "@/components/funnel-page";

/** /system: an Instagram DM page. Its copy, pack and next step are in src/funnels.ts. */
export const metadata = funnelMetadata("system");

export default function Page() {
  return <FunnelPage slug="system" />;
}
