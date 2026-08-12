import { demoWriteGuard } from "@/lib/demo-mode";
import { NextResponse } from "next/server";
import { apiUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST() {
  const user = await apiUser();
  const demoBlocked = demoWriteGuard(user);
  if (demoBlocked) return demoBlocked;
  if (!user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  if (user.contributorStatus === "APPROVED")
    return NextResponse.json({ message: "Contributor access is already approved." }, { status: 409 });
  if (user.contributorStatus === "PENDING")
    return NextResponse.json({ message: "Your contributor request is already waiting for review." }, { status: 409 });

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: user.id },
      data: { contributorStatus: "PENDING", contributorRequestedAt: new Date(), contributorReviewedAt: null },
    });

    const admins = await tx.user.findMany({
      where: { role: "ADMIN", isActive: true },
      select: { id: true },
    });

    if (admins.length) {
      await tx.notification.createMany({
        data: admins.map((admin) => ({
          userId: admin.id,
          type: "COMMUNITY_ANNOUNCEMENT" as const,
          title: "New contributor access request",
          message: `${user.name} requested permission to contribute Discover resources.`,
          href: `/admin/users?contributor=PENDING&q=${encodeURIComponent(user.email)}`,
        })),
      });
    }
  });

  return NextResponse.json({ ok: true });
}
