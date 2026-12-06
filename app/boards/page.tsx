"use client";

import Link from "next/link";
import { useState } from "react";
import { BoardCard } from "@/components/BoardCard";
import { Modal, NewBoardForm } from "@/components/NewBoardForm";
import { useStore } from "@/lib/store";

export default function Boards() {
  const { boards } = useStore();
  const [open, setOpen] = useState(false);
  const publicBoards = boards.filter((b) => b.visibility === "public");
  const privateCount = boards.length - publicBoards.length;
  return (
    <>
      <section className="intro intro-row">
        <div>
          <h1>Boards</h1>
          <p>Collections anyone in the family can make. Save photos to one, then download the whole board at once.</p>
        </div>
        <button type="button" className="btn btn-accent" onClick={() => setOpen(true)}>New board</button>
      </section>
      <div className="board-grid">
        {publicBoards.map((b) => <BoardCard key={b.slug} board={b} />)}
      </div>
      {privateCount > 0 && (
        <p className="aside-note">
          There {privateCount === 1 ? "is 1 private board" : `are ${privateCount} private boards`} too. <Link href="/private">See private boards</Link>
        </p>
      )}
      {open && <Modal title="New board" onClose={() => setOpen(false)}><NewBoardForm onDone={() => setOpen(false)} /></Modal>}
    </>
  );
}
