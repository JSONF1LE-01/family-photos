"use client";

import { useState } from "react";
import { GridToolbar, PhotoGrid } from "@/components/PhotoGrid";
import { albums, photos } from "@/lib/data";

export default function Gallery() {
  const [album, setAlbum] = useState<string | null>(null);
  const shown = album ? photos.filter((p) => p.album === album) : photos;
  return (
    <>
      <section className="intro">
        <h1>Take whatever you like.</h1>
        <p>Every photo downloads at full size. Pick a few and get them as one zip, or save them to a board to come back to.</p>
      </section>
      <GridToolbar photos={shown}>
        <div className="chips" role="group" aria-label="Filter by album">
          <button type="button" className="chip" aria-pressed={album === null} onClick={() => setAlbum(null)}>All {photos.length}</button>
          {albums.map((a) => (
            <button key={a} type="button" className="chip" aria-pressed={album === a} onClick={() => setAlbum(a)}>{a}</button>
          ))}
        </div>
      </GridToolbar>
      <PhotoGrid photos={shown} />
    </>
  );
}
