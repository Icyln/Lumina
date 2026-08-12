import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apiUser } from "@/lib/auth";
import { demoWriteGuard } from "@/lib/demo-mode";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  id: z.string().optional(),
  type: z.enum(["REFLECTION", "READING_NOTE", "PRAYER", "GRATITUDE", "SERMON", "CUSTOM"]),
  title: z.string().trim().min(1).max(140),
  content: z.string().trim().min(1).max(20_000),
  scriptureReference: z.string().trim().max(120).optional(),
  favorite: z.union([z.string(), z.boolean()]).optional(),
});

export async function POST(request: NextRequest) {
  const user = await apiUser();
  const demoBlocked = demoWriteGuard(user);
  if (demoBlocked) return demoBlocked;
  if (!user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });

  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ message: "Add a title and entry before saving." }, { status: 400 });

  const { id, ...input } = parsed.data;
  const data = {
    ...input,
    scriptureReference: input.scriptureReference || null,
    favorite: input.favorite === true || input.favorite === "true",
  };
  const item = id
    ? await prisma.journalEntry.update({ where: { id, userId: user.id }, data })
    : await prisma.journalEntry.create({ data: { userId: user.id, ...data } });

  return NextResponse.json(item);
}

export async function DELETE(request: NextRequest) {
  const user = await apiUser();
  const demoBlocked = demoWriteGuard(user);
  if (demoBlocked) return demoBlocked;
  if (!user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });

  const { id } = await request.json();
  if (typeof id !== "string") return NextResponse.json({ message: "Entry not found." }, { status: 400 });
  await prisma.journalEntry.deleteMany({ where: { id, userId: user.id } });
  return NextResponse.json({ ok: true });
}
