"use client";

import Link from "next/link";
import { useState } from "react";
import { useStore } from "@/lib/store";
import { img, type Photo } from "@/lib/types";
import { CheckIcon, DownloadIcon, SaveIcon } from "./Icons";
import { SaveToBoard } from "./SaveToBoard";

function Thumb({ p, eager }: { p: Photo; eager: boolean }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={img.thumb(p.id)} alt={p.title} width={p.width} height={p.height} loading={eager ? "eager" : "lazy"} decoding="async" />;
}

export function PhotoGrid({ photos, from, empty }: { photos: Photo[]; from?: string; empty?: string }) {
  const { selecting, selected, toggleSelected } = useStore();
  const [saving, setSaving] = useState<string | null>(null);

  if (photos.length === 0) {
    return <p className="empty">{empty ?? "No photos here yet."}</p>;
  }

  return (
    <ul className="masonry">
      {photos.map((p, i) => {
        const isSel = selected.some((s) => s.id === p.id);
        const href = from ? `/photo/${p.id}?from=${from}` : `/photo/${p.id}`;
        return (
          <li key={p.id} className={`tile${isSel ? " is-selected" : ""}${saving === p.id ? " is-open" : ""}`} style={{ aspectRatio: `${p.width} / ${p.height}` }}>
            {selecting ? (
              <button type="button" className="tile-hit" aria-pressed={isSel} aria-label={`Select ${p.title}`} onClick={() => toggleSelected(p)}>
                <Thumb p={p} eager={i < 8} />
                <span className="tile-check">{isSel && <CheckIcon />}</span>
              </button>
            ) : (
              <>
                <Link href={href} className="tile-hit" aria-label={p.title}>
                  <Thumb p={p} eager={i < 8} />
                </Link>
                <div className="tile-actions">
                  <button type="button" className="icon-btn" aria-label={`Save ${p.title} to a board`} onClick={() => setSaving(saving === p.id ? null : p.id)}>
                    <SaveIcon />
                  </button>
                  <a className="icon-btn" href={img.download(p.id)} aria-label={`Download ${p.title}`}>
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
  const { selecting, setSelecting, selectMany } = useStore();
  if (!photos.length) return children ? <div className="toolbar"><div className="toolbar-left">{children}</div></div> : null;
  return (
    <div className="toolbar">
      <div className="toolbar-left">{children}</div>
      <div className="toolbar-right">
        {selecting ? (
          <>
            <button type="button" className="btn btn-quiet" onClick={() => selectMany(photos)}>Select all {photos.length}</button>
            <button type="button" className="btn" onClick={() => setSelecting(false)}>Done</button>
          </>
        ) : (
          <button type="button" className="btn" onClick={() => setSelecting(true)}>Select photos</button>
        )}
      </div>
    </div>
  );
}
