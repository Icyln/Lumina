import { NextRequest, NextResponse } from "next/server";
import { currentActor } from "@/lib/auth";
import { createObjectDownloadUrl } from "@/lib/object-storage";
import { prisma } from "@/lib/prisma";

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const actor = await currentActor();
  if (!actor?.isActive) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  const { id } = await params;
  const resource = await prisma.christianResource.findUnique({
    where: { id },
    select: { coverStorageName: true, coverContentType: true, status: true },
  });
  if (!resource?.coverStorageName || (actor.role !== "ADMIN" && resource.status !== "PUBLISHED"))
    return NextResponse.json({ message: "Cover not found." }, { status: 404 });
  try {
    return NextResponse.redirect(
      await createObjectDownloadUrl(resource.coverStorageName, resource.coverContentType || "image/webp"),
      307,
    );
  } catch {
    return NextResponse.json({ message: "Cover is temporarily unavailable." }, { status: 503 });
  }
}
