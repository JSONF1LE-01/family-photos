"use client";

import Link from "next/link";
import { useState } from "react";
import { LockIcon } from "@/components/Icons";
import { Modal, NewBoardForm } from "@/components/NewBoardForm";

type Item = { slug: string; name: string; createdByName: string; unlocked: boolean };

export function PrivateView({ boards }: { boards: Item[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <section className="intro intro-row">
        <div>
          <h1>Private boards</h1>
          <p>Only the names show here. Ask whoever made a board for its password to see the photos.</p>
        </div>
        <button type="button" className="btn btn-accent" onClick={() => setOpen(true)}>New private board</button>
      </section>
      {boards.length === 0 ? (
        <p className="empty">No private boards yet. Make one for a surprise or anything you only want some people to see.</p>
      ) : (
        <ul className="locked-list">
          {boards.map((b) => (
            <li key={b.slug}>
              <Link href={`/boards/${b.slug}`} className="locked-row">
                <span className="lock-badge"><LockIcon /></span>
                <span className="locked-name">{b.name}</span>
                <span className="meta">made by {b.createdByName}</span>
                <span className="locked-state">{b.unlocked ? "Unlocked" : "Password needed"}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {open && <Modal title="New private board" onClose={() => setOpen(false)}><NewBoardForm defaultPrivate onDone={() => setOpen(false)} /></Modal>}
    </>
  );
}
