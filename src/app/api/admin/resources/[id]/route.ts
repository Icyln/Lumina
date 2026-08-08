import { NextRequest, NextResponse } from "next/server";
import { apiAdmin } from "@/lib/auth";
import { parseResourceForm } from "@/lib/admin-resources";
import { prisma } from "@/lib/prisma";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const admin = await apiAdmin(); if (!admin) return NextResponse.json({ message: "Administrator access required." }, { status: 403 });
  const { id } = await params; const existing = await prisma.christianResource.findUnique({ where: { id }, select: { id: true, publishedAt: true } }); if (!existing) return NextResponse.json({ message: "Resource not found." }, { status: 404 });
  const parsed = await parseResourceForm(await request.formData()); if ("error" in parsed) return NextResponse.json({ message: parsed.error }, { status: 400 });
  const { removeCover, ...fields } = parsed.data;
  await prisma.christianResource.update({ where: { id }, data: { ...fields, ...parsed.cover, ...(removeCover && !parsed.cover ? { coverImage: null, coverContentType: null, coverByteSize: null } : {}), updatedById: admin.id, publishedAt: fields.status === "PUBLISHED" ? existing.publishedAt || new Date() : null } });
  return NextResponse.json({ ok: true, id });
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const admin = await apiAdmin(); if (!admin) return NextResponse.json({ message: "Administrator access required." }, { status: 403 });
  const { id } = await params; await prisma.christianResource.delete({ where: { id } }).catch(() => null);
  return NextResponse.json({ ok: true });
}
