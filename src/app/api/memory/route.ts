import { demoWriteGuard } from "@/lib/demo-mode";
import { NextRequest, NextResponse } from "next/server";
import { addDays } from "date-fns";
import { z } from "zod";
import { apiUser } from "@/lib/auth";
import { checkFigureUnlocks } from "@/lib/figures";
import { prisma } from "@/lib/prisma";
const addSchema = z.object({
  book: z.string(),
  chapter: z.number().int(),
  verse: z.number().int(),
  reference: z.string(),
  text: z.string(),
});
const reviewSchema = z.object({ id: z.string(), result: z.enum(["remembered", "almost", "again"]) });
export async function POST(request: NextRequest) {
  const user = await apiUser();
  const demoBlocked = demoWriteGuard(user);
  if (demoBlocked) return demoBlocked;
  if (!user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  const body = await request.json();
  if (body.result) {
    const parsed = reviewSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ message: "Review could not be saved." }, { status: 400 });
    const current = await prisma.memoryVerse.findFirst({ where: { id: parsed.data.id, userId: user.id } });
    if (!current) return NextResponse.json({ message: "Verse not found." }, { status: 404 });
    const remembered = parsed.data.result === "remembered";
    const interval = remembered
      ? Math.min(60, Math.max(2, current.intervalDays * 2))
      : parsed.data.result === "almost"
        ? 1
        : 0;
    const successfulReviews = current.successfulReviews + (remembered ? 1 : 0);
    const item = await prisma.memoryVerse.update({
      where: { id: current.id },
      data: {
        intervalDays: Math.max(1, interval),
        nextReviewAt: addDays(new Date(), interval),
        successfulReviews,
        status: successfulReviews >= 4 ? "REMEMBERED" : "REVIEWING",
      },
    });
    await checkFigureUnlocks(user.id);
    return NextResponse.json(item);
  }
  const parsed = addSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ message: "Verse could not be added." }, { status: 400 });
  const item = await prisma.memoryVerse.upsert({
    where: {
      userId_book_chapter_verse: {
        userId: user.id,
        book: parsed.data.book,
        chapter: parsed.data.chapter,
        verse: parsed.data.verse,
      },
    },
    create: { userId: user.id, ...parsed.data },
    update: { text: parsed.data.text, reference: parsed.data.reference },
  });
  return NextResponse.json(item);
}
