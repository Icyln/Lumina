import { demoWriteGuard } from "@/lib/demo-mode";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apiUser } from "@/lib/auth";
import { checkFigureUnlocks } from "@/lib/figures";
import { prisma } from "@/lib/prisma";
const schema = z.object({
  id: z.string().optional(),
  title: z.string().trim().min(1).max(120),
  content: z.string().trim().min(1).max(10000),
  book: z.string(),
  chapter: z.number().int(),
  verse: z.number().int().optional(),
  tags: z.array(z.string()).default([]),
  favorite: z.boolean().default(false),
});
export async function POST(request: NextRequest) {
  const user = await apiUser();
  const demoBlocked = demoWriteGuard(user);
  if (demoBlocked) return demoBlocked;
  if (!user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ message: "Add a title and note before saving." }, { status: 400 });
  const { id, ...data } = parsed.data;
  const item = id
    ? await prisma.verseNote.update({ where: { id, userId: user.id }, data })
    : await prisma.verseNote.create({ data: { userId: user.id, ...data } });
  await checkFigureUnlocks(user.id);
  return NextResponse.json(item);
}
export async function DELETE(request: NextRequest) {
  const user = await apiUser();
  const demoBlocked = demoWriteGuard(user);
  if (demoBlocked) return demoBlocked;
  if (!user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  const { id } = await request.json();
  if (typeof id !== "string") return NextResponse.json({ message: "Note not found." }, { status: 400 });
  await prisma.verseNote.deleteMany({ where: { id, userId: user.id } });
  return NextResponse.json({ ok: true });
}
