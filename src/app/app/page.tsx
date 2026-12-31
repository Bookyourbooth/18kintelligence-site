import { FunnelPage, funnelMetadata } from "@/components/funnel-page";

/** /app: an Instagram DM page for the free app starter kit. Its copy, pack and next step are in src/funnels.ts. */
export const metadata = funnelMetadata("app");

export default function Page() {
  return <FunnelPage slug="app" />;
}
