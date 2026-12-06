"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { DownloadIcon, LockIcon } from "@/components/Icons";
import { GridToolbar, PhotoGrid } from "@/components/PhotoGrid";
import { formatBytes, photoById } from "@/lib/data";
import { downloadZip } from "@/lib/download";
import { useStore } from "@/lib/store";

export default function BoardPage() {
  const { slug } = useParams<{ slug: string }>();
  const { boards, unlocked, unlock } = useStore();
  const [error, setError] = useState("");
  const [progress, setProgress] = useState<number | null>(null);
  const board = boards.find((b) => b.slug === slug);

  if (!board) return <p className="empty">This board doesn&rsquo;t exist or was deleted. <Link href="/boards">See all boards</Link></p>;

  if (board.visibility === "private" && !unlocked.has(board.slug)) {
    return (
      <section className="gate">
        <span className="lock-badge lg"><LockIcon /></span>
        <h1>{board.name}</h1>
        <p>This board is private. Enter its password to see the photos.</p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const pw = String(new FormData(e.currentTarget).get("pw") || "");
            if (!unlock(board.slug, pw)) setError("That password doesn't match. Check with the person who made the board.");
          }}
        >
          <label className="sr-only" htmlFor="pw">Password</label>
          <input id="pw" name="pw" type="password" autoFocus autoComplete="current-password" placeholder="Password" aria-invalid={!!error} />
          <button type="submit" className="btn btn-accent">Unlock</button>
        </form>
        {error && <p className="form-error" role="alert">{error}</p>}
        <Link href="/private" className="back-link">Back to private boards</Link>
      </section>
    );
  }

  const list = board.photoIds.map((id) => photoById(id)!).filter(Boolean);
  const total = list.reduce((n, p) => n + p.bytes, 0);
  return (
    <>
      <section className="intro intro-row">
        <div>
          <p className="crumb">
            <Link href={board.visibility === "private" ? "/private" : "/boards"}>{board.visibility === "private" ? "Private boards" : "Boards"}</Link>
          </p>
          <h1>{board.visibility === "private" && <span className="lock-inline" title="Private"><LockIcon /></span>}{board.name}</h1>
          <p>{board.description || `Made by ${board.createdBy}.`} {board.description && <span className="meta">Made by {board.createdBy}.</span>}</p>
        </div>
        <button
          type="button"
          className="btn btn-accent"
          disabled={!list.length || progress !== null}
          onClick={async () => { setProgress(0); await downloadZip(list, board.slug, setProgress); setProgress(null); }}
        >
          <DownloadIcon /> {progress === null ? `Download board (${formatBytes(total)})` : `Zipping ${progress} of ${list.length}`}
        </button>
      </section>
      <GridToolbar photos={list}><p className="meta">{list.length} photos</p></GridToolbar>
      <PhotoGrid photos={list} from={board.slug} />
    </>
  );
}
