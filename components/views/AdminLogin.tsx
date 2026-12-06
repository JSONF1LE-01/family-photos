"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/store";

export function AdminLogin({ signedIn }: { signedIn: boolean }) {
  const router = useRouter();
  const [error, setError] = useState("");
  if (signedIn) {
    return (
      <section className="gate">
        <h1>You&rsquo;re signed in</h1>
        <p>You can add photos to the main gallery and delete any photo or board.</p>
        <Link href="/upload" className="btn btn-accent">Add photos</Link>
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
            router.push("/upload");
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
