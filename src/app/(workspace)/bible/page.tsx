import { BibleWorkspace } from "@/features/bible/bible-workspace";
import { requireUser } from "@/lib/auth";
import { chapterCountByBook } from "@/config/bible";

export const metadata = { title: "Bible" };

export default async function BiblePage({ searchParams }: { searchParams: Promise<{ book?: string; chapter?: string }> }) {
  const user = await requireUser();
  const query = await searchParams;
  const book = query.book && chapterCountByBook[query.book] ? query.book : user.lastReadBook || "John";
  const requested = Number(query.chapter || user.lastReadChapter || 1);
  const chapter = Math.min(Math.max(1, requested), chapterCountByBook[book]);
  return <BibleWorkspace initialBook={book} initialChapter={chapter} fontSize={user.settings?.fontSize || 19} lineWidth={user.settings?.lineWidth || "COMFORTABLE"} showVerseNumbers={user.settings?.showVerseNumbers ?? true} />;
}
