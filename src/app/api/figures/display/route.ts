import { demoWriteGuard } from "@/lib/demo-mode";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apiUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
const schema = z.object({ figureId: z.string() });
export async function POST(request: NextRequest) {
  const user = await apiUser();
  const demoBlocked = demoWriteGuard(user);
  if (demoBlocked) return demoBlocked;
  if (!user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ message: "Figure not found." }, { status: 400 });
  const unlocked = await prisma.userUnlockedFigure.findUnique({
    where: { userId_figureId: { userId: user.id, figureId: parsed.data.figureId } },
  });
  if (!unlocked) return NextResponse.json({ message: "This profile has not opened yet." }, { status: 403 });
  await prisma.$transaction([
    prisma.userUnlockedFigure.updateMany({
      where: { userId: user.id, isDisplayed: true },
      data: { isDisplayed: false },
    }),
    prisma.userUnlockedFigure.update({ where: { id: unlocked.id }, data: { isDisplayed: true } }),
  ]);
  return NextResponse.json({ ok: true });
}
