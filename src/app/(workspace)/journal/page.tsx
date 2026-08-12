import { JournalWorkspace } from "@/features/journal/journal-workspace";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
export const metadata = { title: "Journal" };
export default async function JournalPage() {
  const user = await requireUser();
  const entries = await prisma.journalEntry.findMany({ where: { userId: user.id }, orderBy: { updatedAt: "desc" } });
  return (
    <div className="space-y-7">
      <header>
        <p className="eyebrow">Personal study desk</p>
        <h1 className="page-title mt-3">Scripture journal</h1>
        <p className="mt-3 max-w-2xl text-base leading-7 text-muted">
          Keep reflections, prayers, gratitude, sermon notes, and reading observations in one quiet place.
        </p>
      </header>
      <JournalWorkspace
        entries={entries.map((entry) => ({
          ...entry,
          createdAt: entry.createdAt.toISOString(),
          updatedAt: entry.updatedAt.toISOString(),
        }))}
      />
    </div>
  );
}
