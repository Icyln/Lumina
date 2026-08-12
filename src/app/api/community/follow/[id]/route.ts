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
  if (!(await rateLimit(`community:follow:${user.id}`, 20, 60_000)).allowed)
    return NextResponse.json({ message: "Please pause before following more people." }, { status: 429 });
  const { id } = await params;
  if (id === user.id)
    return NextResponse.json({ message: "You already have your own posts in your feed." }, { status: 400 });
  const target = await prisma.user.findFirst({ where: { id, role: "USER", isActive: true }, select: { id: true } });
  if (!target || (await usersBlockEachOther(user.id, id)))
    return NextResponse.json({ message: "This profile is unavailable." }, { status: 404 });
  await prisma.communityFollow.upsert({
    where: { followerId_followingId: { followerId: user.id, followingId: id } },
    create: { followerId: user.id, followingId: id },
    update: {},
  });
  await createGroupedCommunityNotification({
    userId: id,
    type: "COMMUNITY_FOLLOW",
    title: "A new person is following your reflections",
    message: `${user.name} followed you in Community.`,
    href: `/community/people/${user.id}`,
  });
  return NextResponse.json({ ok: true });
}
export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await apiUser();
  const demoBlocked = demoWriteGuard(user);
  if (demoBlocked) return demoBlocked;
  if (!user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  const { id } = await params;
  await prisma.communityFollow.deleteMany({ where: { followerId: user.id, followingId: id } });
  return NextResponse.json({ ok: true });
}
