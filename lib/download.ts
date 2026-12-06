"use client";

import JSZip from "jszip";
import type { Photo } from "./data";

export async function downloadZip(list: Photo[], name: string, onProgress?: (done: number) => void) {
  const zip = new JSZip();
  let done = 0;
  for (const p of list) {
    const blob = await fetch(p.src).then((r) => r.blob());
    zip.file(p.file, blob);
    onProgress?.(++done);
  }
  const out = await zip.generateAsync({ type: "blob" });
  const url = URL.createObjectURL(out);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${name}.zip`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
