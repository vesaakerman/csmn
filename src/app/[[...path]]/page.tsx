import { getCatalog } from "@/lib/catalog";
import { CommunityApp } from "@/components/community-app";
export const dynamic = "force-dynamic";
export default async function Page() {
  return <CommunityApp catalog={await getCatalog()} />;
}
