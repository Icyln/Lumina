import Link from "next/link";
import { AuthForm } from "@/components/auth-form";
import { Logo } from "@/components/layout/logo";

export const metadata = { title: "Sign in" };

export default function LoginPage() {
  const demoEnabled = process.env.SEED_DEMO_ACCOUNT === "true";

  return (
    <main className="grid min-h-screen place-items-center bg-parchment px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-7 text-center">
          <Logo />
          <h1 className="mt-5 text-3xl font-semibold">Welcome back</h1>
          <p className="mt-2 text-sm text-muted">Continue to your workspace as a reader or administrator.</p>
        </div>
        <section className="card p-6 sm:p-8">
          <AuthForm mode="login" demoEnabled={demoEnabled} />
          <p className="mt-6 text-center text-sm text-muted">
            New to Lumina?{" "}
            <Link className="font-semibold text-brand" href="/register">
              Create an account
            </Link>
          </p>
          {demoEnabled ? (
            <p className="mt-5 rounded-xl bg-parchment p-4 text-xs leading-5 text-muted">
              The shared portfolio demo is read-only. Use the demo button above; no public administrator password is
              embedded in the app.
            </p>
          ) : null}
        </section>
      </div>
    </main>
  );
}
