import { differenceInCalendarDays, startOfDay, startOfWeek } from "date-fns";
import { figurePacingRequirements } from "@/config/figures";
import { prisma } from "@/lib/prisma";

async function completedBookCount(userId: string) {
  const progress = await prisma.readingProgress.findMany({ where: { userId }, select: { book: true, chapter: true } });
  const byBook = new Map<string, Set<number>>();
  for (const item of progress) {
    const chapters = byBook.get(item.book) || new Set<number>();
    chapters.add(item.chapter);
    byBook.set(item.book, chapters);
  }
  const { chapterCountByBook } = await import("@/config/bible");
  return [...byBook.entries()].filter(
    ([book, chapters]) => chapters.size >= (chapterCountByBook[book] || Number.POSITIVE_INFINITY),
  ).length;
}

export async function checkFigureUnlocks(userId: string) {
  const [figures, unlocked, progress, meaningfulSessions, notesCount, rememberedCount, planDays, explored, settings] =
    await Promise.all([
      prisma.biblicalFigure.findMany({ orderBy: { displayOrder: "asc" } }),
      prisma.userUnlockedFigure.findMany({
        where: { userId },
        orderBy: { unlockedAt: "desc" },
        select: { figureId: true, unlockedAt: true },
      }),
      prisma.readingProgress.findMany({ where: { userId }, select: { book: true, chapter: true, completedAt: true } }),
      prisma.readingSession.findMany({
        where: { userId, durationSeconds: { gte: 60 }, OR: [{ completed: true }, { lastVerse: { not: null } }] },
        select: { book: true, chapter: true, startedAt: true },
      }),
      prisma.verseNote.count({ where: { userId } }),
      prisma.memoryVerse.count({ where: { userId, status: "REMEMBERED" } }),
      prisma.userPlanDay.count({ where: { userPlan: { userId }, completedAt: { not: null } } }),
      prisma.readingProgress.findMany({ where: { userId }, distinct: ["book"], select: { book: true } }),
      prisma.userSettings.findUnique({ where: { userId }, select: { figureNotices: true } }),
    ]);

  const unlockedIds = new Set(unlocked.map((item) => item.figureId));
  const lastUnlock = unlocked[0]?.unlockedAt;
  if (lastUnlock && differenceInCalendarDays(new Date(), lastUnlock) < 7) return [];

  const readingDays = new Set(progress.map((item) => startOfDay(item.completedAt).toISOString())).size;
  const meaningfulKeys = new Set(
    meaningfulSessions.map((item) => `${startOfDay(item.startedAt).toISOString()}|${item.book}|${item.chapter}`),
  );
  const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 });
  const uniqueWeeklyDays = new Set(
    meaningfulSessions
      .filter((item) => item.startedAt >= weekStart)
      .map((item) => startOfDay(item.startedAt).toISOString()),
  ).size;
  const booksCompleted = await completedBookCount(userId);
  const distinctDays = [
    ...new Map(
      meaningfulSessions.map((item) => [startOfDay(item.startedAt).toISOString(), startOfDay(item.startedAt)]),
    ).values(),
  ]
    .sort((a, b) => b.getTime() - a.getTime())
    .slice(0, 12);
  const hadBreak = distinctDays.length >= 2 && differenceInCalendarDays(distinctDays[0], distinctDays[1]) >= 3;

  const metrics: Record<string, number> = {
    TOTAL_READING_DAYS: readingDays,
    CHAPTERS_COMPLETED: progress.length,
    READING_DAYS_IN_WEEK: uniqueWeeklyDays,
    READING_SESSIONS: meaningfulKeys.size,
    BOOKS_COMPLETED: booksCompleted,
    BOOKS_EXPLORED: explored.length,
    RETURN_AFTER_BREAK: hadBreak ? 1 : 0,
    PLAN_DAYS_COMPLETED: planDays,
    NOTES_CREATED: notesCount,
    VERSES_REMEMBERED: rememberedCount,
  };

  const next = figures.find((figure) => {
    if (unlockedIds.has(figure.id)) return false;
    const pacing = figurePacingRequirements(figure.displayOrder);
    return (
      readingDays >= pacing.readingDays &&
      progress.length >= pacing.chapters &&
      (metrics[figure.unlockType] || 0) >= figure.unlockRequirement
    );
  });
  if (!next) return [];

  await prisma.$transaction(async (tx) => {
    await tx.userUnlockedFigure.create({ data: { userId, figureId: next.id } });
    if (settings?.figureNotices !== false) {
      await tx.notification.create({
        data: {
          userId,
          type: "FIGURE_OPENED",
          title: `${next.name}’s profile opened`,
          message: `Your steady reading opened a new biblical profile centered on ${next.characterQuality.toLowerCase()}.`,
          href: `/journey/${next.slug}`,
        },
      });
    }
  });
  return [next];
}
