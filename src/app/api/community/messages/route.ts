import { demoWriteGuard } from "@/lib/demo-mode";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apiUser } from "@/lib/auth";
import {
  areMutualConnections,
  communityWriteAccess,
  orderedConversationUsers,
  usersBlockEachOther,
} from "@/lib/community";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";
const schema = z.object({ userId: z.string().min(1) });
export async function POST(request: NextRequest) {
  const user = await apiUser();
  const demoBlocked = demoWriteGuard(user);
  if (demoBlocked) return demoBlocked;
  if (!user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  const access = communityWriteAccess(user);
  if (!access.allowed) return NextResponse.json({ message: access.message }, { status: access.status });
  if (!(await rateLimit(`community:start-message:${user.id}`, 15, 60_000)).allowed)
    return NextResponse.json({ message: "Please pause before starting another conversation." }, { status: 429 });
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success || parsed.data.userId === user.id)
    return NextResponse.json({ message: "Choose a valid connection." }, { status: 400 });
  const target = await prisma.user.findFirst({
    where: { id: parsed.data.userId, role: "USER", isActive: true, communityStatus: { not: "BANNED" } },
    select: { id: true },
  });
  if (!target || (await usersBlockEachOther(user.id, target.id)))
    return NextResponse.json({ message: "This profile is unavailable." }, { status: 404 });
  if (!(await areMutualConnections(user.id, target.id)))
    return NextResponse.json({ message: "Direct messages open after you both follow each other." }, { status: 403 });
  const [userOneId, userTwoId] = orderedConversationUsers(user.id, target.id);
  const conversation = await prisma.communityConversation.upsert({
    where: { userOneId_userTwoId: { userOneId, userTwoId } },
    create: { userOneId, userTwoId },
    update: {},
  });
  return NextResponse.json({ ok: true, conversationId: conversation.id });
}
