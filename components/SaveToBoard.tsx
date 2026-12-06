"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { api, editTokens } from "@/lib/store";
import type { SaveTarget } from "@/lib/types";
import { CheckIcon, LockIcon } from "./Icons";

/** Popover listing boards this visitor can use; ticks a board when every given photo is on it. */
export function SaveToBoard({ photoIds, onClose, align = "right" }: { photoIds: string[]; onClose: () => void; align?: "left" | "right" | "up" }) {
  const router = useRouter();
  const [boards, setBoards] = useState<SaveTarget[] | null>(null);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  const ids = photoIds.join(",");

  useEffect(() => {
    api<{ boards: SaveTarget[] }>(`/api/boards?photoIds=${ids}`).then((r) => setBoards(r.boards)).catch((e) => setError(e.message));
  }, [ids]);

  useEffect(() => {
    const onDown = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) onClose(); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [onClose]);

  const toggle = async (b: SaveTarget) => {
    setBusy(b.slug);
    setError("");
    try {
      await api(`/api/boards/${b.slug}/photos`, { method: "POST", json: { photoIds, on: !b.hasAll } });
      setBoards((list) => list?.map((x) => (x.slug === b.slug ? { ...x, hasAll: !b.hasAll } : x)) ?? null);
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div ref={ref} className={`popover popover-${align}`} role="dialog" aria-label="Save to board" onClick={(e) => e.stopPropagation()}>
      <p className="popover-title">Save to board</p>
      {boards === null && !error && <p className="meta">Loading boards…</p>}
      {boards?.length === 0 && <p className="meta">No boards yet. Make the first one below.</p>}
      <ul className="board-picks">
        {boards?.map((b) => (
          <li key={b.slug}>
            <button type="button" className="board-pick" aria-pressed={b.hasAll} disabled={busy === b.slug} onClick={() => toggle(b)}>
              <span className="pick-box">{b.hasAll && <CheckIcon />}</span>
              <span className="pick-name">{b.name}</span>
              {b.visibility === "private" && <span className="pick-lock" title="Private"><LockIcon /></span>}
            </button>
          </li>
        ))}
      </ul>
      {error && <p className="form-error small" role="alert">{error}</p>}
      <form
        className="quick-board"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!name.trim()) return;
          setBusy("new");
          setError("");
          try {
            const r = await api<{ slug: string; editToken: string }>("/api/boards", { method: "POST", json: { name: name.trim(), visibility: "public" } });
            editTokens.set(r.slug, r.editToken);
            await api(`/api/boards/${r.slug}/photos`, { method: "POST", json: { photoIds, on: true } });
            setBoards((list) => [...(list ?? []), { slug: r.slug, name: name.trim(), visibility: "public", hasAll: true }]);
            setName("");
            router.refresh();
          } catch (err) {
            setError((err as Error).message);
          } finally {
            setBusy(null);
          }
        }}
      >
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="New public board" aria-label="New board name" maxLength={60} />
        <button type="submit" className="btn btn-quiet" disabled={!name.trim() || busy === "new"}>Create</button>
      </form>
    </div>
  );
}
