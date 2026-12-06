"use client";

import { createContext, useContext, useMemo, useState } from "react";
import type { Photo } from "./types";

type Store = {
  selected: Photo[];
  toggleSelected: (p: Photo) => void;
  selectMany: (ps: Photo[]) => void;
  clearSelected: () => void;
  selecting: boolean;
  setSelecting: (v: boolean) => void;
  isAdmin: boolean;
};

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children, isAdmin }: { children: React.ReactNode; isAdmin: boolean }) {
  const [selected, setSelected] = useState<Photo[]>([]);
  const [selecting, setSelectingState] = useState(false);

  const value = useMemo<Store>(() => ({
    selected,
    toggleSelected: (p) => setSelected((s) => (s.some((x) => x.id === p.id) ? s.filter((x) => x.id !== p.id) : [...s, p])),
    selectMany: (ps) => setSelected((s) => [...s, ...ps.filter((p) => !s.some((x) => x.id === p.id))]),
    clearSelected: () => setSelected([]),
    selecting,
    setSelecting: (v) => { setSelectingState(v); if (!v) setSelected([]); },
    isAdmin,
  }), [selected, selecting, isAdmin]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore must be used inside StoreProvider");
  return s;
}

/** Edit links for boards made in this browser. Until accounts exist, this is how a creator proves a board is theirs. */
const TOKENS = "board-edit-tokens";
export const editTokens = {
  get: (slug: string): string | null => {
    try { return JSON.parse(localStorage.getItem(TOKENS) || "{}")[slug] ?? null; } catch { return null; }
  },
  set: (slug: string, token: string) => {
    const all = JSON.parse(localStorage.getItem(TOKENS) || "{}");
    localStorage.setItem(TOKENS, JSON.stringify({ ...all, [slug]: token }));
  },
};

export async function api<T = unknown>(url: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { ...(init?.json !== undefined ? { "Content-Type": "application/json" } : {}), ...init?.headers },
    body: init?.json !== undefined ? JSON.stringify(init.json) : init?.body,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Something went wrong. Try again.");
  return data as T;
}
