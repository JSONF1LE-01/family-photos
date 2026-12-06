import { PrivateView } from "@/components/views/PrivateView";
import { listPrivateBoards } from "@/lib/server/boards";

export default async function Page() {
  const boards = await listPrivateBoards();
  return <PrivateView boards={boards.map((b) => ({ slug: b.slug, name: b.name, createdByName: b.createdByName, unlocked: b.unlocked }))} />;
}
