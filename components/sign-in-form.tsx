"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAccess } from "./access";
import { Button } from "./ui/button";
import { api } from "@/lib/view";

export function SignInForm() {
  const access = useAccess();
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api("/api/auth/login", { method: "POST", body: JSON.stringify({ password }) });
      router.push("/");
      router.refresh();
      window.location.assign("/");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Sign in did not go through.");
      setBusy(false);
    }
  }

  if (!access.ready) return <div className="h-40 rounded-card bg-paper-sunken" aria-busy="true" />;

  if (access.canWrite) {
    return (
      <div className="mx-auto max-w-md">
        <h1 className="font-display text-4xl leading-none">You are signed in</h1>
        <p className="mt-3 text-sm leading-6 text-ink-soft">This browser can change meetings, tasks, and drafts.</p>
        <Button className="mt-6" asChild>
          <Link href="/">Back to the studio</Link>
        </Button>
      </div>
    );
  }

  if (!access.authConfigured) {
    return (
      <div className="mx-auto max-w-md">
        <h1 className="font-display text-4xl leading-none">Read only demo</h1>
        <p className="mt-3 text-sm leading-6 text-ink-soft">
          No admin password is set, so this studio can be viewed and nothing in it can be changed. Set ADMIN_PASSWORD to at least 8 characters, then come back to sign in.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md">
      <h1 className="font-display text-4xl leading-none">Sign in</h1>
      <p className="mt-3 text-sm leading-6 text-ink-soft">The admin password opens changes for this browser. It is stored in an httpOnly cookie.</p>
      <form className="mt-6 space-y-3" onSubmit={submit}>
        <label className="block text-sm">
          <span className="mb-1.5 block font-medium">Admin password</span>
          <input
            className="field"
            type="password"
            name="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </label>
        {error ? <p role="alert" className="rounded-xl bg-rose-soft px-3 py-2 text-sm text-rose">{error}</p> : null}
        <Button type="submit" disabled={busy}>{busy ? "Checking" : "Sign in"}</Button>
      </form>
    </div>
  );
}
