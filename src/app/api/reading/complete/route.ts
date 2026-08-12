import { demoWriteGuard } from "@/lib/demo-mode";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apiUser } from "@/lib/auth";
import { checkFigureUnlocks } from "@/lib/figures";
import { getActivePlan } from "@/lib/plans";
import { prisma } from "@/lib/prisma";
import { updateStreak } from "@/lib/streaks";

const schema = z.object({
  book: z.string().min(1),
  chapter: z.number().int().positive(),
  sessionId: z.string().optional(),
  durationSeconds: z.number().int().nonnegative().default(0),
});

export async function POST(request: NextRequest) {
  const user = await apiUser();
  const demoBlocked = demoWriteGuard(user);
  if (demoBlocked) return demoBlocked;
  if (!user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success)
    return NextResponse.json({ message: "This chapter could not be marked complete." }, { status: 400 });
  const { book, chapter, sessionId, durationSeconds } = parsed.data;
  const existed = await prisma.readingProgress.findUnique({
    where: { userId_book_chapter: { userId: user.id, book, chapter } },
  });

  await prisma.$transaction(async (tx) => {
    await tx.readingProgress.upsert({
      where: { userId_book_chapter: { userId: user.id, book, chapter } },
      create: { userId: user.id, book, chapter },
      update: {},
    });
    if (sessionId) {
      const session = await tx.readingSession.findFirst({ where: { id: sessionId, userId: user.id } });
      if (session)
        await tx.readingSession.update({
          where: { id: session.id },
          data: {
            endedAt: new Date(),
            durationSeconds: Math.max(session.durationSeconds, durationSeconds),
            completed: true,
          },
        });
    } else
      await tx.readingSession.create({
        data: { userId: user.id, book, chapter, endedAt: new Date(), durationSeconds, completed: true },
      });
    await tx.user.update({ where: { id: user.id }, data: { lastReadBook: book, lastReadChapter: chapter } });
  });

  if (!existed) await updateStreak(user.id);
  const activePlan = await getActivePlan(user.id);
  if (
    activePlan?.today &&
    activePlan.today.book === book &&
    chapter >= activePlan.today.chapterStart &&
    chapter <= activePlan.today.chapterEnd
  ) {
    const planDay = await prisma.userPlanDay.findUnique({
      where: { userPlanId_planDayId: { userPlanId: activePlan.id, planDayId: activePlan.today.id } },
    });
    const requiredChapters = activePlan.today.chapterEnd - activePlan.today.chapterStart + 1;
    const completedChapters = await prisma.readingProgress.count({
      where: {
        userId: user.id,
        book: activePlan.today.book,
        chapter: { gte: activePlan.today.chapterStart, lte: activePlan.today.chapterEnd },
      },
    });
    if (planDay && !planDay.completedAt && completedChapters >= requiredChapters) {
      await prisma.userPlanDay.update({ where: { id: planDay.id }, data: { completedAt: new Date() } });
      const completedDays = activePlan.completion + 1;
      await prisma.userPlan.update({
        where: { id: activePlan.id },
        data: {
          currentDay: Math.min(activePlan.plan.durationDays, activePlan.today.dayNumber + 1),
          targetDate: new Date(Date.now() + Math.max(0, activePlan.plan.durationDays - completedDays - 1) * 86400000),
          status: completedDays >= activePlan.plan.durationDays ? "COMPLETED" : "ACTIVE",
        },
      });
    }
  }
  const unlocked = await checkFigureUnlocks(user.id);
  return NextResponse.json({
    ok: true,
    completed: true,
    newlyUnlocked: unlocked.map((item) => ({ name: item.name, slug: item.slug })),
  });
}
