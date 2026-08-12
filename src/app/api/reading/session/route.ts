import { demoWriteGuard } from "@/lib/demo-mode";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apiUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  id: z.string().optional(),
  book: z.string().min(1),
  chapter: z.number().int().positive(),
  lastVerse: z.number().int().positive().optional(),
  durationSeconds: z.number().int().nonnegative().optional(),
  action: z.enum(["start", "finish"]),
});

export async function POST(request: NextRequest) {
  const user = await apiUser();
  const demoBlocked = demoWriteGuard(user);
  if (demoBlocked) return demoBlocked;
  if (!user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success)
    return NextResponse.json({ message: "The reading session could not be saved." }, { status: 400 });
  const data = parsed.data;
  if (data.action === "start") {
    const reusableSince = new Date(Date.now() - 12 * 60 * 60 * 1000);
    const existing = await prisma.readingSession.findFirst({
      where: {
        userId: user.id,
        book: data.book,
        chapter: data.chapter,
        completed: false,
        startedAt: { gte: reusableSince },
      },
      orderBy: { startedAt: "desc" },
    });
    if (existing) return NextResponse.json({ id: existing.id, reused: true });
    const session = await prisma.readingSession.create({
      data: { userId: user.id, book: data.book, chapter: data.chapter },
    });
    return NextResponse.json({ id: session.id });
  }
  if (!data.id) return NextResponse.json({ message: "The reading session is missing." }, { status: 400 });
  const existing = await prisma.readingSession.findFirst({ where: { id: data.id, userId: user.id } });
  if (existing)
    await prisma.readingSession.update({
      where: { id: existing.id },
      data: {
        endedAt: new Date(),
        lastVerse: data.lastVerse,
        durationSeconds: Math.max(existing.durationSeconds, data.durationSeconds || 0),
      },
    });
  await prisma.user.update({
    where: { id: user.id },
    data: { lastReadBook: data.book, lastReadChapter: data.chapter, lastReadVerse: data.lastVerse },
  });
  return NextResponse.json({ ok: true });
}
