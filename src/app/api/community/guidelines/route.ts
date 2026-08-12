import { demoWriteGuard } from "@/lib/demo-mode";
import { NextResponse } from "next/server";
import { apiUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST() {
  const user = await apiUser();
  const demoBlocked = demoWriteGuard(user);
  if (demoBlocked) return demoBlocked;
  if (!user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  await prisma.user.updateMany({
    where: { id: user.id, communityGuidelinesAcceptedAt: null },
    data: { communityGuidelinesAcceptedAt: new Date() },
  });
  return NextResponse.json({ ok: true, agreement: "saved-once" });
}
