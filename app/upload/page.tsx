"use client";

import { useRef, useState } from "react";
import { formatBytes } from "@/lib/data";
import { useStore } from "@/lib/store";

type Item = { key: string; name: string; size: number; url?: string; problem?: string };
const MAX = 50 * 1024 * 1024;

/** Checks the file's first bytes, so a renamed RAW or HEIC file is still caught. */
async function sniff(file: File): Promise<"jpg" | "png" | null> {
  const b = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "png";
  return null;
}

export default function Upload() {
  const { boards, unlocked } = useStore();
  const [items, setItems] = useState<Item[]>([]);
  const [over, setOver] = useState(false);
  const [sent, setSent] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const good = items.filter((i) => !i.problem);
  const targets = boards.filter((b) => b.visibility === "public" || unlocked.has(b.slug));

  const add = async (files: FileList | null) => {
    if (!files) return;
    setSent(false);
    const next = await Promise.all(Array.from(files).map(async (f): Promise<Item> => {
      const key = `${f.name}-${f.size}-${f.lastModified}`;
      if (f.size > MAX) return { key, name: f.name, size: f.size, problem: "Over 50 MB. Export a smaller JPG and try again." };
      const kind = await sniff(f);
      if (!kind) return { key, name: f.name, size: f.size, problem: "Not a JPG or PNG. RAW, HEIC and other formats can't be uploaded yet." };
      return { key, name: f.name, size: f.size, url: URL.createObjectURL(f) };
    }));
    setItems((cur) => [...cur, ...next.filter((n) => !cur.some((c) => c.key === n.key))]);
  };

  return (
    <>
      <section className="intro">
        <h1>Add photos</h1>
        <p>JPG and PNG files up to 50 MB each. They go onto the board you pick, with your name on them.</p>
      </section>
      <div className="upload">
        <div
          className={`dropzone${over ? " is-over" : ""}`}
          onDragOver={(e) => { e.preventDefault(); setOver(true); }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => { e.preventDefault(); setOver(false); add(e.dataTransfer.files); }}
        >
          <p><strong>Drop photos here</strong></p>
          <p className="meta">or</p>
          <button type="button" className="btn" onClick={() => input.current?.click()}>Choose files</button>
          <input ref={input} type="file" accept="image/jpeg,image/png,.jpg,.jpeg,.png" multiple hidden onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
        </div>

        {items.length > 0 && (
          <ul className="upload-list">
            {items.map((i) => (
              <li key={i.key} className={i.problem ? "is-bad" : ""}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {i.url ? <img src={i.url} alt="" /> : <span className="thumb-x" aria-hidden="true">!</span>}
                <span className="up-name">{i.name}<span className="meta">{i.problem ?? formatBytes(i.size)}</span></span>
                <button type="button" className="btn btn-quiet" onClick={() => setItems((c) => c.filter((x) => x.key !== i.key))}>Remove</button>
              </li>
            ))}
          </ul>
        )}

        <form className="form upload-form" onSubmit={(e) => { e.preventDefault(); setSent(true); }}>
          <label>Add to board
            <select name="board" defaultValue="">
              <option value="" disabled>Pick a board</option>
              {targets.map((b) => <option key={b.slug} value={b.slug}>{b.name}</option>)}
            </select>
          </label>
          <label>Your name<input name="by" placeholder="Shown as who added them" /></label>
          <button type="submit" className="btn btn-accent" disabled={!good.length}>
            Upload {good.length || ""} {good.length === 1 ? "photo" : "photos"}
          </button>
          {sent && <p className="notice" role="status">This is the design preview, so nothing was uploaded. Uploading will work once the TrueNAS storage is connected.</p>}
        </form>
      </div>
    </>
  );
}
