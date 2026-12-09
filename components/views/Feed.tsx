"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { BoardCard } from "@/components/BoardCard";
import { CheckIcon, DownloadIcon, SaveIcon } from "@/components/Icons";
import { GridToolbar } from "@/components/PhotoGrid";
import { Preview } from "@/components/Preview";
import { SaveToBoard } from "@/components/SaveToBoard";
import { useStore } from "@/lib/store";
import { img, type FeedItem } from "@/lib/types";

const warm = new Set<string>();
/** Start fetching the big version when someone hovers, so the preview opens sharp. */
const prefetch = (id: string) => { if (!warm.has(id)) { warm.add(id); new Image().src = img.web(id); } };

/** How many columns fit, matching the gallery's breakpoints. */
function useColumnCount() {
  const [n, setN] = useState(4);
  useEffect(() => {
    const pick = () => setN(window.innerWidth <= 640 ? 2 : window.innerWidth <= 1100 ? 3 : 4);
    pick();
    window.addEventListener("resize", pick);
    return () => window.removeEventListener("resize", pick);
  }, []);
  return n;
}

/** Fills columns left to right, always into the shortest one, so newest items read across the top like Pinterest. */
function toColumns(items: FeedItem[], n: number) {
  const cols: { item: FeedItem; at: number }[][] = Array.from({ length: n }, () => []);
  const heights = new Array(n).fill(0);
  items.forEach((item, at) => {
    const c = heights.indexOf(Math.min(...heights));
    cols[c].push({ item, at });
    heights[c] += item.kind === "photo" ? item.item.photo.height / item.item.photo.width : 1.05;
  });
  return cols;
}

export function Feed({ items }: { items: FeedItem[] }) {
  const { isAdmin, selecting, selected, toggleSelected } = useStore();
  const photos = useMemo(() => items.flatMap((i) => (i.kind === "photo" ? [i.item] : [])), [items]);
  const order = useMemo(() => new Map(photos.map((p, i) => [p.photo.id, i])), [photos]);
  const [open, setOpen] = useState<number | null>(null);
  const [saving, setSaving] = useState<string | null>(null);
  const columns = toColumns(items, useColumnCount());

  return (
    <>
      <section className="intro intro-row">
        <div>
          <h1>Have a look around.</h1>
          <p>Jason&rsquo;s photos and everyone&rsquo;s boards in one place. Click any photo to see it big, then download it or save it to a board.</p>
        </div>
        <Link href="/gallery" className="btn">Browse the full gallery</Link>
      </section>
      <GridToolbar photos={photos.map((p) => p.photo)} />
      {items.length === 0 ? (
        <p className="empty">Nothing here yet. {isAdmin ? <Link href="/upload">Add the first photos</Link> : "Check back soon."}</p>
      ) : (
        <div className="feed" style={{ gridTemplateColumns: `repeat(${columns.length}, minmax(0, 1fr))` }}>
          {columns.map((col, ci) => (
          <ul key={ci} className="feed-col">
          {col.map(({ item: it, at: n }) => {
            if (it.kind === "board") {
              return (
                <li key={`b-${it.board.slug}`} className={`tile tile-board${selecting ? " is-muted" : ""}`}>
                  <BoardCard board={it.board} />
                </li>
              );
            }
            const { photo: p, board, inGallery } = it.item;
            const isSel = selected.some((s) => s.id === p.id);
            return (
              <li key={p.id} className={`tile${isSel ? " is-selected" : ""}${saving === p.id ? " is-open" : ""}`} style={{ aspectRatio: `${p.width} / ${p.height}` }}>
                {selecting ? (
                  <button type="button" className="tile-hit" aria-pressed={isSel} aria-label={`Select ${p.title}`} onClick={() => toggleSelected(p)}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img.thumb(p.id)} alt={p.title} width={p.width} height={p.height} loading={n < 8 ? "eager" : "lazy"} decoding="async" />
                    <span className="tile-check">{isSel && <CheckIcon />}</span>
                  </button>
                ) : (
                  <>
                    <button type="button" className="tile-hit" aria-label={`Preview ${p.title}`}
                      onMouseEnter={() => prefetch(p.id)} onFocus={() => prefetch(p.id)}
                      onClick={() => setOpen(order.get(p.id)!)}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={img.thumb(p.id)} alt={p.title} width={p.width} height={p.height} loading={n < 8 ? "eager" : "lazy"} decoding="async" />
                    </button>
                    <div className="tile-actions">
                      <button type="button" className="icon-btn" aria-label={`Save ${p.title} to a board`} onClick={() => setSaving(saving === p.id ? null : p.id)}><SaveIcon /></button>
                      <a className="icon-btn" href={img.download(p.id)} aria-label={`Download ${p.title}`}><DownloadIcon /></a>
                    </div>
                    <p className="tile-title">{p.title}{board && !inGallery && <span className="tile-from">{board.name}</span>}</p>
                    {saving === p.id && <SaveToBoard photoIds={[p.id]} onClose={() => setSaving(null)} />}
                  </>
                )}
              </li>
            );
          })}
          </ul>
          ))}
        </div>
      )}
      {open !== null && photos[open] && <Preview list={photos} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />}
    </>
  );
}
