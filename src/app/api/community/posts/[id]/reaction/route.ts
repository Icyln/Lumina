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
  const post = await prisma.communityPost.findFirst({
    where: { id, status: { in: ["VISIBLE", "UNDER_REVIEW"] } },
    select: { id: true, authorId: true, visibility: true },
  });
  if (!post || (await usersBlockEachOther(user.id, post.authorId)))
    return NextResponse.json({ message: "This post is unavailable." }, { status: 404 });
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
  await prisma.communityPostReaction.upsert({
    where: { userId_postId: { userId: user.id, postId: id } },
    create: { userId: user.id, postId: id, reaction: "HEART" },
    update: { reaction: "HEART" },
  });
  if (post.authorId !== user.id)
    await createGroupedCommunityNotification({
      userId: post.authorId,
      type: "COMMUNITY_REACTION",
      title: "Someone loved your post",
      message: `${user.name} sent a heart.`,
      href: `/community/posts/${id}`,
    });
  return NextResponse.json({ ok: true });
}
export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await apiUser();
  const demoBlocked = demoWriteGuard(user);
  if (demoBlocked) return demoBlocked;
  if (!user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  const { id } = await params;
  await prisma.communityPostReaction.deleteMany({ where: { userId: user.id, postId: id } });
  return NextResponse.json({ ok: true });
}
