"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, CloseIcon, DownloadIcon, SaveIcon } from "@/components/Icons";
import { SaveToBoard } from "@/components/SaveToBoard";
import { api, useStore } from "@/lib/store";
import { formatBytes, img, type Photo } from "@/lib/types";

export function Viewer({ photo, list, board }: { photo: Photo; list: Photo[]; board: { slug: string; name: string } | null }) {
  const router = useRouter();
  const { isAdmin } = useStore();
  const [saving, setSaving] = useState(false);
  const idx = Math.max(0, list.findIndex((p) => p.id === photo.id));
  const prev = list[(idx - 1 + list.length) % list.length];
  const next = list[(idx + 1) % list.length];
  const q = board ? `?from=${board.slug}` : "";
  const back = board ? `/boards/${board.slug}` : "/gallery";

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input, textarea")) return;
      if (e.key === "ArrowLeft" && list.length > 1) router.replace(`/photo/${prev.id}${q}`);
      if (e.key === "ArrowRight" && list.length > 1) router.replace(`/photo/${next.id}${q}`);
      if (e.key === "Escape" && !saving) router.push(back);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [prev, next, q, back, router, saving, list.length]);

  return (
    <div className="viewer">
      <div className="viewer-stage">
        {list.length > 1 && <Link href={`/photo/${prev.id}${q}`} replace className="nav-arrow left" aria-label="Previous photo"><ChevronLeft /></Link>}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img key={photo.id} src={img.web(photo.id)} alt={photo.title} width={photo.width} height={photo.height} className="viewer-img" />
        {list.length > 1 && <Link href={`/photo/${next.id}${q}`} replace className="nav-arrow right" aria-label="Next photo"><ChevronRight /></Link>}
      </div>
      <aside className="viewer-info">
        <Link href={back} className="close" aria-label="Close"><CloseIcon /></Link>
        <h1>{photo.title}</h1>
        {(photo.album || photo.takenAt) && (
          <p className="meta">
            {[photo.album, photo.takenAt && new Date(photo.takenAt).toLocaleDateString("en-US", { month: "long", year: "numeric" })].filter(Boolean).join(", ")}
          </p>
        )}
        <p className="meta">{photo.width} × {photo.height}, {photo.mime === "image/png" ? "PNG" : "JPG"}, {formatBytes(photo.bytes)}</p>
        {photo.uploadedByName && <p className="meta">Added by {photo.uploadedByName}</p>}
        <div className="viewer-actions">
          <a className="btn btn-accent" href={img.download(photo.id)}><DownloadIcon /> Download original</a>
          <div className="rel">
            <button type="button" className="btn" onClick={() => setSaving((v) => !v)}><SaveIcon /> Save to board</button>
            {saving && <SaveToBoard photoIds={[photo.id]} onClose={() => setSaving(false)} align="left" />}
          </div>
        </div>
        <p className="viewer-pos">{idx + 1} of {list.length}{board ? ` on ${board.name}` : ""}</p>
        {isAdmin && (
          <button
            type="button"
            className="btn btn-danger-quiet"
            onClick={async () => {
              if (!window.confirm(`Delete "${photo.title}" for everyone? This can't be undone.`)) return;
              await api(`/api/photos/${photo.id}`, { method: "DELETE" });
              router.push(back);
              router.refresh();
            }}
          >
            Delete photo
          </button>
        )}
      </aside>
    </div>
  );
}
