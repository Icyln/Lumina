import { demoWriteGuard } from "@/lib/demo-mode";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apiUser } from "@/lib/auth";
import { communityWriteAccess, createGroupedCommunityNotification, usersBlockEachOther } from "@/lib/community";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";

const schema = z.object({ message: z.string().trim().max(500).optional().nullable() });

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await apiUser();
  const demoBlocked = demoWriteGuard(user);
  if (demoBlocked) return demoBlocked;
  if (!user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  const access = communityWriteAccess(user);
  if (!access.allowed) return NextResponse.json({ message: access.message }, { status: access.status });
  if (!(await rateLimit(`community:repost:${user.id}`, 30, 60_000)).allowed)
    return NextResponse.json({ message: "Please pause before reposting again." }, { status: 429 });
  const parsed = schema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success)
    return NextResponse.json({ message: "Repost thoughts must be 500 characters or fewer." }, { status: 400 });
  const { id } = await params;
  const post = await prisma.communityPost.findFirst({
    where: { id, status: "VISIBLE", visibility: "PUBLIC" },
    select: { id: true, authorId: true },
  });
  if (!post || (await usersBlockEachOther(user.id, post.authorId)))
    return NextResponse.json({ message: "Only visible public posts can be reposted." }, { status: 404 });
  const message = parsed.data.message?.trim() || null;
  const repost = await prisma.communityPostShare.upsert({
    where: { userId_postId: { userId: user.id, postId: id } },
    create: { userId: user.id, postId: id, message },
    update: { message },
  });
  if (post.authorId !== user.id)
    await createGroupedCommunityNotification({
      userId: post.authorId,
      type: "COMMUNITY_SHARE",
      title: "Your post was reposted",
      message: `${user.name} reposted your post inside Lumina Community.`,
      href: `/community/posts/${id}`,
    });
  return NextResponse.json({ ok: true, repost });
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await apiUser();
  const demoBlocked = demoWriteGuard(user);
  if (demoBlocked) return demoBlocked;
  if (!user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  const { id } = await params;
  await prisma.communityPostShare.deleteMany({ where: { userId: user.id, postId: id } });
  return NextResponse.json({ ok: true });
}
