import { Feed } from "@/components/views/Feed";
import { listFeed } from "@/lib/server/feed";

export default async function Page() {
  return <Feed items={await listFeed()} />;
}
