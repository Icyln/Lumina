"use client";

import { LoaderCircle } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

export function AuthForm({
  mode,
  demoEnabled = false,
}: {
  mode: "login" | "register";
  demoEnabled?: boolean;
}) {
  const search = useSearchParams();
  const [hydrated, setHydrated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setHydrated(true);
  }, []);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!hydrated || loading || demoLoading) return;

    const form = new FormData(event.currentTarget);
    const payload = Object.fromEntries(form.entries());

    setLoading(true);
    setError("");

    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await response.json().catch(() => ({}))) as {
        message?: string;
        redirect?: string;
      };

      if (!response.ok) {
        setError(data.message || "Something went wrong. Please try again.");
        setLoading(false);
        return;
      }

      // Authentication changes an httpOnly session cookie that protected Server
      // Components and proxy.ts must see on the very next request. A full browser
      // navigation is deliberate here: it gives the next document request the new
      // cookie and avoids racing router.push() with router.refresh().
      const target = data.redirect || search.get("next") || "/today";
      window.location.assign(target);
    } catch {
      setError("The server could not be reached. Please try again.");
      setLoading(false);
    }
  }

  async function openDemo() {
    if (!hydrated || loading || demoLoading) return;

    setDemoLoading(true);
    setError("");

    try {
      const response = await fetch("/api/auth/demo", { method: "POST" });
      const data = (await response.json().catch(() => ({}))) as {
        message?: string;
        redirect?: string;
      };

      if (!response.ok) {
        setError(data.message || "The demo is temporarily unavailable.");
        setDemoLoading(false);
        return;
      }

      window.location.assign(data.redirect || "/today");
    } catch {
      setError("The server could not be reached. Please try again.");
      setDemoLoading(false);
    }
  }

  const disabled = !hydrated || loading || demoLoading;

  return (
    <form onSubmit={submit} className="space-y-5">
      {mode === "register" ? (
        <div>
          <label className="label" htmlFor="name">
            Name
          </label>
          <input
            className="field"
            id="name"
            name="name"
            autoComplete="name"
            required
            minLength={2}
            placeholder="Your name"
          />
        </div>
      ) : null}

      <div>
        <label className="label" htmlFor="email">
          Email
        </label>
        <input
          className="field"
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="you@example.com"
        />
      </div>

      <div>
        <label className="label" htmlFor="password">
          Password
        </label>
        <input
          className="field"
          id="password"
          name="password"
          type="password"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          required
          minLength={8}
          placeholder="At least 8 characters"
        />
      </div>

      {mode === "register" ? (
        <div>
          <label className="label" htmlFor="confirmPassword">
            Confirm password
          </label>
          <input
            className="field"
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
          />
        </div>
      ) : (
        <label className="flex items-center gap-3 text-sm text-muted">
          <input
            type="checkbox"
            name="remember"
            value="true"
            className="size-4 accent-[var(--brand)]"
          />
          Keep me signed in
        </label>
      )}

      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-danger bg-paper px-4 py-3 text-sm text-danger"
        >
          {error}
        </div>
      ) : null}

      <button
        disabled={disabled}
        aria-busy={loading}
        className="btn-primary w-full"
        type="submit"
      >
        {loading ? <LoaderCircle className="animate-spin" size={18} /> : null}
        {mode === "login" ? "Sign in" : "Create account"}
      </button>

      {mode === "login" && demoEnabled ? (
        <button
          disabled={disabled}
          aria-busy={demoLoading}
          className="btn-secondary w-full"
          type="button"
          onClick={openDemo}
        >
          {demoLoading ? <LoaderCircle className="animate-spin" size={18} /> : null}
          Explore the read-only demo
        </button>
      ) : null}
    </form>
  );
}
