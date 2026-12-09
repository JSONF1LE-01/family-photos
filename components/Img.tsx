"use client";

import { useEffect, useRef, useState } from "react";

const TRIES = 4;

/**
 * An <img> that tries again when a photo fails to load. Photos come from the home server,
 * and a connection now and then drops; each retry asks the site for a fresh link.
 */
export function Img({ src, ...rest }: React.ImgHTMLAttributes<HTMLImageElement> & { src: string }) {
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLImageElement>(null);
  useEffect(() => { setAttempt(0); setFailed(false); }, [src]);
  const pending = useRef(false);
  const retry = () => {
    if (pending.current) return;
    if (attempt + 1 >= TRIES) return setFailed(true);
    pending.current = true;
    setTimeout(() => { pending.current = false; setAttempt((a) => a + 1); }, 800 * (attempt + 1) ** 2);
  };
  // A photo that failed before the page finished loading never fires onError in React, so check once on mount.
  useEffect(() => {
    const el = ref.current;
    if (el && el.complete && el.naturalWidth === 0 && el.currentSrc) retry();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const url = attempt ? `${src}${src.includes("?") ? "&" : "?"}retry=${attempt}` : src;
  return (
    // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
    <img
      {...rest}
      ref={ref}
      src={url}
      data-failed={failed || undefined}
      onError={(e) => {
        rest.onError?.(e);
        retry();
      }}
    />
  );
}
