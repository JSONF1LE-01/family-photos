import { Gallery } from "@/components/views/Gallery";
import { listAlbums, listGallery } from "@/lib/server/photos";

export default async function Page() {
  const [photos, albums] = await Promise.all([listGallery(), listAlbums()]);
  return <Gallery photos={photos} albums={albums} />;
}
