"use client";

import { useState } from "react";
import { formatBytes, photoById } from "@/lib/data";
import { downloadZip } from "@/lib/download";
import { useStore } from "@/lib/store";
import { DownloadIcon, SaveIcon } from "./Icons";
import { SaveToBoard } from "./SaveToBoard";

/** The stack of picked prints that rises from the bottom while selecting. */
export function SelectionTray() {
  const { selected, clearSelected, setSelecting } = useStore();
  const [progress, setProgress] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const list = selected.map((id) => photoById(id)!).filter(Boolean);
  if (list.length === 0) return null;

  const total = list.reduce((n, p) => n + p.bytes, 0);
  const stack = list.slice(-5);
  const tilt = [-9, 5, -3, 8, -1];

  return (
    <aside className="tray" aria-label="Selected photos">
      <div className="tray-stack" aria-hidden="true">
        {stack.map((p, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={p.id} src={p.src} alt="" className="print" style={{ transform: `translateX(${i * 14}px) rotate(${tilt[i]}deg)`, zIndex: i }} />
        ))}
      </div>
      <p className="tray-count" aria-live="polite">
        {progress === null ? (
          <><strong>{list.length} {list.length === 1 ? "photo" : "photos"}</strong> <span>{formatBytes(total)}</span></>
        ) : (
          <strong>Zipping {progress} of {list.length}</strong>
        )}
      </p>
      <div className="tray-actions">
        <button type="button" className="btn btn-ghost-dark" onClick={() => { clearSelected(); setSelecting(false); }}>Clear</button>
        <div className="tray-save">
          <button type="button" className="btn btn-ghost-dark" onClick={() => setSaving((v) => !v)}><SaveIcon /> Save to board</button>
          {saving && <SaveToBoard photoIds={selected} onClose={() => setSaving(false)} align="up" />}
        </div>
        <button
          type="button"
          className="btn btn-accent"
          disabled={progress !== null}
          onClick={async () => {
            setProgress(0);
            await downloadZip(list, `photos-${list.length}`, setProgress);
            setProgress(null);
          }}
        >
          <DownloadIcon /> Download zip
        </button>
      </div>
    </aside>
  );
}
