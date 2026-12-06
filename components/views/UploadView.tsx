"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { api } from "@/lib/store";
import { formatBytes, MAX_UPLOAD_BYTES } from "@/lib/types";

type Status = "ready" | "uploading" | "processing" | "done" | "duplicate" | "failed";
type Item = { key: string; file: File; url?: string; problem?: string; status: Status };

/** Checks the file's first bytes, so a renamed RAW or HEIC file is caught before upload. The server checks again. */
async function sniff(file: File): Promise<"image/jpeg" | "image/png" | null> {
  const b = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  return null;
}

const statusText: Record<Status, string> = {
  ready: "", uploading: "Uploading…", processing: "Making previews…", done: "Added", duplicate: "Already on the site, added to the board", failed: "",
};

export function UploadView({ boards, albums, isAdmin, initialBoard }: { boards: { slug: string; name: string }[]; albums: string[]; isAdmin: boolean; initialBoard: string }) {
  const router = useRouter();
  const [items, setItems] = useState<Item[]>([]);
  const [over, setOver] = useState(false);
  const [target, setTarget] = useState(initialBoard || (isAdmin ? "__gallery" : ""));
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const ready = items.filter((i) => i.status === "ready" && !i.problem);
  const finished = items.length > 0 && items.every((i) => i.problem || ["done", "duplicate", "failed"].includes(i.status));
  const toGallery = target === "__gallery";

  const patch = (key: string, p: Partial<Item>) => setItems((cur) => cur.map((i) => (i.key === key ? { ...i, ...p } : i)));

  const add = async (files: FileList | null) => {
    if (!files) return;
    const next = await Promise.all(Array.from(files).map(async (file): Promise<Item> => {
      const key = `${file.name}-${file.size}-${file.lastModified}`;
      if (file.size > MAX_UPLOAD_BYTES) return { key, file, status: "ready", problem: "Over 50 MB. Export a smaller JPG and try again." };
      if (!(await sniff(file))) return { key, file, status: "ready", problem: "Not a JPG or PNG. RAW, HEIC and other formats can't be uploaded yet." };
      return { key, file, status: "ready", url: URL.createObjectURL(file) };
    }));
    setItems((cur) => [...cur, ...next.filter((n) => !cur.some((c) => c.key === n.key))]);
  };

  const run = async (form: FormData) => {
    if (!target) return setError("Pick where these photos should go.");
    setError("");
    setRunning(true);
    const common = {
      boardSlug: toGallery ? undefined : target,
      toGallery,
      album: toGallery ? String(form.get("album") || "").trim() || undefined : undefined,
      uploadedByName: String(form.get("by") || "").trim() || undefined,
    };
    try {
      for (let i = 0; i < ready.length; i += 10) {
        const batch = ready.slice(i, i + 10);
        const { uploads } = await api<{ uploads: { key: string; url: string }[] }>("/api/uploads", {
          method: "POST",
          json: { ...common, files: batch.map((b) => ({ name: b.file.name, size: b.file.size, type: b.file.type || "image/jpeg" })) },
        });
        // Three at a time keeps a home connection responsive.
        const queue = batch.map((item, j) => ({ item, up: uploads[j] }));
        await Promise.all(Array.from({ length: 3 }, async () => {
          for (let next = queue.shift(); next; next = queue.shift()) {
            const { item, up } = next;
            try {
              patch(item.key, { status: "uploading" });
              const put = await fetch(up.url, { method: "PUT", body: item.file, headers: { "Content-Type": item.file.type || "image/jpeg" } });
              if (!put.ok) throw new Error("The upload was interrupted. Try again.");
              patch(item.key, { status: "processing" });
              const r = await api<{ duplicate: boolean }>("/api/uploads/complete", {
                method: "POST",
                json: { ...common, key: up.key, name: item.file.name, lastModified: item.file.lastModified },
              });
              patch(item.key, { status: r.duplicate ? "duplicate" : "done" });
            } catch (e) {
              patch(item.key, { status: "failed", problem: (e as Error).message });
            }
          }
        }));
      }
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setRunning(false);
    }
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
              <li key={i.key} className={i.problem ? "is-bad" : i.status === "done" || i.status === "duplicate" ? "is-done" : ""}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {i.url ? <img src={i.url} alt="" /> : <span className="thumb-x" aria-hidden="true">!</span>}
                <span className="up-name">{i.file.name}<span className="meta">{i.problem ?? (statusText[i.status] || formatBytes(i.file.size))}</span></span>
                {i.status === "ready" && !running && (
                  <button type="button" className="btn btn-quiet" onClick={() => setItems((c) => c.filter((x) => x.key !== i.key))}>Remove</button>
                )}
              </li>
            ))}
          </ul>
        )}

        <form className="form upload-form" onSubmit={(e) => { e.preventDefault(); run(new FormData(e.currentTarget)); }}>
          <label>Add to
            <select value={target} onChange={(e) => setTarget(e.target.value)}>
              <option value="" disabled>Pick a board</option>
              {isAdmin && <option value="__gallery">Main gallery</option>}
              {boards.map((b) => <option key={b.slug} value={b.slug}>{b.name}</option>)}
            </select>
          </label>
          {boards.length === 0 && !isAdmin && <p className="meta">There are no boards yet. <Link href="/boards">Make one first</Link>.</p>}
          {toGallery && (
            <label>Album <span className="optional">optional</span>
              <input name="album" list="albums" placeholder="Lake trip" maxLength={80} />
              <datalist id="albums">{albums.map((a) => <option key={a} value={a} />)}</datalist>
            </label>
          )}
          <label>Your name<input name="by" placeholder="Shown as who added them" maxLength={60} /></label>
          <button type="submit" className="btn btn-accent" disabled={!ready.length || running}>
            {running ? "Uploading…" : `Upload ${ready.length || ""} ${ready.length === 1 ? "photo" : "photos"}`}
          </button>
          {error && <p className="form-error" role="alert">{error}</p>}
          {finished && !running && target && (
            <p className="notice" role="status">
              Done. <Link href={toGallery ? "/" : `/boards/${target}`}>{toGallery ? "See the gallery" : "See the board"}</Link>
            </p>
          )}
        </form>
      </div>
    </>
  );
}
