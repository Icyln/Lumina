import { BookOpen, Brain, CheckCircle2, Clock3 } from "lucide-react";
import Link from "next/link";
import { MemoryReview } from "@/features/memory/memory-review";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
export const metadata = { title: "Scripture Memory" };
export default async function MemoryPage() {
  const user = await requireUser();
  const [due, all] = await Promise.all([
    prisma.memoryVerse.findMany({
      where: { userId: user.id, nextReviewAt: { lte: new Date() } },
      orderBy: { nextReviewAt: "asc" },
    }),
    prisma.memoryVerse.findMany({ where: { userId: user.id }, orderBy: { updatedAt: "desc" } }),
  ]);
  const remembered = all.filter((v) => v.status === "REMEMBERED").length;
  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Remember</p>
          <h1 className="page-title mt-3">Scripture memory</h1>
          <p className="mt-3 max-w-2xl text-base leading-7 text-muted">
            Return to saved verses through a simple review rhythm. There is no score and no penalty.
          </p>
        </div>
        <Link href="/bible" className="btn-secondary">
          <BookOpen size={18} />
          Find a verse
        </Link>
      </header>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card p-5">
          <Clock3 className="text-clay" />
          <p className="mt-3 text-3xl font-bold">{due.length}</p>
          <p className="text-sm text-muted">Due today</p>
        </div>
        <div className="card p-5">
          <Brain className="text-brand" />
          <p className="mt-3 text-3xl font-bold">{all.length}</p>
          <p className="text-sm text-muted">Saved verses</p>
        </div>
        <div className="card p-5">
          <CheckCircle2 className="text-success" />
          <p className="mt-3 text-3xl font-bold">{remembered}</p>
          <p className="text-sm text-muted">Remembered</p>
        </div>
      </div>
      <MemoryReview
        verses={due.map((v) => ({
          id: v.id,
          reference: v.reference,
          text: v.text,
          status: v.status,
          successfulReviews: v.successfulReviews,
        }))}
      />
      <section className="card p-6">
        <h2 className="font-scripture text-2xl font-semibold">Your saved verses</h2>
        <div className="mt-5 divide-y divide-line">
          {all.length ? (
            all.map((v) => (
              <article key={v.id} className="grid gap-3 py-5 first:pt-0 sm:grid-cols-[160px_1fr_auto]">
                <div>
                  <p className="font-semibold text-brand">{v.reference}</p>
                  <p className="mt-1 text-xs text-muted">{v.status.toLowerCase()}</p>
                </div>
                <p className="font-scripture leading-7">{v.text}</p>
                <Link
                  href={`/bible?book=${encodeURIComponent(v.book)}&chapter=${v.chapter}`}
                  className="text-sm font-semibold text-brand"
                >
                  Open
                </Link>
              </article>
            ))
          ) : (
            <p className="text-sm text-muted">No verses saved yet.</p>
          )}
        </div>
      </section>
    </div>
  );
}
