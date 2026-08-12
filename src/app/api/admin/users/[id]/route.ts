import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apiAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema = z
  .object({
    role: z.enum(["USER", "ADMIN"]).optional(),
    isActive: z.boolean().optional(),
    contributorStatus: z.enum(["NOT_REQUESTED", "PENDING", "APPROVED", "REJECTED"]).optional(),
  })
  .refine((value) => value.role !== undefined || value.isActive !== undefined || value.contributorStatus !== undefined);

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const admin = await apiAdmin();
  if (!admin) return NextResponse.json({ message: "Administrator access required." }, { status: 403 });
  const { id } = await params;
  const body = await request.json().catch(() => ({}));
  const parsed = schema.safeParse(body);
  if (!parsed.success)
    return NextResponse.json({ message: "Choose a valid account or contributor status." }, { status: 400 });
  const target = await prisma.user.findUnique({
    where: { id },
    select: { id: true, role: true, isActive: true, contributorStatus: true },
  });
  if (!target) return NextResponse.json({ message: "User not found." }, { status: 404 });
  if (id === admin.id && (parsed.data.role !== undefined || parsed.data.isActive !== undefined))
    return NextResponse.json({ message: "You cannot change your own role or account status." }, { status: 400 });
  const wouldRemoveAdmin = target.role === "ADMIN" && (parsed.data.role === "USER" || parsed.data.isActive === false);
  if (wouldRemoveAdmin && (await prisma.user.count({ where: { role: "ADMIN", isActive: true } })) <= 1)
    return NextResponse.json({ message: "Lumina must keep at least one active administrator." }, { status: 409 });

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id },
      data: {
        ...parsed.data,
        ...(parsed.data.contributorStatus ? { contributorReviewedAt: new Date() } : {}),
      },
    });
    if (parsed.data.contributorStatus === "APPROVED" || parsed.data.contributorStatus === "REJECTED") {
      await tx.notification.create({
        data: {
          userId: id,
          type: "COMMUNITY_ANNOUNCEMENT",
          title:
            parsed.data.contributorStatus === "APPROVED"
              ? "Discover contributor access approved"
              : "Discover contributor request reviewed",
          message:
            parsed.data.contributorStatus === "APPROVED"
              ? "You can now submit Discover resources for Admin review."
              : "Your contributor request was not approved at this time.",
          href: "/contribute",
        },
      });
    }
  });
  return NextResponse.json({ ok: true });
}
