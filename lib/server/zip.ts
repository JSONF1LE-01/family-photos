import "server-only";
import { ZipArchive } from "archiver";
import { once } from "node:events";
import { PassThrough, Readable } from "node:stream";
import type { PhotoRow } from "./db/schema";
import { getStream } from "./s3";

/** Streams originals into a zip one at a time, so memory stays flat however many photos are picked. */
export function zipResponse(rows: PhotoRow[], name: string) {
  const archive = new ZipArchive({ store: true });
  const out = new PassThrough();
  archive.pipe(out);

  (async () => {
    const used = new Map<string, number>();
    for (const p of rows) {
      const n = used.get(p.fileName) ?? 0;
      used.set(p.fileName, n + 1);
      const entry = n ? p.fileName.replace(/(\.[^.]+)?$/, ` (${n + 1})$1`) : p.fileName;
      archive.append(await getStream(p.originalKey), { name: entry });
      await once(archive, "entry");
    }
    await archive.finalize();
  })().catch((err) => archive.abort() && out.destroy(err));

  return new Response(Readable.toWeb(out) as ReadableStream, {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${name.replace(/[^\w.-]+/g, "-")}.zip"`,
      "Cache-Control": "no-store",
    },
  });
}

export const MAX_ZIP_PHOTOS = 300;
