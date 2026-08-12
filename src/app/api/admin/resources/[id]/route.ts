import { NextRequest, NextResponse } from "next/server";
import { apiAdmin } from "@/lib/auth";
import { parseResourceForm, verifyResourceCover } from "@/lib/admin-resources";
import { deleteStoredObject } from "@/lib/object-storage";
import { prisma } from "@/lib/prisma";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const admin = await apiAdmin();
  if (!admin) return NextResponse.json({ message: "Administrator access required." }, { status: 403 });
  const { id } = await params;
  const existing = await prisma.christianResource.findUnique({
    where: { id },
    select: { id: true, publishedAt: true, coverStorageName: true, coverContentType: true },
  });
  if (!existing) return NextResponse.json({ message: "Resource not found." }, { status: 404 });
  const parsed = await parseResourceForm(await request.formData());
  if ("error" in parsed) return NextResponse.json({ message: parsed.error }, { status: 400 });
  try {
    await verifyResourceCover(parsed.cover, admin.id);
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "The cover upload could not be verified." },
      { status: 400 },
    );
  }
  const { removeCover, ...fields } = parsed.data;
  await prisma.christianResource.update({
    where: { id },
    data: {
      ...fields,
      ...parsed.cover,
      ...(removeCover && !parsed.cover ? { coverStorageName: null, coverContentType: null, coverByteSize: null } : {}),
      updatedById: admin.id,
      publishedAt: fields.status === "PUBLISHED" ? existing.publishedAt || new Date() : null,
    },
  });
  const replaced =
    parsed.cover && existing.coverStorageName && existing.coverStorageName !== parsed.cover.coverStorageName;
  if ((removeCover || replaced) && existing.coverStorageName)
    await deleteStoredObject(existing.coverStorageName, existing.coverContentType).catch(() => undefined);
  return NextResponse.json({ ok: true, id });
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const admin = await apiAdmin();
  if (!admin) return NextResponse.json({ message: "Administrator access required." }, { status: 403 });
  const { id } = await params;
  const existing = await prisma.christianResource.findUnique({
    where: { id },
    select: { coverStorageName: true, coverContentType: true },
  });
  await prisma.christianResource.delete({ where: { id } }).catch(() => null);
  if (existing?.coverStorageName)
    await deleteStoredObject(existing.coverStorageName, existing.coverContentType).catch(() => undefined);
  return NextResponse.json({ ok: true });
}
