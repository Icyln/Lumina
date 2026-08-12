import { demoWriteGuard } from "@/lib/demo-mode";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apiUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";
const schema = z.object({ actionId: z.string().optional(), message: z.string().trim().min(20).max(1500) });
export async function POST(request: NextRequest) {
  const user = await apiUser();
  const demoBlocked = demoWriteGuard(user);
  if (demoBlocked) return demoBlocked;
  if (!user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  if (!(await rateLimit(`community:appeal:${user.id}`, 2, 24 * 60 * 60_000)).allowed)
    return NextResponse.json({ message: "Please wait before submitting another appeal." }, { status: 429 });
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success)
    return NextResponse.json({ message: "Please explain your appeal in at least 20 characters." }, { status: 400 });
  const existing = await prisma.communityAppeal.findFirst({
    where: { userId: user.id, status: "OPEN" },
    select: { id: true },
  });
  if (existing) return NextResponse.json({ message: "You already have an open appeal." }, { status: 409 });
  if (parsed.data.actionId) {
    const action = await prisma.communityModerationAction.findFirst({
      where: { id: parsed.data.actionId, targetUserId: user.id },
      select: { id: true },
    });
    if (!action) return NextResponse.json({ message: "Moderation action not found." }, { status: 404 });
  }
  await prisma.communityAppeal.create({
    data: { userId: user.id, actionId: parsed.data.actionId || null, message: parsed.data.message },
  });
  return NextResponse.json({ ok: true });
}
