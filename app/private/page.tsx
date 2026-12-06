"use client";

import Link from "next/link";
import { useState } from "react";
import { LockIcon } from "@/components/Icons";
import { Modal, NewBoardForm } from "@/components/NewBoardForm";
import { useStore } from "@/lib/store";

export default function PrivateBoards() {
  const { boards, unlocked } = useStore();
  const [open, setOpen] = useState(false);
  const list = boards.filter((b) => b.visibility === "private");
  return (
    <>
      <section className="intro intro-row">
        <div>
          <h1>Private boards</h1>
          <p>Only the names show here. Ask whoever made a board for its password to see the photos.</p>
        </div>
        <button type="button" className="btn btn-accent" onClick={() => setOpen(true)}>New private board</button>
      </section>
      {list.length === 0 ? (
        <p className="empty">No private boards yet. Make one for a surprise or anything you only want some people to see.</p>
      ) : (
        <ul className="locked-list">
          {list.map((b) => (
            <li key={b.slug}>
              <Link href={`/boards/${b.slug}`} className="locked-row">
                <span className="lock-badge"><LockIcon /></span>
                <span className="locked-name">{b.name}</span>
                <span className="meta">made by {b.createdBy}</span>
                <span className="locked-state">{unlocked.has(b.slug) ? "Unlocked" : "Password needed"}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <p className="aside-note">Prototype tip: the sample private boards use the password <code>summer2025</code>.</p>
      {open && <Modal title="New private board" onClose={() => setOpen(false)}><NewBoardForm defaultPrivate onDone={() => setOpen(false)} /></Modal>}
    </>
  );
}
