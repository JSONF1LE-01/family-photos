import { UploadView } from "@/components/views/UploadView";
import { saveTargets } from "@/lib/server/boards";
import { listAlbums } from "@/lib/server/photos";
import { isAdmin } from "@/lib/server/session";

export default async function Page({ searchParams }: PageProps<"/upload">) {
  const [boards, albums, admin] = await Promise.all([saveTargets([]), listAlbums(), isAdmin()]);
  const board = (await searchParams).board;
  return <UploadView boards={boards.map((b) => ({ slug: b.slug, name: b.name }))} albums={albums} isAdmin={admin} initialBoard={typeof board === "string" ? board : ""} />;
}
