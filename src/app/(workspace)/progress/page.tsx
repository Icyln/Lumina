import { subDays } from "date-fns";
import { BookCheck, Brain, Clock3, Library, NotebookPen, Target } from "lucide-react";
import { ProgressBar } from "@/components/ui/progress-bar";
import { chapterCountByBook, totalBibleChapters } from "@/config/bible";
import { MonthlyReadingCalendar } from "@/features/progress/monthly-reading-calendar";
import { requireUser } from "@/lib/auth";
import { getActivePlan } from "@/lib/plans";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "Progress" };

export default async function ProgressPage() {
  const user = await requireUser();
  const [progress, sessions, notes, memory, activePlan] = await Promise.all([
    prisma.readingProgress.findMany({ where: { userId: user.id }, orderBy: { completedAt: "desc" } }),
    prisma.readingSession.findMany({
      where: {
        userId: user.id,
        durationSeconds: { gte: 60 },
        startedAt: { gte: subDays(new Date(), 28) },
        OR: [{ completed: true }, { lastVerse: { not: null } }],
      },
    }),
    prisma.verseNote.count({ where: { userId: user.id } }),
    prisma.memoryVerse.count({ where: { userId: user.id, status: "REMEMBERED" } }),
    getActivePlan(user.id),
  ]);
  const byBook = new Map<string, Set<number>>();
  for (const item of progress) {
    const set = byBook.get(item.book) || new Set<number>();
    set.add(item.chapter);
    byBook.set(item.book, set);
  }
  const completedBooks = [...byBook.entries()]
    .filter(([book, set]) => set.size >= (chapterCountByBook[book] || 999))
    .map(([book]) => book);
  const totalMinutes = Math.round(sessions.reduce((sum, item) => sum + item.durationSeconds, 0) / 60);
  const overall = Math.round((progress.length / totalBibleChapters) * 100);

  return (
    <div className="space-y-8">
      <header>
        <p className="eyebrow">Your reading story</p>
        <h1 className="page-title mt-3">Progress</h1>
        <p className="mt-3 max-w-2xl text-base leading-7 text-muted">
          See context, rhythm, and growth—not just totals. Your progress is private and never ranked against anyone
          else.
        </p>
      </header>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card p-5">
          <BookCheck className="text-brand" />
          <p className="mt-3 text-3xl font-bold">{progress.length}</p>
          <p className="text-sm text-muted">Chapters completed</p>
        </div>
        <div className="card p-5">
          <Library className="text-brand" />
          <p className="mt-3 text-3xl font-bold">{byBook.size}</p>
          <p className="text-sm text-muted">Books explored</p>
        </div>
        <div className="card p-5">
          <Clock3 className="text-clay" />
          <p className="mt-3 text-3xl font-bold">{totalMinutes}</p>
          <p className="text-sm text-muted">Meaningful minutes in 28 days</p>
        </div>
        <div className="card p-5">
          <Brain className="text-blue" />
          <p className="mt-3 text-3xl font-bold">{memory}</p>
          <p className="text-sm text-muted">Verses remembered</p>
        </div>
      </div>
      <div className="grid gap-5 xl:grid-cols-[1.1fr_.9fr]">
        <MonthlyReadingCalendar />
        <section className="paper-card p-6 sm:p-8">
          <p className="eyebrow">Whole Bible journey</p>
          <h2 className="mt-2 text-3xl font-semibold">
            {progress.length} of {totalBibleChapters} chapters
          </h2>
          <p className="mt-3 text-sm leading-6 text-muted">
            You are building a long-term record of exploration. There is no deadline for the whole Bible.
          </p>
          <div className="mt-7">
            <ProgressBar value={overall} label="Overall completion" />
          </div>
          <div className="mt-7 grid grid-cols-2 gap-4">
            <div className="rounded-xl bg-parchment p-4">
              <p className="text-2xl font-bold">{completedBooks.length}</p>
              <p className="text-xs text-muted">Books completed</p>
            </div>
            <div className="rounded-xl bg-parchment p-4">
              <p className="text-2xl font-bold">{byBook.size}</p>
              <p className="text-xs text-muted">Books started</p>
            </div>
          </div>
        </section>
      </div>
      {activePlan ? (
        <section className="card p-6 sm:p-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="eyebrow">Current path</p>
              <h2 className="mt-2 text-3xl font-semibold">{activePlan.plan.title}</h2>
              <p className="mt-2 text-sm text-muted">
                Day {activePlan.today.dayNumber} · {activePlan.today.book} {activePlan.today.chapterStart}
              </p>
            </div>
            <span className="chip">
              <Target size={15} />
              {activePlan.percentage}% complete
            </span>
          </div>
          <div className="mt-6">
            <ProgressBar value={activePlan.percentage} />
          </div>
        </section>
      ) : null}
      <section className="card p-6 sm:p-8">
        <div className="flex items-start justify-between">
          <div>
            <p className="eyebrow">Your study practice</p>
            <h2 className="mt-2 text-3xl font-semibold">What your account is becoming</h2>
          </div>
          <NotebookPen className="text-brand" />
        </div>
        <div className="mt-7 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl bg-paper p-5">
            <p className="text-3xl font-bold">{notes}</p>
            <p className="mt-1 text-sm text-muted">Verse notes</p>
          </div>
          <div className="rounded-xl bg-paper p-5">
            <p className="text-3xl font-bold">{completedBooks.length}</p>
            <p className="mt-1 text-sm text-muted">Completed books</p>
          </div>
          <div className="rounded-xl bg-paper p-5">
            <p className="text-3xl font-bold">{user.streak?.longest || 0}</p>
            <p className="mt-1 text-sm text-muted">Longest reading rhythm</p>
          </div>
        </div>
      </section>
    </div>
  );
}
