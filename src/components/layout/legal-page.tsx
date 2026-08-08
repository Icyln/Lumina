import Link from "next/link";
import { PublicHeader } from "@/components/layout/public-header";

export function LegalPage({ eyebrow, title, children }: { eyebrow: string; title: string; children: React.ReactNode }) {
  return <div className="min-h-screen bg-parchment"><PublicHeader/><main className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16"><p className="eyebrow">{eyebrow}</p><h1 className="mt-3 text-4xl font-bold tracking-tight">{title}</h1><div className="mt-8 space-y-6 text-sm leading-7 text-muted">{children}</div><Link href="/" className="btn-secondary mt-10">Return to Lumina</Link></main></div>;
}
