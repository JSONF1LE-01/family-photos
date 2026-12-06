"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { DownloadIcon, LockIcon } from "@/components/Icons";
import { GridToolbar, PhotoGrid } from "@/components/PhotoGrid";
import { api, editTokens, useStore } from "@/lib/store";
import { formatBytes, type Photo } from "@/lib/types";

type Board = { slug: string; name: string; description: string; visibility: "public" | "private"; createdByName: string };

export function BoardView({ board, photos }: { board: Board; photos: Photo[] }) {
  const router = useRouter();
  const { isAdmin } = useStore();
  const [token, setToken] = useState<string | null>(null);
  useEffect(() => setToken(editTokens.get(board.slug)), [board.slug]);
  const total = photos.reduce((n, p) => n + p.bytes, 0);
  const isPrivate = board.visibility === "private";

  return (
    <>
      <section className="intro intro-row">
        <div>
          <p className="crumb"><Link href={isPrivate ? "/private" : "/boards"}>{isPrivate ? "Private boards" : "Boards"}</Link></p>
          <h1>{isPrivate && <span className="lock-inline" title="Private"><LockIcon /></span>}{board.name}</h1>
          <p>{board.description ? <>{board.description} <span className="meta">Made by {board.createdByName}.</span></> : `Made by ${board.createdByName}.`}</p>
        </div>
        {photos.length > 0 && (
          <a className="btn btn-accent" href={`/api/boards/${board.slug}/zip`}><DownloadIcon /> Download board ({formatBytes(total)})</a>
        )}
      </section>
      <GridToolbar photos={photos}><p className="meta">{photos.length} {photos.length === 1 ? "photo" : "photos"}</p></GridToolbar>
      <PhotoGrid photos={photos} from={board.slug} empty="Nothing on this board yet. Save photos from the gallery, or upload your own to it." />
      {(token || isAdmin) && (
        <p className="aside-note">
          {token ? "You made this board, so you can delete it. " : ""}
          <button
            type="button"
            className="link-button danger"
            onClick={async () => {
              if (!window.confirm(`Delete the board "${board.name}"? The photos stay on the site.`)) return;
              await api(`/api/boards/${board.slug}`, { method: "DELETE", headers: token ? { "x-edit-token": token } : {} });
              router.push(isPrivate ? "/private" : "/boards");
              router.refresh();
            }}
          >
            Delete board
          </button>
        </p>
      )}
    </>
  );
}

export function PasswordGate({ slug, name }: { slug: string; name: string }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <section className="gate">
      <span className="lock-badge lg"><LockIcon /></span>
      <h1>{name}</h1>
      <p>This board is private. Enter its password to see the photos.</p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError("");
          try {
            await api(`/api/boards/${slug}/unlock`, { method: "POST", json: { password: String(new FormData(e.currentTarget).get("pw") || "") } });
            router.refresh();
          } catch (err) {
            setError((err as Error).message);
            setBusy(false);
          }
        }}
      >
        <label className="sr-only" htmlFor="pw">Password</label>
        <input id="pw" name="pw" type="password" autoFocus autoComplete="current-password" placeholder="Password" aria-invalid={!!error} />
        <button type="submit" className="btn btn-accent" disabled={busy}>Unlock</button>
      </form>
      {error && <p className="form-error" role="alert">{error}</p>}
      <Link href="/private" className="back-link">Back to private boards</Link>
    </section>
  );
}
