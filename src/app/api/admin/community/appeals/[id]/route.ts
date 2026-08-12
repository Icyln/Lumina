import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apiAdmin } from "@/lib/auth";
import { createGroupedCommunityNotification } from "@/lib/community";
import { prisma } from "@/lib/prisma";
const schema = z.object({ status: z.enum(["APPROVED", "DENIED"]), resolutionNote: z.string().trim().min(5).max(500) });
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const admin = await apiAdmin();
  if (!admin) return NextResponse.json({ message: "Administrator access required." }, { status: 403 });
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success)
    return NextResponse.json({ message: "Add an appeal decision and explanation." }, { status: 400 });
  const { id } = await params;
  const appeal = await prisma.communityAppeal.findUnique({
    where: { id },
    select: { id: true, userId: true, status: true },
  });
  if (!appeal) return NextResponse.json({ message: "Appeal not found." }, { status: 404 });
  if (appeal.status !== "OPEN")
    return NextResponse.json({ message: "This appeal has already been decided." }, { status: 409 });
  await prisma.$transaction(async (tx) => {
    await tx.communityAppeal.update({
      where: { id },
      data: { ...parsed.data, resolvedById: admin.id, resolvedAt: new Date() },
    });
    if (parsed.data.status === "APPROVED")
      await tx.user.update({
        where: { id: appeal.userId },
        data: { communityStatus: "ACTIVE", communitySuspendedUntil: null },
      });
  });
  await createGroupedCommunityNotification({
    userId: appeal.userId,
    type: "COMMUNITY_MODERATION",
    title: `Your community appeal was ${parsed.data.status === "APPROVED" ? "approved" : "reviewed"}`,
    message: parsed.data.resolutionNote,
    href: "/community/guidelines",
  });
  return NextResponse.json({ ok: true });
}
