import { demoWriteGuard } from "@/lib/demo-mode";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apiUser } from "@/lib/auth";
import { communityWriteAccess, screenCommunityText } from "@/lib/community";
import { prisma } from "@/lib/prisma";

const schema = z.object({ content: z.string().trim().min(2).max(1000) });
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await apiUser();
  const demoBlocked = demoWriteGuard(user);
  if (demoBlocked) return demoBlocked;
  if (!user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  const access = communityWriteAccess(user);
  if (!access.allowed) return NextResponse.json({ message: access.message }, { status: access.status });
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ message: "Check your comment and try again." }, { status: 400 });
  const { id } = await params;
  const existing = await prisma.communityComment.findFirst({
    where: { id, authorId: user.id, status: { in: ["VISIBLE", "UNDER_REVIEW"] } },
    select: { post: { select: { visibility: true } } },
  });
  if (!existing) return NextResponse.json({ message: "Comment not found." }, { status: 404 });
  const screenedStatus =
    existing.post.visibility === "PRIVATE" ? ("VISIBLE" as const) : screenCommunityText(parsed.data.content);
  const result = await prisma.communityComment.updateMany({
    where: { id, authorId: user.id, status: { in: ["VISIBLE", "UNDER_REVIEW"] } },
    data: { content: parsed.data.content, status: screenedStatus, editedAt: new Date() },
  });
  if (result.count && screenedStatus === "UNDER_REVIEW") {
    const queued = await prisma.communityReport.findFirst({
      where: { commentId: id, automated: true, status: { in: ["OPEN", "REVIEWING"] } },
      select: { id: true },
    });
    if (!queued)
      await prisma.communityReport.create({
        data: {
          reporterId: user.id,
          commentId: id,
          reason: "SPAM",
          automated: true,
          details:
            "Automatically queued after an edit because the comment contains several links or an unusually repeated character pattern.",
        },
      });
  }
  return result.count
    ? NextResponse.json({ ok: true })
    : NextResponse.json({ message: "Comment not found." }, { status: 404 });
}
export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await apiUser();
  const demoBlocked = demoWriteGuard(user);
  if (demoBlocked) return demoBlocked;
  if (!user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  const { id } = await params;
  const result = await prisma.communityComment.updateMany({
    where: { id, authorId: user.id, status: { in: ["VISIBLE", "UNDER_REVIEW"] } },
    data: { status: "REMOVED" },
  });
  return result.count
    ? NextResponse.json({ ok: true })
    : NextResponse.json({ message: "Comment not found." }, { status: 404 });
}
