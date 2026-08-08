import Link from "next/link";
import { AuthForm } from "@/components/auth-form";
import { Logo } from "@/components/layout/logo";

export const metadata = { title: "Sign in" };
export default function LoginPage() {
  return <main className="grid min-h-screen place-items-center bg-parchment px-4 py-12"><div className="w-full max-w-md"><div className="mb-7 text-center"><Logo /><h1 className="mt-5 text-3xl font-semibold">Welcome back</h1><p className="mt-2 text-sm text-muted">Continue to Your Workspace as a Reader or an Administrator</p></div><section className="card p-6 sm:p-8"><AuthForm mode="login" /><p className="mt-6 text-center text-sm text-muted">New to Lumina? <Link className="font-semibold text-brand" href="/register">Create an account</Link></p><div className="mt-5 space-y-2 rounded-xl bg-parchment p-4 text-xs leading-5 text-muted"><p><strong className="text-ink">User demo:</strong> demo@lumina.app / Welcome123!</p><p><strong className="text-ink">Admin demo:</strong> admin@lumina.app / Admin123!</p></div></section></div></main>;
}
