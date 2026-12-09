import Link from "next/link";
import { img, type BoardSummary } from "@/lib/types";
import { Img } from "./Img";

export function BoardCard({ board }: { board: BoardSummary }) {
  const covers = board.covers;
  return (
    <Link href={`/boards/${board.slug}`} className="board-card">
      <div className={`cover cover-${Math.max(1, covers.length)}`}>
        {covers.length === 0 && <span className="cover-empty">Empty board</span>}
        {covers.map((p) => (
          <Img key={p.id} src={img.thumb(p.id)} alt="" loading="lazy" />
        ))}
      </div>
      <h3>{board.name}</h3>
      <p className="meta">{board.photoCount} {board.photoCount === 1 ? "photo" : "photos"}, made by {board.createdByName}</p>
    </Link>
  );
}
