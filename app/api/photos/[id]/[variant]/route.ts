import { getVisiblePhoto } from "@/lib/server/photos";
import { presignGet } from "@/lib/server/s3";

// Images are never public links: each request checks access, then redirects to a signed URL valid for an hour.
export async function GET(_req: Request, ctx: RouteContext<"/api/photos/[id]/[variant]">) {
  const { id, variant } = await ctx.params;
  const photo = await getVisiblePhoto(id);
  if (!photo) return new Response("Not found", { status: 404 });

  let url: string;
  if (variant === "thumb") url = await presignGet(photo.thumbKey);
  else if (variant === "web") url = await presignGet(photo.webKey);
  else if (variant === "download") url = await presignGet(photo.originalKey, { downloadName: photo.fileName });
  else return new Response("Not found", { status: 404 });

  return new Response(null, {
    status: 302,
    // Let the browser reuse the redirect for a while so thumbnails don't re-sign on every scroll.
    headers: { Location: url, "Cache-Control": variant === "download" ? "no-store" : "private, max-age=1800" },
  });
}
