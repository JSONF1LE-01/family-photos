"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Board, seedBoards } from "./data";

type Store = {
  boards: Board[];
  createBoard: (b: Omit<Board, "slug" | "photoIds">, photoIds?: string[]) => Board;
  setOnBoard: (slug: string, photoIds: string[], on: boolean) => void;
  unlocked: Set<string>;
  unlock: (slug: string, password: string) => boolean;
  selected: string[];
  toggleSelected: (id: string) => void;
  selectMany: (ids: string[]) => void;
  clearSelected: () => void;
  selecting: boolean;
  setSelecting: (v: boolean) => void;
};

const Ctx = createContext<Store | null>(null);
const KEY = "photos-prototype-boards";

const slugify = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "board";

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [boards, setBoards] = useState<Board[]>(seedBoards);
  const [unlocked, setUnlocked] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<string[]>([]);
  const [selecting, setSelecting] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem(KEY);
    if (saved) setBoards(JSON.parse(saved));
  }, []);

  const save = useCallback((next: Board[]) => {
    setBoards(next);
    localStorage.setItem(KEY, JSON.stringify(next));
  }, []);

  const value = useMemo<Store>(() => ({
    boards,
    createBoard: (b, photoIds = []) => {
      let slug = slugify(b.name);
      while (boards.some((x) => x.slug === slug)) slug += "-2";
      const board: Board = { ...b, slug, photoIds: [...photoIds] };
      save([...boards, board]);
      if (board.visibility === "private") setUnlocked((u) => new Set(u).add(slug));
      return board;
    },
    setOnBoard: (slug, ids, on) =>
      save(boards.map((b) => b.slug !== slug ? b : {
        ...b,
        photoIds: on
          ? Array.from(new Set([...b.photoIds, ...ids]))
          : b.photoIds.filter((p) => !ids.includes(p)),
      })),
    unlocked,
    unlock: (slug, password) => {
      const ok = boards.find((b) => b.slug === slug)?.password === password;
      if (ok) setUnlocked((u) => new Set(u).add(slug));
      return ok;
    },
    selected,
    toggleSelected: (id) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id])),
    selectMany: (ids) => setSelected((s) => Array.from(new Set([...s, ...ids]))),
    clearSelected: () => setSelected([]),
    selecting,
    setSelecting: (v) => { setSelecting(v); if (!v) setSelected([]); },
  }), [boards, unlocked, selected, selecting, save]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore must be used inside StoreProvider");
  return s;
}
