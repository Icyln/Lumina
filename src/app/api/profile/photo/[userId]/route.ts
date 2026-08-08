import { NextResponse } from "next/server";
import { apiUser } from "@/lib/auth";
import { usersBlockEachOther } from "@/lib/community";
import { prisma } from "@/lib/prisma";

export async function GET(_: Request, { params }: { params: Promise<{ userId: string }> }) {
  const viewer = await apiUser();
  if (!viewer) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  const { userId } = await params;
  if (await usersBlockEachOther(viewer.id, userId)) return NextResponse.json({ message: "Photo unavailable." }, { status: 404 });
  const person = await prisma.user.findFirst({
    where: { id: userId, role: "USER", isActive: true, communityStatus: { not: "BANNED" } },
    select: { profilePhoto: { select: { bytes: true, contentType: true, updatedAt: true } } },
  });
  if (!person?.profilePhoto) return NextResponse.json({ message: "No profile photo." }, { status: 404 });
  return new NextResponse(new Uint8Array(person.profilePhoto.bytes), {
    headers: {
      "Content-Type": person.profilePhoto.contentType,
      "Cache-Control": "private, max-age=300",
      "X-Content-Type-Options": "nosniff",
      ETag: `"${person.profilePhoto.updatedAt.getTime()}"`,
    },
  });
}
