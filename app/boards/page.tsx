import { BoardsView } from "@/components/views/BoardsView";
import { listPrivateBoards, listPublicBoards } from "@/lib/server/boards";

export default async function Page() {
  const [boards, priv] = await Promise.all([listPublicBoards(), listPrivateBoards()]);
  return <BoardsView boards={boards} privateCount={priv.length} />;
}
