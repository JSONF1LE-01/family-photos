"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import type { Photo } from "@/lib/data";
import { useStore } from "@/lib/store";
import { CheckIcon, DownloadIcon, SaveIcon } from "./Icons";
import { SaveToBoard } from "./SaveToBoard";

export function PhotoGrid({ photos, from }: { photos: Photo[]; from?: string }) {
  const { selecting, selected, toggleSelected } = useStore();
  const [saving, setSaving] = useState<string | null>(null);

  if (photos.length === 0) {
    return <p className="empty">No photos here yet. Save photos from the main gallery and they will show up on this board.</p>;
  }

  return (
    <ul className="masonry">
      {photos.map((p, i) => {
        const isSel = selected.includes(p.id);
        const href = from ? `/photo/${p.id}?from=${from}` : `/photo/${p.id}`;
        return (
          <li key={p.id} className={`tile${isSel ? " is-selected" : ""}${saving === p.id ? " is-open" : ""}`}>
            {selecting ? (
              <button type="button" className="tile-hit" aria-pressed={isSel} aria-label={`Select ${p.title}`} onClick={() => toggleSelected(p.id)}>
                <Image src={p.src} alt={p.title} width={p.width} height={p.height} sizes="(max-width: 640px) 50vw, (max-width: 1100px) 33vw, 25vw" priority={i < 6} />
                <span className="tile-check">{isSel && <CheckIcon />}</span>
              </button>
            ) : (
              <>
                <Link href={href} className="tile-hit" aria-label={p.title}>
                  <Image src={p.src} alt={p.title} width={p.width} height={p.height} sizes="(max-width: 640px) 50vw, (max-width: 1100px) 33vw, 25vw" priority={i < 6} />
                </Link>
                <div className="tile-actions">
                  <button type="button" className="icon-btn" aria-label={`Save ${p.title} to a board`} onClick={() => setSaving(saving === p.id ? null : p.id)}>
                    <SaveIcon />
                  </button>
                  <a className="icon-btn" href={p.src} download={p.file} aria-label={`Download ${p.title}`}>
                    <DownloadIcon />
                  </a>
                </div>
                <p className="tile-title">{p.title}</p>
                {saving === p.id && <SaveToBoard photoIds={[p.id]} onClose={() => setSaving(null)} />}
              </>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function GridToolbar({ photos, children }: { photos: Photo[]; children?: React.ReactNode }) {
  const { selecting, setSelecting, selectMany, selected } = useStore();
  return (
    <div className="toolbar">
      <div className="toolbar-left">{children}</div>
      <div className="toolbar-right">
        {selecting ? (
          <>
            <button type="button" className="btn btn-quiet" onClick={() => selectMany(photos.map((p) => p.id))}>
              Select all {photos.length}
            </button>
            <button type="button" className="btn" onClick={() => setSelecting(false)}>
              Done{selected.length ? "" : " selecting"}
            </button>
          </>
        ) : (
          <button type="button" className="btn" onClick={() => setSelecting(true)}>Select photos</button>
        )}
      </div>
    </div>
  );
}
