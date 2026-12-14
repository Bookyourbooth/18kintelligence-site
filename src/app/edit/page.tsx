import { FunnelPage, funnelMetadata } from "@/components/funnel-page";

/** /edit: an Instagram DM page. Its copy, pack and next step are in src/funnels.ts. */
export const metadata = funnelMetadata("edit");

export default function Page() {
  return <FunnelPage slug="edit" />;
}
