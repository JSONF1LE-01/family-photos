"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, CloseIcon, DownloadIcon, SaveIcon } from "@/components/Icons";
import { SaveToBoard } from "@/components/SaveToBoard";
import { formatBytes, photoById, photos } from "@/lib/data";
import { useStore } from "@/lib/store";

function Viewer() {
  const { id } = useParams<{ id: string }>();
  const from = useSearchParams().get("from");
  const router = useRouter();
  const { boards } = useStore();
  const [saving, setSaving] = useState(false);
  const photo = photoById(id);

  const board = from ? boards.find((b) => b.slug === from) : undefined;
  const list = board ? board.photoIds.map((pid) => photoById(pid)!).filter(Boolean) : photos;
  const idx = list.findIndex((p) => p.id === id);
  const prev = list[(idx - 1 + list.length) % list.length];
  const next = list[(idx + 1) % list.length];
  const q = from ? `?from=${from}` : "";
  const back = board ? `/boards/${board.slug}` : "/";

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input, textarea")) return;
      if (e.key === "ArrowLeft") router.replace(`/photo/${prev.id}${q}`);
      if (e.key === "ArrowRight") router.replace(`/photo/${next.id}${q}`);
      if (e.key === "Escape" && !saving) router.push(back);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [prev, next, q, back, router, saving]);

  if (!photo) return <p className="empty">That photo isn&rsquo;t here anymore. <Link href="/">Back to all photos</Link></p>;

  return (
    <div className="viewer">
      <div className="viewer-stage">
        <Link href={`/photo/${prev.id}${q}`} replace className="nav-arrow left" aria-label="Previous photo"><ChevronLeft /></Link>
        <Image src={photo.src} alt={photo.title} width={photo.width} height={photo.height} sizes="100vw" priority className="viewer-img" />
        <Link href={`/photo/${next.id}${q}`} replace className="nav-arrow right" aria-label="Next photo"><ChevronRight /></Link>
      </div>
      <aside className="viewer-info">
        <Link href={back} className="close" aria-label="Close"><CloseIcon /></Link>
        <h1>{photo.title}</h1>
        <p className="meta">{photo.album}, {new Date(photo.takenAt).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" })}</p>
        <p className="meta">{photo.width} × {photo.height}, {photo.file.endsWith("png") ? "PNG" : "JPG"}, {formatBytes(photo.bytes)}</p>
        <div className="viewer-actions">
          <a className="btn btn-accent" href={photo.src} download={photo.file}><DownloadIcon /> Download original</a>
          <div className="rel">
            <button type="button" className="btn" onClick={() => setSaving((v) => !v)}><SaveIcon /> Save to board</button>
            {saving && <SaveToBoard photoIds={[photo.id]} onClose={() => setSaving(false)} align="left" />}
          </div>
        </div>
        <p className="viewer-pos">{idx + 1} of {list.length}{board ? ` on ${board.name}` : ""}</p>
      </aside>
    </div>
  );
}

export default function Page() {
  return <Suspense><Viewer /></Suspense>;
}
