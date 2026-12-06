import { notFound } from "next/navigation";
import { BoardView, PasswordGate } from "@/components/views/BoardView";
import { boardPhotos, canUseBoard, getBoard } from "@/lib/server/boards";
import { toPhoto } from "@/lib/server/photos";

export default async function Page({ params }: PageProps<"/boards/[slug]">) {
  const board = await getBoard((await params).slug);
  if (!board) notFound();
  if (!(await canUseBoard(board))) return <PasswordGate slug={board.slug} name={board.name} />;
  const photos = (await boardPhotos(board)).map(toPhoto);
  return (
    <BoardView
      board={{ slug: board.slug, name: board.name, description: board.description, visibility: board.visibility, createdByName: board.createdByName }}
      photos={photos}
    />
  );
}
