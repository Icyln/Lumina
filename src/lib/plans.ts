import { addDays } from "date-fns";
import { prisma } from "@/lib/prisma";

export async function getActivePlan(userId: string) {
  const active = await prisma.userPlan.findFirst({
    where: { userId, status: "ACTIVE" },
    include: {
      plan: { include: { days: { orderBy: { dayNumber: "asc" } } } },
      completedDays: true,
    },
    orderBy: { updatedAt: "desc" },
  });
  if (!active) return null;

  const completedIds = new Set(active.completedDays.filter((item) => item.completedAt).map((item) => item.planDayId));
  const completion = completedIds.size;
  const day =
    active.plan.days.find((item) => !completedIds.has(item.id)) ?? active.plan.days.at(-1) ?? active.plan.days[0];
  const remainingDays = Math.max(0, active.plan.durationDays - completion);
  const adjustedTargetDate = addDays(new Date(), Math.max(0, remainingDays - 1));

  return {
    ...active,
    today: day,
    completion,
    adjustedTargetDate,
    percentage: Math.round((completion / active.plan.durationDays) * 100),
  };
}

export async function startPlan(userId: string, planId: string) {
  const plan = await prisma.readingPlan.findFirst({
    where: { id: planId, OR: [{ isCustom: false }, { ownerId: userId }] },
    include: { days: true },
  });
  if (!plan) return null;

  await prisma.userPlan.updateMany({ where: { userId, status: "ACTIVE" }, data: { status: "PAUSED" } });
  const targetDate = addDays(new Date(), plan.durationDays - 1);
  return prisma.userPlan.upsert({
    where: { userId_planId: { userId, planId } },
    create: {
      userId,
      planId,
      targetDate,
      completedDays: { create: plan.days.map((day) => ({ planDayId: day.id })) },
    },
    update: { status: "ACTIVE", startDate: new Date(), targetDate, currentDay: 1 },
    include: { plan: true },
  });
}
