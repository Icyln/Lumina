import { demoWriteGuard } from "@/lib/demo-mode";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apiUser } from "@/lib/auth";
import {
  communityWriteAccess,
  createGroupedCommunityNotification,
  screenCommunityText,
  usersBlockEachOther,
} from "@/lib/community";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";

const schema = z.object({ content: z.string().trim().min(2).max(1000), parentId: z.string().trim().min(1).optional() });
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await apiUser();
  const demoBlocked = demoWriteGuard(user);
  if (demoBlocked) return demoBlocked;
  if (!user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  const access = communityWriteAccess(user);
  if (!access.allowed) return NextResponse.json({ message: access.message }, { status: access.status });
  if (!(await rateLimit(`community:comment:${user.id}`, 15, 10 * 60_000)).allowed)
    return NextResponse.json({ message: "Please pause before adding another comment." }, { status: 429 });
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ message: "Write between 2 and 1,000 characters." }, { status: 400 });
  const { id } = await params;
  const post = await prisma.communityPost.findFirst({
    where: { id, status: { in: ["VISIBLE", "UNDER_REVIEW"] } },
    select: { id: true, authorId: true, visibility: true, commentsLocked: true },
  });
  if (!post || (await usersBlockEachOther(user.id, post.authorId)))
    return NextResponse.json({ message: "This post is unavailable." }, { status: 404 });
  if (post.commentsLocked) return NextResponse.json({ message: "Comments are closed for this post." }, { status: 403 });
  if (post.visibility === "PRIVATE" && post.authorId !== user.id)
    return NextResponse.json({ message: "This post is unavailable." }, { status: 404 });
  if (
    post.visibility === "FOLLOWERS" &&
    post.authorId !== user.id &&
    !(await prisma.communityFollow.findUnique({
      where: { followerId_followingId: { followerId: user.id, followingId: post.authorId } },
      select: { id: true },
    }))
  )
    return NextResponse.json({ message: "This post is available to followers only." }, { status: 403 });
  const parent = parsed.data.parentId
    ? await prisma.communityComment.findFirst({
        where: { id: parsed.data.parentId, postId: id, status: { in: ["VISIBLE", "UNDER_REVIEW"] } },
        select: { id: true, parentId: true, authorId: true },
      })
    : null;
  if (parsed.data.parentId && !parent)
    return NextResponse.json({ message: "That comment is no longer available." }, { status: 404 });
  if (parent && (await usersBlockEachOther(user.id, parent.authorId)))
    return NextResponse.json({ message: "That comment is unavailable." }, { status: 404 });
  const replyParentId = parent ? parent.parentId || parent.id : null;
  const status = post.visibility === "PRIVATE" ? ("VISIBLE" as const) : screenCommunityText(parsed.data.content);
  const comment = await prisma.$transaction(async (tx) => {
    const created = await tx.communityComment.create({
      data: { postId: id, authorId: user.id, parentId: replyParentId, content: parsed.data.content, status },
    });
    if (status === "UNDER_REVIEW")
      await tx.communityReport.create({
        data: {
          reporterId: user.id,
          commentId: created.id,
          reason: "SPAM",
          automated: true,
          details:
            "Automatically queued because the comment contains several links or an unusually repeated character pattern.",
        },
      });
    return created;
  });
  if (parent && parent.authorId !== user.id)
    await createGroupedCommunityNotification({
      userId: parent.authorId,
      type: "COMMUNITY_COMMENT",
      title: "New reply to your comment",
      message: `${user.name} replied to you.`,
      href: `/community/posts/${post.id}`,
    });
  if (post.authorId !== user.id && post.authorId !== parent?.authorId)
    await createGroupedCommunityNotification({
      userId: post.authorId,
      type: "COMMUNITY_COMMENT",
      title: "New replies to your community post",
      message: `${user.name} joined the conversation.`,
      href: `/community/posts/${post.id}`,
    });
  return NextResponse.json({ comment, underReview: status === "UNDER_REVIEW" });
}
