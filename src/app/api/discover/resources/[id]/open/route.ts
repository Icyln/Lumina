import { demoWriteGuard } from "@/lib/demo-mode";
import { NextRequest, NextResponse } from "next/server";
import { apiUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { safeExternalUrl } from "@/lib/resources";

export async function POST(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await apiUser();
  const demoBlocked = demoWriteGuard(user);
  if (demoBlocked) return demoBlocked;
  if (!user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  const { id } = await params;
  const resource = await prisma.christianResource.findFirst({
    where: { id, status: "PUBLISHED" },
    select: { externalUrl: true },
  });
  const url = resource ? safeExternalUrl(resource.externalUrl) : null;
  if (!url) return NextResponse.json({ message: "The official source is unavailable." }, { status: 404 });
  await prisma.savedResource.upsert({
    where: { userId_resourceId: { userId: user.id, resourceId: id } },
    create: { userId: user.id, resourceId: id, lastOpenedAt: new Date() },
    update: { lastOpenedAt: new Date() },
  });
  return NextResponse.json({ url });
}
