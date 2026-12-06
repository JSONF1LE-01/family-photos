// Scans public/photos for JPG and PNG files and writes lib/photos.json.
// Drop your own photos into public/photos, then run: npm run photos
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { imageSize } from "image-size";

const dir = "public/photos";
const files = readdirSync(dir).filter((f) => /\.(jpe?g|png)$/i.test(f)).sort();
const photos = files.map((file, i) => {
  const buf = readFileSync(`${dir}/${file}`);
  const { width, height } = imageSize(buf);
  return {
    id: String(i + 1),
    file,
    width,
    height,
    bytes: buf.length,
    title: file.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " "),
  };
});
writeFileSync("lib/photos.json", JSON.stringify(photos, null, 1));
console.log(`Indexed ${photos.length} photos into lib/photos.json`);
