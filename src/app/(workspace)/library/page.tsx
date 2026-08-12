import { LibraryWorkspace } from "@/features/library/library-workspace";
import { bibleBooks } from "@/config/bible";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "Library" };

export default async function LibraryPage() {
  const user = await requireUser();
  const [highlights, bookmarks, notes, memory, progress, completedPlans] = await Promise.all([
    prisma.highlight.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } }),
    prisma.bookmark.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } }),
    prisma.verseNote.findMany({ where: { userId: user.id }, orderBy: { updatedAt: "desc" } }),
    prisma.memoryVerse.findMany({ where: { userId: user.id }, orderBy: { updatedAt: "desc" } }),
    prisma.readingProgress.findMany({ where: { userId: user.id }, orderBy: { completedAt: "desc" } }),
    prisma.userPlan.findMany({
      where: { userId: user.id, status: "COMPLETED" },
      include: { plan: true },
      orderBy: { updatedAt: "desc" },
    }),
  ]);

  const chapterSets = new Map<string, Set<number>>();
  for (const item of progress) {
    const set = chapterSets.get(item.book) ?? new Set<number>();
    set.add(item.chapter);
    chapterSets.set(item.book, set);
  }
  const completedBooks = bibleBooks
    .filter(([book, chapterCount]) => (chapterSets.get(book)?.size ?? 0) >= chapterCount)
    .map(([book, chapterCount]) => ({
      book,
      chapterCount,
      completedAt: progress.find((item) => item.book === book)?.completedAt ?? new Date(),
    }));

  const items = [
    ...highlights.map((item) => ({
      id: item.id,
      kind: "Highlight" as const,
      reference: `${item.book} ${item.chapter}:${item.verse}`,
      text: item.text,
      color: item.color,
      href: `/bible?book=${encodeURIComponent(item.book)}&chapter=${item.chapter}`,
      createdAt: item.createdAt.toISOString(),
    })),
    ...bookmarks.map((item) => ({
      id: item.id,
      kind: "Bookmark" as const,
      reference: `${item.book} ${item.chapter}:${item.verse}`,
      text: item.text,
      href: `/bible?book=${encodeURIComponent(item.book)}&chapter=${item.chapter}`,
      createdAt: item.createdAt.toISOString(),
    })),
    ...notes.map((item) => ({
      id: item.id,
      kind: "Note" as const,
      reference: `${item.book} ${item.chapter}${item.verse ? `:${item.verse}` : ""}`,
      title: item.title,
      text: item.content,
      href: `/bible?book=${encodeURIComponent(item.book)}&chapter=${item.chapter}`,
      createdAt: item.createdAt.toISOString(),
    })),
    ...memory.map((item) => ({
      id: item.id,
      kind: "Memory Verse" as const,
      reference: item.reference,
      text: item.text,
      title: item.status === "REMEMBERED" ? "Remembered verse" : "Verse in review",
      href: "/memory",
      createdAt: item.updatedAt.toISOString(),
    })),
    ...completedBooks.map((item) => ({
      id: `book-${item.book}`,
      kind: "Completed Book" as const,
      reference: `${item.chapterCount} chapters`,
      title: item.book,
      text: `You completed every chapter in ${item.book}.`,
      href: `/bible?book=${encodeURIComponent(item.book)}&chapter=1`,
      createdAt: item.completedAt.toISOString(),
    })),
    ...completedPlans.map((item) => ({
      id: item.id,
      kind: "Completed Plan" as const,
      reference: `${item.plan.durationDays} days`,
      title: item.plan.title,
      text: item.plan.description,
      href: `/plans/${item.plan.slug}`,
      createdAt: item.updatedAt.toISOString(),
    })),
  ].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <div className="space-y-8">
      <header>
        <p className="eyebrow">Your personal collection</p>
        <h1 className="page-title mt-3">Library</h1>
        <p className="mt-3 max-w-2xl text-base leading-7 text-muted">
          Highlights, bookmarks, notes, remembered verses, completed books, and finished plans become a lasting record
          of your journey.
        </p>
      </header>
      <LibraryWorkspace items={items} />
    </div>
  );
}
