"use client";

import Image from "next/image";
import Link from "next/link";
import { Board, photoById } from "@/lib/data";

export function BoardCard({ board }: { board: Board }) {
  const covers = board.photoIds.slice(0, 3).map((id) => photoById(id)!).filter(Boolean);
  return (
    <Link href={`/boards/${board.slug}`} className="board-card">
      <div className={`cover cover-${Math.max(1, covers.length)}`}>
        {covers.length === 0 && <span className="cover-empty">Empty board</span>}
        {covers.map((p) => (
          <Image key={p.id} src={p.src} alt="" width={p.width} height={p.height} sizes="(max-width: 640px) 50vw, 300px" />
        ))}
      </div>
      <h3>{board.name}</h3>
      <p className="meta">{board.photoIds.length} photos, made by {board.createdBy}</p>
    </Link>
  );
}
