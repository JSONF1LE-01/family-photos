"use client";

import { useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { CheckIcon, LockIcon } from "./Icons";

/** Popover listing boards; ticks a board when every given photo is on it. */
export function SaveToBoard({ photoIds, onClose, align = "right" }: { photoIds: string[]; onClose: () => void; align?: "left" | "right" | "up" }) {
  const { boards, setOnBoard, createBoard, unlocked } = useStore();
  const [name, setName] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDown = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) onClose(); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [onClose]);

  // Private boards only appear here once unlocked, so their names stay hidden from the save menu.
  const usable = boards.filter((b) => b.visibility === "public" || unlocked.has(b.slug));

  const toggle = (slug: string) => {
    const board = boards.find((b) => b.slug === slug)!;
    const all = photoIds.every((id) => board.photoIds.includes(id));
    setOnBoard(slug, photoIds, !all);
  };

  return (
    <div ref={ref} className={`popover popover-${align}`} role="dialog" aria-label="Save to board" onClick={(e) => e.stopPropagation()}>
      <p className="popover-title">Save to board</p>
      <ul className="board-picks">
        {usable.map((b) => {
          const on = photoIds.every((id) => b.photoIds.includes(id));
          return (
            <li key={b.slug}>
              <button type="button" className="board-pick" aria-pressed={on} onClick={() => toggle(b.slug)}>
                <span className="pick-box">{on && <CheckIcon />}</span>
                <span className="pick-name">{b.name}</span>
                {b.visibility === "private" && <span className="pick-lock" title="Private"><LockIcon /></span>}
              </button>
            </li>
          );
        })}
      </ul>
      <form
        className="quick-board"
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return;
          createBoard({ name: name.trim(), description: "", visibility: "public", createdBy: "You" }, photoIds);
          setName("");
        }}
      >
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="New public board" aria-label="New board name" />
        <button type="submit" className="btn btn-quiet" disabled={!name.trim()}>Create</button>
      </form>
    </div>
  );
}
