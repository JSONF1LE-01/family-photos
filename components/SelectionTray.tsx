"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import { formatBytes, img } from "@/lib/types";
import { DownloadIcon, SaveIcon } from "./Icons";
import { SaveToBoard } from "./SaveToBoard";

const MAX_ZIP = 300;

/** The stack of picked prints that rises from the bottom while selecting. */
export function SelectionTray() {
  const { selected, clearSelected, setSelecting } = useStore();
  const [saving, setSaving] = useState(false);
  if (selected.length === 0) return null;

  const total = selected.reduce((n, p) => n + p.bytes, 0);
  const stack = selected.slice(-5);
  const tilt = [-9, 5, -3, 8, -1];
  const tooMany = selected.length > MAX_ZIP;

  return (
    <aside className="tray" aria-label="Selected photos">
      <div className="tray-stack" aria-hidden="true">
        {stack.map((p, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={p.id} src={img.thumb(p.id)} alt="" className="print" style={{ transform: `translateX(${i * 14}px) rotate(${tilt[i]}deg)`, zIndex: i }} />
        ))}
      </div>
      <p className="tray-count" aria-live="polite">
        <strong>{selected.length} {selected.length === 1 ? "photo" : "photos"}</strong>
        <span>{tooMany ? `Pick ${MAX_ZIP} or fewer to zip` : formatBytes(total)}</span>
      </p>
      <div className="tray-actions">
        <button type="button" className="btn btn-ghost-dark" onClick={() => { clearSelected(); setSelecting(false); }}>Clear</button>
        <div className="tray-save">
          <button type="button" className="btn btn-ghost-dark" onClick={() => setSaving((v) => !v)}><SaveIcon /> Save to board</button>
          {saving && <SaveToBoard photoIds={selected.map((p) => p.id)} onClose={() => setSaving(false)} align="up" />}
        </div>
        {/* A plain form post lets the browser stream the zip straight to disk. */}
        <form method="post" action="/api/zip">
          <input type="hidden" name="ids" value={selected.map((p) => p.id).join(",")} />
          <button type="submit" className="btn btn-accent" disabled={tooMany}><DownloadIcon /> Download zip</button>
        </form>
      </div>
    </aside>
  );
}
