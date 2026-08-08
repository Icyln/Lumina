import { NextRequest, NextResponse } from "next/server";
import { apiUser } from "@/lib/auth";
import { communityWriteAccess, createGroupedCommunityNotification, usersBlockEachOther } from "@/lib/community";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";

export async function POST(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await apiUser();
  if (!user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  const access = communityWriteAccess(user);
  if (!access.allowed) return NextResponse.json({ message: access.message }, { status: access.status });
  if (!rateLimit(`community:repost:${user.id}`, 30, 60_000).allowed) return NextResponse.json({ message: "Please pause before reposting again." }, { status: 429 });
  const { id } = await params;
  const post = await prisma.communityPost.findFirst({ where: { id, status: { in: ["VISIBLE", "UNDER_REVIEW"] } }, select: { id: true, authorId: true, visibility: true } });
  if (!post || await usersBlockEachOther(user.id, post.authorId)) return NextResponse.json({ message: "This post is unavailable." }, { status: 404 });
  if (post.visibility === "PRIVATE" && post.authorId !== user.id) return NextResponse.json({ message: "This post is unavailable." }, { status: 404 });
  if (post.visibility === "FOLLOWERS" && post.authorId !== user.id && !await prisma.communityFollow.findUnique({ where: { followerId_followingId: { followerId: user.id, followingId: post.authorId } }, select: { id: true } })) return NextResponse.json({ message: "This post is available to followers only." }, { status: 403 });
  const repost = await prisma.communityPostShare.upsert({ where: { userId_postId: { userId: user.id, postId: id } }, create: { userId: user.id, postId: id }, update: {} });
  if (post.authorId !== user.id) await createGroupedCommunityNotification({ userId: post.authorId, type: "COMMUNITY_SHARE", title: "Your post was reposted", message: `${user.name} reposted your post inside Lumina Community.`, href: `/community/posts/${id}` });
  return NextResponse.json({ ok: true, repost });
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await apiUser();
  if (!user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  const { id } = await params;
  await prisma.communityPostShare.deleteMany({ where: { userId: user.id, postId: id } });
  return NextResponse.json({ ok: true });
}
