import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apiAdmin } from "@/lib/auth";
import { createGroupedCommunityNotification } from "@/lib/community";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  status: z.enum(["REVIEWING", "RESOLVED", "DISMISSED"]),
  action: z.enum([
    "NONE",
    "HIDE_CONTENT",
    "REMOVE_CONTENT",
    "RESTORE_CONTENT",
    "WARN_USER",
    "SUSPEND_USER",
    "BAN_USER",
    "RESTORE_USER",
  ]),
  reason: z.string().trim().min(5).max(500),
  durationDays: z.number().int().min(1).max(365).optional(),
});

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const admin = await apiAdmin();
  if (!admin) return NextResponse.json({ message: "Administrator access required." }, { status: 403 });
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success)
    return NextResponse.json({ message: "Choose a moderation decision and add a reason." }, { status: 400 });
  const { id } = await params;
  const report = await prisma.communityReport.findUnique({
    where: { id },
    include: {
      post: { select: { id: true, authorId: true } },
      comment: { select: { id: true, authorId: true, postId: true } },
      message: { select: { id: true, senderId: true, conversationId: true } },
    },
  });
  if (!report) return NextResponse.json({ message: "Report not found." }, { status: 404 });
  const targetUserId = report.post?.authorId || report.comment?.authorId || report.message?.senderId;
  if (!targetUserId)
    return NextResponse.json({ message: "The reported content no longer has an owner." }, { status: 409 });
  const now = new Date();
  const { action, reason, durationDays, status } = parsed.data;
  await prisma.$transaction(async (tx) => {
    if (action === "HIDE_CONTENT" || action === "REMOVE_CONTENT" || action === "RESTORE_CONTENT") {
      const contentStatus = action === "HIDE_CONTENT" ? "HIDDEN" : action === "REMOVE_CONTENT" ? "REMOVED" : "VISIBLE";
      if (report.postId)
        await tx.communityPost.update({ where: { id: report.postId }, data: { status: contentStatus } });
      if (report.commentId)
        await tx.communityComment.update({ where: { id: report.commentId }, data: { status: contentStatus } });
      if (report.messageId)
        await tx.communityMessage.update({ where: { id: report.messageId }, data: { status: contentStatus } });
    }
    if (action === "WARN_USER")
      await tx.user.update({
        where: { id: targetUserId },
        data: { communityStatus: "WARNED", communitySuspendedUntil: null },
      });
    if (action === "SUSPEND_USER")
      await tx.user.update({
        where: { id: targetUserId },
        data: {
          communityStatus: "SUSPENDED",
          communitySuspendedUntil: new Date(now.getTime() + (durationDays || 7) * 86_400_000),
        },
      });
    if (action === "BAN_USER")
      await tx.user.update({
        where: { id: targetUserId },
        data: { communityStatus: "BANNED", communitySuspendedUntil: null },
      });
    if (action === "RESTORE_USER")
      await tx.user.update({
        where: { id: targetUserId },
        data: { communityStatus: "ACTIVE", communitySuspendedUntil: null },
      });
    if (action !== "NONE")
      await tx.communityModerationAction.create({
        data: {
          adminId: admin.id,
          targetUserId,
          postId: report.postId,
          commentId: report.commentId,
          messageId: report.messageId,
          reportId: report.id,
          action,
          reason,
          durationDays: action === "SUSPEND_USER" ? durationDays || 7 : null,
        },
      });
    await tx.communityReport.update({
      where: { id },
      data: { status, resolutionNote: reason, resolvedById: admin.id, resolvedAt: status === "REVIEWING" ? null : now },
    });
  });
  if (action !== "NONE")
    await createGroupedCommunityNotification({
      userId: targetUserId,
      type: "COMMUNITY_MODERATION",
      title: "A community moderation decision was made",
      message: `${action.replaceAll("_", " ").toLowerCase()}: ${reason}`,
      href: "/community/guidelines",
    });
  return NextResponse.json({ ok: true });
}
