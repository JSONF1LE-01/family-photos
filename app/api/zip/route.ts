import { inArray } from "drizzle-orm";
import { db, schema } from "@/lib/server/db";
import { fail } from "@/lib/server/http";
import { visiblePhotoIds } from "@/lib/server/photos";
import { MAX_ZIP_PHOTOS, zipResponse } from "@/lib/server/zip";

export const maxDuration = 300;

/** Posted from a plain form so the browser streams the zip straight to disk. */
export async function POST(req: Request) {
  const form = await req.formData();
  const ids = String(form.get("ids") || "").split(",").filter((s) => /^[0-9a-f-]{36}$/i.test(s));
  if (!ids.length) return fail(400, "Pick at least one photo.");
  if (ids.length > MAX_ZIP_PHOTOS) return fail(400, `Pick ${MAX_ZIP_PHOTOS} photos or fewer per zip.`);
  const visible = await visiblePhotoIds(ids);
  const rows = (await db.select().from(schema.photos).where(inArray(schema.photos.id, [...visible])))
    .sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
  if (!rows.length) return fail(404, "Those photos aren't available.");
  return zipResponse(rows, `photos-${rows.length}`);
}
