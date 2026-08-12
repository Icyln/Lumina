import { demoWriteGuard } from "@/lib/demo-mode";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apiUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";
const schema = z
  .object({
    postId: z.string().min(1).optional(),
    commentId: z.string().min(1).optional(),
    messageId: z.string().min(1).optional(),
    reason: z.enum([
      "HARASSMENT",
      "HATE_OR_ABUSE",
      "SPAM",
      "MISINFORMATION",
      "PERSONAL_INFORMATION",
      "OFF_TOPIC",
      "OTHER",
    ]),
    details: z.string().trim().max(500).optional(),
  })
  .refine((value) => [value.postId, value.commentId, value.messageId].filter(Boolean).length === 1);
export async function POST(request: NextRequest) {
  const user = await apiUser();
  const demoBlocked = demoWriteGuard(user);
  if (demoBlocked) return demoBlocked;
  if (!user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  if (!(await rateLimit(`community:report:${user.id}`, 5, 60 * 60_000)).allowed)
    return NextResponse.json({ message: "You have reached the hourly report limit." }, { status: 429 });
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success)
    return NextResponse.json({ message: "Choose one item and a reason for this report." }, { status: 400 });
  const { postId, commentId, messageId, reason, details } = parsed.data;
  let exists = false;
  if (postId) exists = Boolean(await prisma.communityPost.findUnique({ where: { id: postId }, select: { id: true } }));
  if (commentId)
    exists = Boolean(await prisma.communityComment.findUnique({ where: { id: commentId }, select: { id: true } }));
  if (messageId) {
    const message = await prisma.communityMessage.findFirst({
      where: {
        id: messageId,
        senderId: { not: user.id },
        conversation: { OR: [{ userOneId: user.id }, { userTwoId: user.id }] },
      },
      select: { id: true },
    });
    exists = Boolean(message);
  }
  if (!exists)
    return NextResponse.json(
      { message: "This content is unavailable or cannot be reported by this account." },
      { status: 404 },
    );
  const recent = await prisma.communityReport.findFirst({
    where: {
      reporterId: user.id,
      postId: postId || null,
      commentId: commentId || null,
      messageId: messageId || null,
      createdAt: { gte: new Date(Date.now() - 24 * 60 * 60_000) },
    },
    select: { id: true },
  });
  if (recent) return NextResponse.json({ message: "You already reported this content recently." }, { status: 409 });
  await prisma.communityReport.create({
    data: {
      reporterId: user.id,
      postId: postId || null,
      commentId: commentId || null,
      messageId: messageId || null,
      reason,
      details: details || null,
    },
  });
  return NextResponse.json({ ok: true });
}
