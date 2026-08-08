import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { readSession } from "@/lib/session";

export async function GET(
  _: Request,
  { params }: { params: Promise<{ userId: string }> },
) {
  const session = await readSession();

  if (!session) {
    return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  }

  const viewer = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, isActive: true },
  });

  if (!viewer?.isActive) {
    return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  }

  const { userId } = await params;

  const person = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      isActive: true,
      profilePhoto: {
        select: {
          bytes: true,
          contentType: true,
          updatedAt: true,
        },
      },
    },
  });

  if (!person?.isActive || !person.profilePhoto) {
    return NextResponse.json({ message: "No profile photo." }, { status: 404 });
  }

  return new NextResponse(new Uint8Array(person.profilePhoto.bytes), {
    headers: {
      "Content-Type": person.profilePhoto.contentType,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      ETag: `"${person.profilePhoto.updatedAt.getTime()}"`,
    },
  });
}