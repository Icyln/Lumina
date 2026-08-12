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
  const resource = await prisma.christianResource.findFirst({
    where: { id, status: "PUBLISHED" },
    select: { id: true },
  });
  if (!resource) return NextResponse.json({ message: "Resource not found." }, { status: 404 });
  await prisma.savedResource.upsert({
    where: { userId_resourceId: { userId: user.id, resourceId: id } },
    create: { userId: user.id, resourceId: id, completedAt: new Date() },
    update: { completedAt: new Date() },
  });
  return NextResponse.json({ completed: true });
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await apiUser();
  const demoBlocked = demoWriteGuard(user);
  if (demoBlocked) return demoBlocked;
  if (!user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  const { id } = await params;
  await prisma.savedResource.updateMany({ where: { userId: user.id, resourceId: id }, data: { completedAt: null } });
  return NextResponse.json({ completed: false });
}
