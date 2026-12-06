"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, editTokens } from "@/lib/store";

export function NewBoardForm({ onDone, defaultPrivate = false }: { onDone: () => void; defaultPrivate?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [isPrivate, setPrivate] = useState(defaultPrivate);
  const [error, setError] = useState("");

  return (
    <form
      className="form"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const name = String(f.get("name") || "").trim();
        const password = String(f.get("password") || "");
        if (!name) return setError("Give the board a name.");
        if (isPrivate && password.length < 8) return setError("Private boards need a password of at least 8 characters.");
        setBusy(true);
        setError("");
        try {
          const r = await api<{ slug: string; editToken: string }>("/api/boards", {
            method: "POST",
            json: {
              name,
              description: String(f.get("description") || ""),
              createdByName: String(f.get("by") || "").trim(),
              visibility: isPrivate ? "private" : "public",
              password: isPrivate ? password : undefined,
            },
          });
          editTokens.set(r.slug, r.editToken);
          onDone();
          router.push(`/boards/${r.slug}`);
          router.refresh();
        } catch (err) {
          setError((err as Error).message);
          setBusy(false);
        }
      }}
    >
      <label>Board name<input name="name" autoFocus placeholder="Christmas cards" maxLength={60} /></label>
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
        <label>Password<input name="password" type="password" autoComplete="new-password" placeholder="At least 8 characters" /></label>
      )}
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="form-actions">
        <button type="button" className="btn btn-quiet" onClick={onDone}>Cancel</button>
        <button type="submit" className="btn btn-accent" disabled={busy}>{busy ? "Creating…" : "Create board"}</button>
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
