import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apiUser } from "@/lib/auth";
import { demoWriteGuard } from "@/lib/demo-mode";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  type: z.enum(["READING_DAYS", "CHAPTERS", "BOOK", "MINUTES", "MEMORY_REVIEWS"]),
  label: z.string().trim().min(3).max(100),
  target: z.coerce.number().int().min(1).max(500),
});

export async function POST(request: NextRequest) {
  const user = await apiUser();
  const demoBlocked = demoWriteGuard(user);
  if (demoBlocked) return demoBlocked;
  if (!user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });

  if ((await prisma.readingGoal.count({ where: { userId: user.id, active: true } })) >= 4) {
    return NextResponse.json({ message: "Keep no more than four active goals." }, { status: 400 });
  }
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ message: "Check the goal details." }, { status: 400 });
  return NextResponse.json(await prisma.readingGoal.create({ data: { userId: user.id, ...parsed.data } }));
}

export async function DELETE(request: NextRequest) {
  const user = await apiUser();
  const demoBlocked = demoWriteGuard(user);
  if (demoBlocked) return demoBlocked;
  if (!user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });

  const { id } = await request.json();
  if (typeof id !== "string") return NextResponse.json({ message: "Goal not found." }, { status: 400 });
  await prisma.readingGoal.updateMany({ where: { id, userId: user.id }, data: { active: false } });
  return NextResponse.json({ ok: true });
}
