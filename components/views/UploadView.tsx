"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { api } from "@/lib/store";
import { formatBytes, MAX_UPLOAD_BYTES } from "@/lib/types";

type Status = "checking" | "ready" | "exists" | "uploading" | "processing" | "done" | "duplicate" | "failed";
type Item = { key: string; file: File; url?: string; problem?: string; note?: string; status: Status; sha?: string; existingId?: string };

const TRIES = 4;

/** Checks the file's first bytes, so a renamed RAW or HEIC file is caught before upload. The server checks again. */
async function sniff(file: File): Promise<"image/jpeg" | "image/png" | null> {
  const b = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  return null;
}

async function sha256(file: File) {
  const d = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return Array.from(new Uint8Array(d), (b) => b.toString(16).padStart(2, "0")).join("");
}

const statusText: Record<Status, string> = {
  checking: "Checking if it's already on the site…", exists: "", ready: "", uploading: "Uploading…", processing: "Making previews…", done: "Added", duplicate: "Already on the site, added to the board", failed: "",
};

export function UploadView({ boards, albums, isAdmin, initialBoard }: { boards: { slug: string; name: string }[]; albums: string[]; isAdmin: boolean; initialBoard: string }) {
  const router = useRouter();
  const [items, setItems] = useState<Item[]>([]);
  const [over, setOver] = useState(false);
  const [target, setTarget] = useState(initialBoard || (isAdmin ? "__gallery" : ""));
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const ready = items.filter((i) => i.status === "ready" && !i.problem);
  const failed = items.filter((i) => i.status === "failed");
  const exists = items.filter((i) => i.status === "exists");
  const checking = items.some((i) => i.status === "checking");
  const finished = items.length > 0 && items.every((i) => i.problem || ["done", "duplicate", "failed", "exists"].includes(i.status));
  const toGallery = target === "__gallery";

  const patch = (key: string, p: Partial<Item>) => setItems((cur) => cur.map((i) => (i.key === key ? { ...i, ...p } : i)));

  const add = async (files: FileList | null) => {
    if (!files) return;
    const next = await Promise.all(Array.from(files).map(async (file): Promise<Item> => {
      const key = `${file.name}-${file.size}-${file.lastModified}`;
      if (file.size > MAX_UPLOAD_BYTES) return { key, file, status: "ready", problem: "Over 50 MB. Export a smaller JPG and try again." };
      if (!(await sniff(file))) return { key, file, status: "ready", problem: "Not a JPG or PNG. RAW, HEIC and other formats can't be uploaded yet." };
      return { key, file, status: "checking", url: URL.createObjectURL(file) };
    }));
    const fresh = next.filter((n) => !itemsRef.current.some((c) => c.key === n.key));
    setItems((cur) => [...cur, ...fresh.filter((n) => !cur.some((c) => c.key === n.key))]);
    const toCheck = fresh.filter((i) => i.status === "checking");
    if (!toCheck.length) return;
    // Hash a few at a time so a big batch doesn't freeze the page, then ask the site which it already has.
    const hashed: { key: string; sha: string }[] = [];
    for (let i = 0; i < toCheck.length; i += 4) {
      hashed.push(...(await Promise.all(toCheck.slice(i, i + 4).map(async (it) => ({ key: it.key, sha: await sha256(it.file) })))));
    }
    let existing: Record<string, string> = {};
    try {
      for (let i = 0; i < hashed.length; i += 500) {
        const r = await api<{ existing: Record<string, string> }>("/api/uploads/check", { method: "POST", json: { hashes: hashed.slice(i, i + 500).map((h) => h.sha) } });
        existing = { ...existing, ...r.existing };
      }
    } catch { /* if the check fails, upload everything; the server still catches duplicates */ }
    setItems((cur) => cur.map((it) => {
      const h = hashed.find((x) => x.key === it.key);
      if (!h || it.status !== "checking") return it;
      const id = existing[h.sha];
      return { ...it, sha: h.sha, status: id ? "exists" : "ready", existingId: id };
    }));
  };

  const run = async (form: FormData, todo: Item[] = ready) => {
    if (!target) return setError("Pick where these photos should go.");
    setError("");
    setRunning(true);
    const common = {
      boardSlug: toGallery ? undefined : target,
      toGallery,
      album: toGallery ? String(form.get("album") || "").trim() || undefined : undefined,
      uploadedByName: String(form.get("by") || "").trim() || undefined,
    };
    const presign = (files: Item[]) => api<{ uploads: { key: string; url: string }[] }>("/api/uploads", {
      method: "POST",
      json: { ...common, files: files.map((b) => ({ name: b.file.name, size: b.file.size, type: b.file.type || "image/jpeg" })) },
    }).then((r) => r.uploads);

    // Home connections drop now and then, so each file gets a few tries, each with a fresh upload link.
    const send = async (item: Item, first: { key: string; url: string } | undefined) => {
      let up = first;
      for (let attempt = 1; ; attempt++) {
        try {
          up ??= (await presign([item]))[0];
          patch(item.key, { status: "uploading", problem: undefined });
          const put = await fetch(up.url, { method: "PUT", body: item.file, headers: { "Content-Type": item.file.type || "image/jpeg" } });
          if (!put.ok) throw new Error(`Storage answered ${put.status}`);
          return up;
        } catch {
          if (attempt >= TRIES) throw new Error(`Couldn't reach the photo storage after ${TRIES} tries. Press Retry failed.`);
          patch(item.key, { status: "uploading", problem: undefined, note: `Connection dropped, trying again (${attempt + 1} of ${TRIES})…` });
          await new Promise((r) => setTimeout(r, 3000 * attempt));
          up = undefined;
        }
      }
    };

    try {
      // Photos already on the site aren't uploaded again. For a board, they're just added to it.
      const known = todo === ready ? exists : [];
      if (known.length && !toGallery) {
        await api(`/api/boards/${target}/photos`, { method: "POST", json: { photoIds: known.map((i) => i.existingId!), on: true } });
        for (const i of known) patch(i.key, { status: "duplicate" });
      }
      for (let i = 0; i < todo.length; i += 10) {
        const batch = todo.slice(i, i + 10);
        // If handing out links fails, each file asks for its own link inside send().
        const uploads = await presign(batch).catch(() => [] as { key: string; url: string }[]);
        const queue = batch.map((item, j) => ({ item, up: uploads[j] }));
        // Two at a time keeps a home connection steady.
        await Promise.all(Array.from({ length: 2 }, async () => {
          for (let next = queue.shift(); next; next = queue.shift()) {
            const { item } = next;
            try {
              const up = await send(item, next.up);
              patch(item.key, { status: "processing", note: undefined });
              const r = await api<{ duplicate: boolean }>("/api/uploads/complete", {
                method: "POST",
                json: { ...common, key: up.key, name: item.file.name, lastModified: item.file.lastModified },
              });
              patch(item.key, { status: r.duplicate ? "duplicate" : "done" });
            } catch (e) {
              const msg = (e as Error).message;
              patch(item.key, { status: "failed", note: undefined, problem: /networkerror|failed to fetch|load failed/i.test(msg) ? "The connection dropped. Press Retry failed." : msg });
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
              <li key={i.key} className={i.problem ? "is-bad" : ["done", "duplicate", "exists"].includes(i.status) ? "is-done" : ""}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {i.url ? <img src={i.url} alt="" /> : <span className="thumb-x" aria-hidden="true">!</span>}
                <span className="up-name">{i.file.name}<span className="meta">{i.problem ?? i.note ?? (i.status === "exists" ? (toGallery ? "Already on the site, will be skipped" : "Already on the site, won't be uploaded again") : statusText[i.status] || formatBytes(i.file.size))}</span></span>
                {(i.status === "ready" || i.status === "exists") && !running && (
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
          <button type="submit" className="btn btn-accent" disabled={(!ready.length && !(exists.length && !toGallery)) || running || checking}>
            {running ? "Uploading…" : checking ? "Checking for duplicates…" : !ready.length && exists.length && !toGallery ? "Add them to the board" : `Upload ${ready.length || ""} ${ready.length === 1 ? "photo" : "photos"}`}
          </button>
          {exists.length > 0 && !running && (
            <p className="meta" role="status">
              {exists.length} of {items.length} {exists.length === 1 ? "is" : "are"} already on the site and won&rsquo;t be uploaded again.
            </p>
          )}
          {failed.length > 0 && !running && (
            <button
              type="button"
              className="btn"
              onClick={(e) => {
                const retry = failed.map((i) => ({ ...i, status: "ready" as const, problem: undefined }));
                setItems((cur) => cur.map((i) => retry.find((r) => r.key === i.key) ?? i));
                run(new FormData(e.currentTarget.form!), retry);
              }}
            >
              Retry failed ({failed.length})
            </button>
          )}
          {error && <p className="form-error" role="alert">{error}</p>}
          {finished && !failed.length && !running && target && (
            <p className="notice" role="status">
              Done. <Link href={toGallery ? "/gallery" : `/boards/${target}`}>{toGallery ? "See the gallery" : "See the board"}</Link>
            </p>
          )}
        </form>
      </div>
    </>
  );
}
