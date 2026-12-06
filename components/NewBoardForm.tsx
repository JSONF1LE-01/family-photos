"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useStore } from "@/lib/store";

export function NewBoardForm({ onDone, defaultPrivate = false }: { onDone: () => void; defaultPrivate?: boolean }) {
  const { createBoard } = useStore();
  const router = useRouter();
  const [isPrivate, setPrivate] = useState(defaultPrivate);
  const [error, setError] = useState("");

  return (
    <form
      className="form"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const name = String(f.get("name") || "").trim();
        const password = String(f.get("password") || "");
        if (!name) return setError("Give the board a name.");
        if (isPrivate && password.length < 8) return setError("Private boards need a password of at least 8 characters.");
        const b = createBoard({
          name,
          description: String(f.get("description") || ""),
          createdBy: String(f.get("by") || "").trim() || "Someone",
          visibility: isPrivate ? "private" : "public",
          password: isPrivate ? password : undefined,
        });
        onDone();
        router.push(`/boards/${b.slug}`);
      }}
    >
      <label>Board name<input name="name" autoFocus placeholder="Christmas cards" /></label>
      <label><span className="label-row">Description <span className="optional">optional</span></span><textarea name="description" rows={2} /></label>
      <label>Your name<input name="by" placeholder="So family knows who made it" /></label>
      <fieldset className="visibility">
        <legend>Who can see it</legend>
        <label className={`choice${!isPrivate ? " is-on" : ""}`}>
          <input type="radio" name="vis" checked={!isPrivate} onChange={() => setPrivate(false)} />
          <span><strong>Public</strong>Anyone with the site can view and download.</span>
        </label>
        <label className={`choice${isPrivate ? " is-on" : ""}`}>
          <input type="radio" name="vis" checked={isPrivate} onChange={() => setPrivate(true)} />
          <span><strong>Private</strong>Listed by name only. Photos need the password.</span>
        </label>
      </fieldset>
      {isPrivate && (
        <label>Password<input name="password" type="password" autoComplete="new-password" minLength={8} placeholder="At least 8 characters" /></label>
      )}
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="form-actions">
        <button type="button" className="btn btn-quiet" onClick={onDone}>Cancel</button>
        <button type="submit" className="btn btn-accent">Create board</button>
      </div>
    </form>
  );
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} onKeyDown={(e) => e.key === "Escape" && onClose()}>
        <h2>{title}</h2>
        {children}
      </div>
    </div>
  );
}
