import { demoWriteGuard } from "@/lib/demo-mode";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apiUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
const schema = z.object({
  book: z.string(),
  chapter: z.number().int(),
  verse: z.number().int(),
  text: z.string().optional(),
});
export async function POST(request: NextRequest) {
  const user = await apiUser();
  const demoBlocked = demoWriteGuard(user);
  if (demoBlocked) return demoBlocked;
  if (!user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success || !parsed.data.text) return NextResponse.json({ message: "Verse not found." }, { status: 400 });
  const item = await prisma.bookmark.upsert({
    where: {
      userId_book_chapter_verse: {
        userId: user.id,
        book: parsed.data.book,
        chapter: parsed.data.chapter,
        verse: parsed.data.verse,
      },
    },
    create: {
      userId: user.id,
      book: parsed.data.book,
      chapter: parsed.data.chapter,
      verse: parsed.data.verse,
      text: parsed.data.text,
    },
    update: { text: parsed.data.text },
  });
  return NextResponse.json(item);
}
export async function DELETE(request: NextRequest) {
  const user = await apiUser();
  const demoBlocked = demoWriteGuard(user);
  if (demoBlocked) return demoBlocked;
  if (!user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ message: "Bookmark not found." }, { status: 400 });
  await prisma.bookmark.deleteMany({
    where: { userId: user.id, book: parsed.data.book, chapter: parsed.data.chapter, verse: parsed.data.verse },
  });
  return NextResponse.json({ ok: true });
}
