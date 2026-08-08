"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { LoaderCircle } from "lucide-react";
import { useState } from "react";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const search = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const payload = Object.fromEntries(form.entries());
    const response = await fetch(`/api/auth/${mode}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      setError(data.message || "Something went wrong. Please try again.");
      setLoading(false);
      return;
    }
    router.push(data.redirect || search.get("next") || "/today");
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      {mode === "register" ? (
        <div><label className="label" htmlFor="name">Name</label><input className="field" id="name" name="name" autoComplete="name" required minLength={2} placeholder="Your name" /></div>
      ) : null}
      <div><label className="label" htmlFor="email">Email</label><input className="field" id="email" name="email" type="email" autoComplete="email" required placeholder="you@example.com" /></div>
      <div><label className="label" htmlFor="password">Password</label><input className="field" id="password" name="password" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} required minLength={8} placeholder="At least 8 characters" /></div>
      {mode === "register" ? (
        <div><label className="label" htmlFor="confirmPassword">Confirm password</label><input className="field" id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" required minLength={8} /></div>
      ) : (
        <label className="flex items-center gap-3 text-sm text-muted"><input type="checkbox" name="remember" value="true" className="size-4 accent-[var(--brand)]" /> Keep me signed in</label>
      )}
      {error ? <div role="alert" className="rounded-xl border border-danger bg-paper px-4 py-3 text-sm text-danger">{error}</div> : null}
      <button disabled={loading} className="btn-primary w-full" type="submit">
        {loading ? <LoaderCircle className="animate-spin" size={18} /> : null}
        {mode === "login" ? "Sign in" : "Create account"}
      </button>
    </form>
  );
}
