import { NextRequest, NextResponse } from "next/server";
import { apiUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const user = await apiUser();
  if (!user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  const month = request.nextUrl.searchParams.get("month") || "";
  const match = /^(\d{4})-(\d{2})$/.exec(month);
  if (!match) return NextResponse.json({ message: "Use a month in YYYY-MM format." }, { status: 400 });
  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  if (year < 2000 || year > 2200 || monthIndex < 0 || monthIndex > 11)
    return NextResponse.json({ message: "That month is not valid." }, { status: 400 });

  // A small UTC buffer ensures browser-local dates at either edge are included.
  const start = new Date(Date.UTC(year, monthIndex, 1) - 3 * 86400000);
  const end = new Date(Date.UTC(year, monthIndex + 1, 1) + 3 * 86400000);
  const [readings, notes, memory, plans] = await Promise.all([
    prisma.readingProgress.findMany({
      where: { userId: user.id, completedAt: { gte: start, lt: end } },
      select: { id: true, book: true, chapter: true, completedAt: true },
    }),
    prisma.verseNote.findMany({
      where: { userId: user.id, createdAt: { gte: start, lt: end } },
      select: { id: true, title: true, book: true, chapter: true, verse: true, createdAt: true },
    }),
    prisma.memoryVerse.findMany({
      where: { userId: user.id, createdAt: { gte: start, lt: end } },
      select: { id: true, reference: true, createdAt: true },
    }),
    prisma.userPlanDay.findMany({
      where: { userPlan: { userId: user.id }, completedAt: { gte: start, lt: end } },
      select: {
        id: true,
        completedAt: true,
        planDay: { select: { title: true, book: true, chapterStart: true, chapterEnd: true } },
      },
    }),
  ]);
  return NextResponse.json({ readings, notes, memory, plans });
}
