import { differenceInCalendarDays, startOfDay } from "date-fns";
import { prisma } from "@/lib/prisma";

export async function updateStreak(userId: string, completedAt = new Date()) {
  const streak = await prisma.streak.findUnique({ where: { userId } });
  const currentDay = startOfDay(completedAt);
  const lastDay = streak?.lastReadAt ? startOfDay(streak.lastReadAt) : null;
  const difference = lastDay ? differenceInCalendarDays(currentDay, lastDay) : null;

  if (difference === 0) return streak;
  const nextCurrent = difference === 1 ? (streak?.current || 0) + 1 : 1;
  const nextTotal = (streak?.totalReadingDays || 0) + 1;
  return prisma.streak.upsert({
    where: { userId },
    create: { userId, current: 1, longest: 1, totalReadingDays: 1, lastReadAt: completedAt },
    update: {
      current: nextCurrent,
      longest: Math.max(streak?.longest || 0, nextCurrent),
      totalReadingDays: nextTotal,
      lastReadAt: completedAt,
    },
  });
}
