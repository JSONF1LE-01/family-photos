/**
 * Bulk-adds a folder of JPG/PNG files to the main gallery.
 *   npm run import -- ./samples --album "Lake trip"
 * Files already on the site (same contents) are skipped.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { ingest, RejectedUpload } from "../lib/server/photos";

const args = process.argv.slice(2);
const dir = args.find((a) => !a.startsWith("--"));
const albumIdx = args.indexOf("--album");
const album = albumIdx >= 0 ? args[albumIdx + 1] : null;
if (!dir) {
  console.error('Usage: npm run import -- <folder> [--album "Name"]');
  process.exit(1);
}

const files = readdirSync(dir).filter((f) => /\.(jpe?g|png)$/i.test(f)).sort();
let added = 0, skipped = 0;
for (const f of files) {
  const path = join(dir, f);
  try {
    const { duplicate } = await ingest(readFileSync(path), { fileName: f, source: "owner", album, takenAt: statSync(path).mtime });
    duplicate ? skipped++ : added++;
    console.log(`${duplicate ? "skip" : "added"}  ${f}`);
  } catch (e) {
    if (e instanceof RejectedUpload) console.log(`refused ${f}: ${e.message}`);
    else throw e;
  }
}
console.log(`\n${added} added, ${skipped} already there.`);
process.exit(0);
