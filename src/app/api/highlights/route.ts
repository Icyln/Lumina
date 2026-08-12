import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apiUser } from "@/lib/auth";
import { demoWriteGuard } from "@/lib/demo-mode";
import { prisma } from "@/lib/prisma";

const saveSchema = z.object({
  book: z.string(),
  chapter: z.number().int(),
  verse: z.number().int(),
  text: z.string(),
  color: z.enum(["GOLD", "GREEN", "BLUE", "CLAY", "PURPLE", "GRAY"]),
});
const deleteSchema = z.object({ book: z.string(), chapter: z.number().int(), verse: z.number().int() });
export async function POST(request: NextRequest) {
  const user = await apiUser();
  if (!user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  const demoBlocked = demoWriteGuard(user);
  if (demoBlocked) return demoBlocked;
  const parsed = saveSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ message: "Choose a highlight color." }, { status: 400 });
  const item = await prisma.highlight.upsert({
    where: {
      userId_book_chapter_verse: {
        userId: user.id,
        book: parsed.data.book,
        chapter: parsed.data.chapter,
        verse: parsed.data.verse,
      },
    },
    create: { userId: user.id, ...parsed.data },
    update: { color: parsed.data.color, text: parsed.data.text },
  });
  return NextResponse.json(item);
}
export async function DELETE(request: NextRequest) {
  const user = await apiUser();
  if (!user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  const demoBlocked = demoWriteGuard(user);
  if (demoBlocked) return demoBlocked;
  const parsed = deleteSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ message: "Highlight not found." }, { status: 400 });
  await prisma.highlight.deleteMany({ where: { userId: user.id, ...parsed.data } });
  return NextResponse.json({ ok: true });
}
