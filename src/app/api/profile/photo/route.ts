import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { apiUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;
const allowedFormats = new Set(["jpeg", "png", "webp"]);

export async function GET() {
  const user = await apiUser();
  if (!user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  const photo = await prisma.profilePhoto.findUnique({ where: { userId: user.id }, select: { bytes: true, contentType: true, updatedAt: true } });
  if (!photo) return NextResponse.json({ message: "No profile photo." }, { status: 404 });
  return new NextResponse(new Uint8Array(photo.bytes), { headers: { "Content-Type": photo.contentType, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff", ETag: `"${photo.updatedAt.getTime()}"` } });
}

export async function POST(request: NextRequest) {
  const user = await apiUser();
  if (!user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  const length = Number(request.headers.get("content-length") || 0);
  if (length > MAX_UPLOAD_BYTES + 128_000) return NextResponse.json({ message: "The photo must be smaller than 2 MB." }, { status: 413 });
  const form = await request.formData();
  const file = form.get("photo");
  if (!(file instanceof File) || file.size === 0 || file.size > MAX_UPLOAD_BYTES) return NextResponse.json({ message: "Choose a JPG, PNG, or WebP photo smaller than 2 MB." }, { status: 400 });

  try {
    const input = Buffer.from(await file.arrayBuffer());
    const processor = sharp(input, { failOn: "error", limitInputPixels: 20_000_000 });
    const metadata = await processor.metadata();
    if (!metadata.format || !allowedFormats.has(metadata.format)) return NextResponse.json({ message: "Only genuine JPG, PNG, and WebP images are accepted." }, { status: 415 });
    const output = await sharp(input, { failOn: "error", limitInputPixels: 20_000_000 })
      .rotate()
      .resize(512, 512, { fit: "cover", position: "centre", withoutEnlargement: false })
      .webp({ quality: 86 })
      .toBuffer();
    const bytes = Uint8Array.from(output);
    const storageName = `${randomUUID()}.webp`;
    await prisma.$transaction([
      prisma.profilePhoto.upsert({ where: { userId: user.id }, create: { userId: user.id, storageName, bytes, contentType: "image/webp", byteSize: bytes.length }, update: { storageName, bytes, contentType: "image/webp", byteSize: bytes.length } }),
      prisma.user.update({ where: { id: user.id }, data: { avatarUrl: `/api/profile/photo/${user.id}` } }),
    ]);
    return NextResponse.json({ ok: true, avatarUrl: `/api/profile/photo/${user.id}` });
  } catch {
    return NextResponse.json({ message: "The image could not be verified. Try another JPG, PNG, or WebP file." }, { status: 415 });
  }
}

export async function DELETE() {
  const user = await apiUser();
  if (!user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  await prisma.$transaction([
    prisma.profilePhoto.deleteMany({ where: { userId: user.id } }),
    prisma.user.update({ where: { id: user.id }, data: { avatarUrl: null } }),
  ]);
  return NextResponse.json({ ok: true });
}
