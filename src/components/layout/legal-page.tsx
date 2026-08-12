import Link from "next/link";
import { PublicHeader } from "@/components/layout/public-header";

export function LegalPage({
  eyebrow,
  title,
  lastUpdated,
  children,
}: {
  eyebrow: string;
  title: string;
  lastUpdated: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-parchment">
      <PublicHeader />
      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
        <header className="rounded-xl2 border border-line bg-paper p-6 shadow-card sm:p-8">
          <p className="eyebrow">{eyebrow}</p>
          <h1 className="mt-3 text-4xl font-bold tracking-tight text-ink sm:text-5xl">{title}</h1>
          <p className="mt-4 text-sm font-medium text-muted">Last updated {lastUpdated}</p>
        </header>

        <article className="mt-6 rounded-xl2 border border-line bg-surface p-6 shadow-card sm:p-8">
          <div className="space-y-7 text-sm leading-7 text-muted [&_a]:font-semibold [&_a]:text-brand [&_a]:underline [&_a]:underline-offset-2 [&_h2]:pt-2 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-ink [&_h3]:text-base [&_h3]:font-bold [&_h3]:text-ink [&_li]:pl-1 [&_strong]:text-ink">
            {children}
          </div>
        </article>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/" className="btn-secondary">
            Return to Lumina
          </Link>
          <Link href="/privacy" className="btn-quiet">
            Privacy
          </Link>
          <Link href="/terms" className="btn-quiet">
            Terms
          </Link>
          <Link href="/copyright" className="btn-quiet">
            Bible & copyright
          </Link>
        </div>
      </main>
    </div>
  );
}
