import { NextRequest, NextResponse } from "next/server";
import { apiUser } from "@/lib/auth";
import { usersBlockEachOther } from "@/lib/community";
import { createObjectDownloadUrl } from "@/lib/object-storage";
import { prisma } from "@/lib/prisma";

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await apiUser();
  if (!user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  const { id } = await params;
  const media = await prisma.communityMedia.findUnique({
    where: { id },
    include: { post: { select: { authorId: true, visibility: true, status: true } } },
  });
  if (!media || (await usersBlockEachOther(user.id, media.post.authorId)))
    return NextResponse.json({ message: "Media not found." }, { status: 404 });
  let allowed = media.post.authorId === user.id && ["VISIBLE", "UNDER_REVIEW"].includes(media.post.status);
  if (!allowed && media.post.status === "VISIBLE" && media.post.visibility === "PUBLIC") allowed = true;
  if (!allowed && media.post.status === "VISIBLE" && media.post.visibility === "FOLLOWERS")
    allowed = Boolean(
      await prisma.communityFollow.findUnique({
        where: { followerId_followingId: { followerId: user.id, followingId: media.post.authorId } },
        select: { id: true },
      }),
    );
  if (!allowed) return NextResponse.json({ message: "Media not found." }, { status: 404 });
  try {
    return NextResponse.redirect(await createObjectDownloadUrl(media.storageName, media.contentType), 307);
  } catch {
    return NextResponse.json({ message: "Media is temporarily unavailable." }, { status: 503 });
  }
}
