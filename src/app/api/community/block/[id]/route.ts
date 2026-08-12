import { demoWriteGuard } from "@/lib/demo-mode";
import { NextRequest, NextResponse } from "next/server";
import { apiUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
export async function POST(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await apiUser();
  const demoBlocked = demoWriteGuard(user);
  if (demoBlocked) return demoBlocked;
  if (!user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  const { id } = await params;
  if (id === user.id) return NextResponse.json({ message: "You cannot block yourself." }, { status: 400 });
  const target = await prisma.user.findFirst({ where: { id, role: "USER" }, select: { id: true } });
  if (!target) return NextResponse.json({ message: "Profile not found." }, { status: 404 });
  await prisma.$transaction([
    prisma.communityBlock.upsert({
      where: { blockerId_blockedId: { blockerId: user.id, blockedId: id } },
      create: { blockerId: user.id, blockedId: id },
      update: {},
    }),
    prisma.communityFollow.deleteMany({
      where: {
        OR: [
          { followerId: user.id, followingId: id },
          { followerId: id, followingId: user.id },
        ],
      },
    }),
  ]);
  return NextResponse.json({ ok: true });
}
export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await apiUser();
  const demoBlocked = demoWriteGuard(user);
  if (demoBlocked) return demoBlocked;
  if (!user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  const { id } = await params;
  await prisma.communityBlock.deleteMany({ where: { blockerId: user.id, blockedId: id } });
  return NextResponse.json({ ok: true });
}
