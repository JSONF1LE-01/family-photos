import { notFound } from "next/navigation";
import { Viewer } from "@/components/views/Viewer";
import { boardPhotos, canUseBoard, getBoard } from "@/lib/server/boards";
import { getVisiblePhoto, listGallery, toPhoto } from "@/lib/server/photos";

export default async function Page({ params, searchParams }: PageProps<"/photo/[id]">) {
  const { id } = await params;
  const from = (await searchParams).from;
  const row = await getVisiblePhoto(id);
  if (!row) notFound();

  const board = typeof from === "string" ? await getBoard(from) : null;
  const useBoard = board && (await canUseBoard(board));
  const list = useBoard ? (await boardPhotos(board)).map(toPhoto) : await listGallery();
  const inList = list.some((p) => p.id === id);

  return (
    <Viewer
      photo={toPhoto(row)}
      list={inList ? list : [toPhoto(row)]}
      board={useBoard ? { slug: board.slug, name: board.name } : null}
    />
  );
}
