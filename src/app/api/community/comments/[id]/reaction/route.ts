import { demoWriteGuard } from "@/lib/demo-mode";
import { NextRequest, NextResponse } from "next/server";
import { apiUser } from "@/lib/auth";
import { communityWriteAccess, createGroupedCommunityNotification, usersBlockEachOther } from "@/lib/community";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";
export async function POST(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await apiUser();
  const demoBlocked = demoWriteGuard(user);
  if (demoBlocked) return demoBlocked;
  if (!user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  const access = communityWriteAccess(user);
  if (!access.allowed) return NextResponse.json({ message: access.message }, { status: access.status });
  if (!(await rateLimit(`community:reaction:${user.id}`, 60, 60_000)).allowed)
    return NextResponse.json({ message: "Please pause before reacting again." }, { status: 429 });
  const { id } = await params;
  const comment = await prisma.communityComment.findFirst({
    where: { id, status: { in: ["VISIBLE", "UNDER_REVIEW"] }, post: { status: { in: ["VISIBLE", "UNDER_REVIEW"] } } },
    select: { id: true, authorId: true, postId: true, post: { select: { authorId: true, visibility: true } } },
  });
  if (
    !comment ||
    (await usersBlockEachOther(user.id, comment.authorId)) ||
    (await usersBlockEachOther(user.id, comment.post.authorId))
  )
    return NextResponse.json({ message: "This comment is unavailable." }, { status: 404 });
  if (comment.post.visibility === "PRIVATE" && comment.post.authorId !== user.id)
    return NextResponse.json({ message: "This comment is unavailable." }, { status: 404 });
  if (
    comment.post.visibility === "FOLLOWERS" &&
    comment.post.authorId !== user.id &&
    !(await prisma.communityFollow.findUnique({
      where: { followerId_followingId: { followerId: user.id, followingId: comment.post.authorId } },
      select: { id: true },
    }))
  )
    return NextResponse.json({ message: "This post is available to followers only." }, { status: 403 });
  await prisma.communityCommentReaction.upsert({
    where: { userId_commentId: { userId: user.id, commentId: id } },
    create: { userId: user.id, commentId: id, reaction: "HEART" },
    update: { reaction: "HEART" },
  });
  if (comment.authorId !== user.id)
    await createGroupedCommunityNotification({
      userId: comment.authorId,
      type: "COMMUNITY_REACTION",
      title: "Someone loved your comment",
      message: `${user.name} sent a heart.`,
      href: `/community/posts/${comment.postId}`,
    });
  return NextResponse.json({ ok: true });
}
export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await apiUser();
  const demoBlocked = demoWriteGuard(user);
  if (demoBlocked) return demoBlocked;
  if (!user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  const { id } = await params;
  await prisma.communityCommentReaction.deleteMany({ where: { userId: user.id, commentId: id } });
  return NextResponse.json({ ok: true });
}
