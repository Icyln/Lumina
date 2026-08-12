import { addDays } from "date-fns";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apiUser } from "@/lib/auth";
import { demoWriteGuard } from "@/lib/demo-mode";
import { checkFigureUnlocks } from "@/lib/figures";
import { prisma } from "@/lib/prisma";

const schema = z.object({ userPlanDayId: z.string(), completed: z.boolean() });

export async function POST(request: NextRequest) {
  const user = await apiUser();
  const demoBlocked = demoWriteGuard(user);
  if (demoBlocked) return demoBlocked;
  if (!user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });

  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ message: "Plan day not found." }, { status: 400 });

  const record = await prisma.userPlanDay.findFirst({
    where: { id: parsed.data.userPlanDayId, userPlan: { userId: user.id } },
    include: { userPlan: { include: { plan: true } }, planDay: true },
  });
  if (!record) return NextResponse.json({ message: "Plan day not found." }, { status: 404 });

  await prisma.userPlanDay.update({
    where: { id: record.id },
    data: { completedAt: parsed.data.completed ? new Date() : null },
  });
  const completedCount = await prisma.userPlanDay.count({
    where: { userPlanId: record.userPlanId, completedAt: { not: null } },
  });
  await prisma.userPlan.update({
    where: { id: record.userPlanId },
    data: {
      currentDay: Math.min(record.userPlan.plan.durationDays, completedCount + 1),
      targetDate: addDays(new Date(), Math.max(0, record.userPlan.plan.durationDays - completedCount - 1)),
      status: completedCount >= record.userPlan.plan.durationDays ? "COMPLETED" : "ACTIVE",
    },
  });
  await checkFigureUnlocks(user.id);
  return NextResponse.json({ ok: true });
}
