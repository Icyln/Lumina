import { NextRequest, NextResponse } from "next/server";
import { apiAdmin } from "@/lib/auth";
import { createObjectDownloadUrl } from "@/lib/object-storage";
import { prisma } from "@/lib/prisma";

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const admin = await apiAdmin();
  if (!admin) return NextResponse.json({ message: "Administrator access required." }, { status: 403 });
  const { id } = await params;
  const media = await prisma.communityMedia.findFirst({
    where: { id, post: { reports: { some: { status: { in: ["OPEN", "REVIEWING"] } } } } },
    select: { storageName: true, contentType: true },
  });
  if (!media) return NextResponse.json({ message: "Reported media not found." }, { status: 404 });
  try {
    return NextResponse.redirect(await createObjectDownloadUrl(media.storageName, media.contentType), 307);
  } catch {
    return NextResponse.json({ message: "Media is temporarily unavailable." }, { status: 503 });
  }
}
