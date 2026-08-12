import Link from "next/link";
import { Bookmark, Compass, Highlighter, NotebookPen, ScrollText, Search } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
export const metadata = { title: "Search" };
export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const user = await requireUser();
  const { q = "" } = await searchParams;
  const query = q.trim();
  const empty = { notes: [], journal: [], highlights: [], bookmarks: [], figures: [], plans: [] };
  const results = query
    ? await Promise.all([
        prisma.verseNote.findMany({
          where: {
            userId: user.id,
            OR: [
              { title: { contains: query, mode: "insensitive" } },
              { content: { contains: query, mode: "insensitive" } },
              { tags: { has: query.toLowerCase() } },
            ],
          },
          take: 10,
          orderBy: { updatedAt: "desc" },
        }),
        prisma.journalEntry.findMany({
          where: {
            userId: user.id,
            OR: [
              { title: { contains: query, mode: "insensitive" } },
              { content: { contains: query, mode: "insensitive" } },
              { scriptureReference: { contains: query, mode: "insensitive" } },
            ],
          },
          take: 10,
          orderBy: { updatedAt: "desc" },
        }),
        prisma.highlight.findMany({
          where: { userId: user.id, text: { contains: query, mode: "insensitive" } },
          take: 10,
          orderBy: { createdAt: "desc" },
        }),
        prisma.bookmark.findMany({
          where: { userId: user.id, text: { contains: query, mode: "insensitive" } },
          take: 10,
          orderBy: { createdAt: "desc" },
        }),
        prisma.biblicalFigure.findMany({
          where: {
            OR: [
              { name: { contains: query, mode: "insensitive" } },
              { description: { contains: query, mode: "insensitive" } },
              { characterQuality: { contains: query, mode: "insensitive" } },
            ],
          },
          take: 10,
          orderBy: { displayOrder: "asc" },
        }),
        prisma.readingPlan.findMany({
          where: {
            AND: [
              { OR: [{ isCustom: false }, { ownerId: user.id }] },
              {
                OR: [
                  { title: { contains: query, mode: "insensitive" } },
                  { description: { contains: query, mode: "insensitive" } },
                  { category: { contains: query, mode: "insensitive" } },
                ],
              },
            ],
          },
          take: 10,
        }),
      ])
    : null;
  const data = results
    ? {
        notes: results[0],
        journal: results[1],
        highlights: results[2],
        bookmarks: results[3],
        figures: results[4],
        plans: results[5],
      }
    : empty;
  const total = Object.values(data).reduce((sum, items) => sum + items.length, 0);
  const sections = [
    {
      title: "Verse notes",
      icon: NotebookPen,
      items: data.notes.map((i) => ({
        id: i.id,
        title: i.title,
        text: i.content,
        href: `/bible?book=${encodeURIComponent(i.book)}&chapter=${i.chapter}`,
      })),
    },
    {
      title: "Journal",
      icon: NotebookPen,
      items: data.journal.map((i) => ({ id: i.id, title: i.title, text: i.content, href: "/journal" })),
    },
    {
      title: "Highlights",
      icon: Highlighter,
      items: data.highlights.map((i) => ({
        id: i.id,
        title: `${i.book} ${i.chapter}:${i.verse}`,
        text: i.text,
        href: `/bible?book=${encodeURIComponent(i.book)}&chapter=${i.chapter}`,
      })),
    },
    {
      title: "Bookmarks",
      icon: Bookmark,
      items: data.bookmarks.map((i) => ({
        id: i.id,
        title: `${i.book} ${i.chapter}:${i.verse}`,
        text: i.text,
        href: `/bible?book=${encodeURIComponent(i.book)}&chapter=${i.chapter}`,
      })),
    },
    {
      title: "Journey Figures",
      icon: Compass,
      items: data.figures.map((i) => ({ id: i.id, title: i.name, text: i.description, href: `/journey/${i.slug}` })),
    },
    {
      title: "Reading plans",
      icon: ScrollText,
      items: data.plans.map((i) => ({ id: i.id, title: i.title, text: i.description, href: `/plans/${i.slug}` })),
    },
  ];
  return (
    <div className="space-y-8">
      <header>
        <p className="eyebrow">Search your workspace</p>
        <h1 className="page-title mt-3">{query ? `Results for “${query}”` : "Search Lumina"}</h1>
        <p className="mt-3 text-base text-muted">
          {query
            ? `${total} matching item${total === 1 ? "" : "s"}`
            : "Use the search box above to find saved verses, notes, figures, and plans."}
        </p>
      </header>
      {query && total === 0 ? (
        <div className="paper-card p-12 text-center">
          <Search className="mx-auto text-brand" size={32} />
          <h2 className="mt-4 font-scripture text-2xl font-semibold">No matches found</h2>
          <p className="mt-2 text-sm text-muted">
            Try a shorter word, a Scripture reference, a person’s name, or a topic.
          </p>
        </div>
      ) : (
        <div className="space-y-7">
          {sections
            .filter((s) => s.items.length)
            .map(({ title, icon: Icon, items }) => (
              <section key={title} className="card p-6">
                <div className="flex items-center gap-3">
                  <span className="grid size-10 place-items-center rounded-xl bg-parchment text-brand">
                    <Icon size={18} />
                  </span>
                  <h2 className="font-scripture text-2xl font-semibold">{title}</h2>
                </div>
                <div className="mt-5 grid gap-3 lg:grid-cols-2">
                  {items.map((item) => (
                    <Link
                      key={item.id}
                      href={item.href}
                      className="rounded-xl border border-line bg-paper p-4 transition hover:border-brand"
                    >
                      <h3 className="font-semibold">{item.title}</h3>
                      <p className="mt-2 line-clamp-3 text-sm leading-6 text-muted">{item.text}</p>
                    </Link>
                  ))}
                </div>
              </section>
            ))}
        </div>
      )}
    </div>
  );
}
