"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { formatBytes, img, type FeedPhoto } from "@/lib/types";
import { ChevronLeft, ChevronRight, CloseIcon, DownloadIcon, SaveIcon } from "./Icons";
import { SaveToBoard } from "./SaveToBoard";

/** Large in-page look at one photo, so people can decide if they want it without leaving the feed. */
export function Preview({ list, index, onIndex, onClose }: { list: FeedPhoto[]; index: number; onIndex: (i: number) => void; onClose: () => void }) {
  const { photo, board, inGallery } = list[index];
  const [saving, setSaving] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const go = (d: number) => onIndex((index + d + list.length) % list.length);

  useEffect(() => { closeRef.current?.focus(); }, []);
  useEffect(() => { setSaving(false); }, [index]);
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input, textarea")) return;
      if (e.key === "Escape" && !saving) onClose();
      if (e.key === "ArrowLeft" && list.length > 1) go(-1);
      if (e.key === "ArrowRight" && list.length > 1) go(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  // Load the neighbours ahead of time so arrowing through feels instant.
  useEffect(() => {
    for (const d of [-1, 1]) new Image().src = img.web(list[(index + d + list.length) % list.length].photo.id);
  }, [index, list]);

  const fullPage = `/photo/${photo.id}${board && !inGallery ? `?from=${board.slug}` : ""}`;

  return (
    <div className="preview-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="preview" role="dialog" aria-modal="true" aria-label={photo.title}>
        <div className="preview-stage">
          {list.length > 1 && <button type="button" className="nav-arrow left" aria-label="Previous photo" onClick={() => go(-1)}><ChevronLeft /></button>}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img key={photo.id} src={img.web(photo.id)} alt={photo.title} width={photo.width} height={photo.height} className="preview-img"
            style={{ backgroundImage: `url(${img.thumb(photo.id)})` }} />
          {list.length > 1 && <button type="button" className="nav-arrow right" aria-label="Next photo" onClick={() => go(1)}><ChevronRight /></button>}
        </div>
        <div className="preview-info">
          <button ref={closeRef} type="button" className="close" aria-label="Close" onClick={onClose}><CloseIcon /></button>
          <h2>{photo.title}</h2>
          {board && !inGallery ? (
            <p className="meta">On the board <Link href={`/boards/${board.slug}`}>{board.name}</Link></p>
          ) : (
            <p className="meta">In <Link href="/gallery">the gallery</Link>{photo.album ? `, ${photo.album}` : ""}</p>
          )}
          {photo.uploadedByName && <p className="meta">Added by {photo.uploadedByName}</p>}
          <p className="meta">{photo.width} × {photo.height}, {photo.mime === "image/png" ? "PNG" : "JPG"}, {formatBytes(photo.bytes)}</p>
          <div className="viewer-actions">
            <a className="btn btn-accent" href={img.download(photo.id)}><DownloadIcon /> Download original</a>
            <div className="rel">
              <button type="button" className="btn" onClick={() => setSaving((v) => !v)}><SaveIcon /> Save to board</button>
              {saving && <SaveToBoard photoIds={[photo.id]} onClose={() => setSaving(false)} align="left" />}
            </div>
          </div>
          <div className="preview-links">
            {board && !inGallery
              ? <Link href={`/boards/${board.slug}`} className="btn btn-quiet">Open the board</Link>
              : <Link href="/gallery" className="btn btn-quiet">Open the gallery</Link>}
            <Link href={fullPage} className="btn btn-quiet">Full page</Link>
          </div>
          <p className="viewer-pos">{index + 1} of {list.length}</p>
        </div>
      </div>
    </div>
  );
}
