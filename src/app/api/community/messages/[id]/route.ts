import { demoWriteGuard } from "@/lib/demo-mode";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apiUser } from "@/lib/auth";
import {
  areMutualConnections,
  communityWriteAccess,
  createGroupedCommunityNotification,
  screenCommunityText,
  usersBlockEachOther,
} from "@/lib/community";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";
const schema = z.object({ content: z.string().trim().min(1).max(2000) });
async function conversationFor(userId: string, id: string) {
  return prisma.communityConversation.findFirst({
    where: { id, OR: [{ userOneId: userId }, { userTwoId: userId }] },
    select: { id: true, userOneId: true, userTwoId: true },
  });
}
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await apiUser();
  const demoBlocked = demoWriteGuard(user);
  if (demoBlocked) return demoBlocked;
  if (!user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  const access = communityWriteAccess(user);
  if (!access.allowed) return NextResponse.json({ message: access.message }, { status: access.status });
  if (!(await rateLimit(`community:message:${user.id}`, 30, 10 * 60_000)).allowed)
    return NextResponse.json({ message: "Please pause before sending another message." }, { status: 429 });
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success)
    return NextResponse.json({ message: "Messages must be between 1 and 2,000 characters." }, { status: 400 });
  if (screenCommunityText(parsed.data.content) === "UNDER_REVIEW")
    return NextResponse.json(
      { message: "Please remove repeated characters or extra links before sending." },
      { status: 400 },
    );
  const { id } = await params;
  const conversation = await conversationFor(user.id, id);
  if (!conversation) return NextResponse.json({ message: "Conversation not found." }, { status: 404 });
  const recipientId = conversation.userOneId === user.id ? conversation.userTwoId : conversation.userOneId;
  if ((await usersBlockEachOther(user.id, recipientId)) || !(await areMutualConnections(user.id, recipientId)))
    return NextResponse.json(
      { message: "Messaging is unavailable unless you remain mutual connections." },
      { status: 403 },
    );
  const message = await prisma.$transaction(async (tx) => {
    const created = await tx.communityMessage.create({
      data: { conversationId: id, senderId: user.id, content: parsed.data.content },
    });
    await tx.communityConversation.update({ where: { id }, data: { lastMessageAt: created.createdAt } });
    return created;
  });
  await createGroupedCommunityNotification({
    userId: recipientId,
    type: "COMMUNITY_MESSAGE",
    title: "New Community message",
    message: `${user.name} sent you a private message.`,
    href: `/community/messages/${id}`,
  });
  return NextResponse.json({ message });
}
export async function PATCH(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await apiUser();
  const demoBlocked = demoWriteGuard(user);
  if (demoBlocked) return demoBlocked;
  if (!user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  const { id } = await params;
  const conversation = await conversationFor(user.id, id);
  if (!conversation) return NextResponse.json({ message: "Conversation not found." }, { status: 404 });
  await prisma.communityMessage.updateMany({
    where: { conversationId: id, senderId: { not: user.id }, readAt: null },
    data: { readAt: new Date() },
  });
  return NextResponse.json({ ok: true });
}
