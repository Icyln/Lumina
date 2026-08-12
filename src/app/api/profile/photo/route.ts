import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apiUser } from "@/lib/auth";
import { demoWriteGuard } from "@/lib/demo-mode";
import { createObjectDownloadUrl, deleteStoredObject, verifyStoredObject } from "@/lib/object-storage";
import { prisma } from "@/lib/prisma";
import { validateUploadRequest } from "@/lib/upload-policy";

const photoSchema = z.object({
  storageName: z.string().min(1).max(500),
  contentType: z.string().min(1).max(120),
  byteSize: z.number().int().positive(),
});

export async function GET() {
  const user = await apiUser();
  if (!user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  const photo = await prisma.profilePhoto.findUnique({
    where: { userId: user.id },
    select: { storageName: true, contentType: true },
  });
  if (!photo) return NextResponse.json({ message: "No profile photo." }, { status: 404 });
  try {
    return NextResponse.redirect(await createObjectDownloadUrl(photo.storageName, photo.contentType), 307);
  } catch {
    return NextResponse.json({ message: "Profile photo is temporarily unavailable." }, { status: 503 });
  }
}

export async function POST(request: NextRequest) {
  const user = await apiUser();
  if (!user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  const demoBlocked = demoWriteGuard(user);
  if (demoBlocked) return demoBlocked;

  const parsed = photoSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json({ message: "Choose a JPG, PNG, or WebP photo smaller than 2 MB." }, { status: 400 });
  const validationError = validateUploadRequest({
    purpose: "PROFILE_PHOTO",
    contentType: parsed.data.contentType,
    byteSize: parsed.data.byteSize,
  });
  if (validationError) return NextResponse.json({ message: validationError }, { status: 400 });
  if (!parsed.data.storageName.startsWith(`profile/${user.id}/`))
    return NextResponse.json({ message: "This upload does not belong to your account." }, { status: 403 });

  try {
    await verifyStoredObject({
      objectKey: parsed.data.storageName,
      contentType: parsed.data.contentType,
      byteSize: parsed.data.byteSize,
    });
    const previous = await prisma.profilePhoto.findUnique({
      where: { userId: user.id },
      select: { storageName: true, contentType: true },
    });
    await prisma.$transaction([
      prisma.profilePhoto.upsert({
        where: { userId: user.id },
        create: { userId: user.id, ...parsed.data },
        update: parsed.data,
      }),
      prisma.user.update({ where: { id: user.id }, data: { avatarUrl: `/api/profile/photo/${user.id}` } }),
    ]);
    if (previous?.storageName && previous.storageName !== parsed.data.storageName)
      await deleteStoredObject(previous.storageName, previous.contentType).catch(() => undefined);
    return NextResponse.json({ ok: true, avatarUrl: `/api/profile/photo/${user.id}` });
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "The image could not be verified." },
      { status: 415 },
    );
  }
}

export async function DELETE() {
  const user = await apiUser();
  if (!user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  const demoBlocked = demoWriteGuard(user);
  if (demoBlocked) return demoBlocked;
  const previous = await prisma.profilePhoto.findUnique({
    where: { userId: user.id },
    select: { storageName: true, contentType: true },
  });
  await prisma.$transaction([
    prisma.profilePhoto.deleteMany({ where: { userId: user.id } }),
    prisma.user.update({ where: { id: user.id }, data: { avatarUrl: null } }),
  ]);
  if (previous?.storageName)
    await deleteStoredObject(previous.storageName, previous.contentType).catch(() => undefined);
  return NextResponse.json({ ok: true });
}
