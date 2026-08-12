import { startOfMonth, startOfWeek } from "date-fns";
import { prisma } from "@/lib/prisma";
import { getActivePlan } from "@/lib/plans";

export async function getDashboardData(userId: string) {
  const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 });
  const monthStart = startOfMonth(new Date());
  const [
    activePlan,
    sessions,
    progress,
    recentNote,
    memoryDue,
    displayed,
    notices,
    highlights,
    bookmarks,
    notesThisMonth,
    goals,
    weeklyHighlights,
    weeklyNotes,
    weeklyFigures,
  ] = await Promise.all([
    getActivePlan(userId),
    prisma.readingSession.findMany({
      where: { userId, startedAt: { gte: weekStart } },
      orderBy: { startedAt: "desc" },
    }),
    prisma.readingProgress.findMany({ where: { userId }, orderBy: { completedAt: "desc" } }),
    prisma.journalEntry.findFirst({ where: { userId }, orderBy: { updatedAt: "desc" } }),
    prisma.memoryVerse.findMany({
      where: { userId, nextReviewAt: { lte: new Date() } },
      orderBy: { nextReviewAt: "asc" },
      take: 3,
    }),
    prisma.userUnlockedFigure.findFirst({ where: { userId, isDisplayed: true }, include: { figure: true } }),
    prisma.notification.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 4 }),
    prisma.highlight.count({ where: { userId } }),
    prisma.bookmark.count({ where: { userId } }),
    prisma.verseNote.count({ where: { userId, createdAt: { gte: monthStart } } }),
    prisma.readingGoal.findMany({ where: { userId, active: true }, orderBy: { createdAt: "asc" }, take: 3 }),
    prisma.highlight.count({ where: { userId, createdAt: { gte: weekStart } } }),
    prisma.journalEntry.count({ where: { userId, createdAt: { gte: weekStart } } }),
    prisma.userUnlockedFigure.count({ where: { userId, unlockedAt: { gte: weekStart } } }),
  ]);

  const weeklyDays = new Set(sessions.map((item) => item.startedAt.toISOString().slice(0, 10)));
  const minutesThisWeek = Math.round(sessions.reduce((sum, item) => sum + item.durationSeconds, 0) / 60);
  return {
    activePlan,
    sessions,
    progress,
    recentNote,
    memoryDue,
    displayed,
    notices,
    highlights,
    bookmarks,
    notesThisMonth,
    goals,
    weeklyDays,
    minutesThisWeek,
    weeklyHighlights,
    weeklyNotes,
    weeklyFigures,
    weeklyChapters: progress.filter((item) => item.completedAt >= weekStart).length,
  };
}
