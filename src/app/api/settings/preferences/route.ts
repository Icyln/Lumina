import { demoWriteGuard } from "@/lib/demo-mode";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apiUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const bool = z.union([z.string(), z.boolean()]).optional();
const schema = z.object({
  theme: z.enum(["SYSTEM", "LIGHT", "DARK"]),
  fontSize: z.coerce.number().int().min(15).max(28),
  lineWidth: z.enum(["NARROW", "COMFORTABLE", "WIDE"]),
  weeklyReadingGoal: z.coerce.number().int().min(1).max(7),
  showVerseNumbers: bool,
  dailyVerseNotices: bool,
  readingReminders: bool,
  figureNotices: bool,
  milestoneNotices: bool,
  weeklyReview: bool,
  showCurrentlyReading: bool,
});
const checked = (value: unknown) => value === true || value === "true";

export async function POST(request: NextRequest) {
  const user = await apiUser();
  const demoBlocked = demoWriteGuard(user);
  if (demoBlocked) return demoBlocked;
  if (!user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ message: "Check your reading preferences." }, { status: 400 });
  const d = parsed.data;
  const values = {
    theme: d.theme,
    fontSize: d.fontSize,
    lineWidth: d.lineWidth,
    weeklyReadingGoal: d.weeklyReadingGoal,
    showVerseNumbers: checked(d.showVerseNumbers),
    dailyVerseNotices: checked(d.dailyVerseNotices),
    readingReminders: checked(d.readingReminders),
    figureNotices: checked(d.figureNotices),
    milestoneNotices: checked(d.milestoneNotices),
    weeklyReview: checked(d.weeklyReview),
    showCurrentlyReading: checked(d.showCurrentlyReading),
  };
  await prisma.userSettings.upsert({
    where: { userId: user.id },
    create: { userId: user.id, ...values },
    update: values,
  });
  return NextResponse.json({ ok: true });
}
