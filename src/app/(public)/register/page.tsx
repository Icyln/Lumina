import Link from "next/link";
import { AuthForm } from "@/components/auth-form";
import { Logo } from "@/components/layout/logo";

export const metadata = { title: "Create account" };
export default function RegisterPage() {
  return (
    <main className="grid min-h-screen place-items-center bg-parchment px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-7 text-center">
          <Logo />
          <h1 className="mt-5 font-scripture text-3xl font-semibold">Create your reading space</h1>
          <p className="mt-2 text-sm text-muted">Start with one chapter and build a meaningful rhythm.</p>
        </div>
        <section className="card p-6 sm:p-8">
          <AuthForm mode="register" />
          <p className="mt-6 text-center text-sm text-muted">
            Already have an account?{" "}
            <Link className="font-semibold text-brand" href="/login">
              Sign in
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
}
