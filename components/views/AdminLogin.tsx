"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/store";

type Step = { step: string; ok: boolean; detail?: string };

function StorageCheck() {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; steps: Step[] } | null>(null);
  const [error, setError] = useState("");
  return (
    <div className="storage-check">
      <h2>Storage</h2>
      <p>Run this once after setting up storage, and again whenever the site&rsquo;s address changes. It also lets this address upload to the bucket.</p>
      <button
        type="button"
        className="btn"
        disabled={busy}
        onClick={async () => {
          setBusy(true); setError(""); setResult(null);
          try { setResult(await api("/api/admin/storage", { method: "POST" })); }
          catch (e) { setError((e as Error).message); }
          finally { setBusy(false); }
        }}
      >
        {busy ? "Checking…" : "Check and set up storage"}
      </button>
      {error && <p className="form-error" role="alert">{error}</p>}
      {result && (
        <ul className="check-list" aria-live="polite">
          {result.steps.map((s) => (
            <li key={s.step} className={s.ok ? "ok" : "bad"}>
              {s.ok ? "Done" : "Failed"}: {s.step}
              {s.detail && <span className="meta">{s.detail}</span>}
            </li>
          ))}
          {result.ok && <li className="ok"><strong>Storage is ready.</strong> <Link href="/upload">Add photos</Link></li>}
        </ul>
      )}
    </div>
  );
}

export function AdminLogin({ signedIn }: { signedIn: boolean }) {
  const router = useRouter();
  const [error, setError] = useState("");
  if (signedIn) {
    return (
      <section className="gate admin">
        <h1>You&rsquo;re signed in</h1>
        <p>You can add photos to the main gallery and delete any photo or board.</p>
        <Link href="/upload" className="btn btn-accent">Add photos</Link>
        <StorageCheck />
      </section>
    );
  }
  return (
    <section className="gate">
      <h1>Owner sign in</h1>
      <p>For managing the site. Family don&rsquo;t need to sign in.</p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setError("");
          try {
            await api("/api/admin/login", { method: "POST", json: { password: String(new FormData(e.currentTarget).get("pw") || "") } });
            router.refresh();
          } catch (err) {
            setError((err as Error).message);
          }
        }}
      >
        <label className="sr-only" htmlFor="pw">Password</label>
        <input id="pw" name="pw" type="password" autoFocus autoComplete="current-password" placeholder="Admin password" aria-invalid={!!error} />
        <button type="submit" className="btn btn-accent">Sign in</button>
      </form>
      {error && <p className="form-error" role="alert">{error}</p>}
    </section>
  );
}
