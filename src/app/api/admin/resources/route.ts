import { NextRequest, NextResponse } from "next/server";
import { apiAdmin } from "@/lib/auth";
import { parseResourceForm, uniqueResourceSlug, verifyResourceCover } from "@/lib/admin-resources";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  const admin = await apiAdmin();
  if (!admin) return NextResponse.json({ message: "Administrator access required." }, { status: 403 });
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
  void removeCover;
  const resource = await prisma.christianResource.create({
    data: {
      ...fields,
      ...parsed.cover,
      slug: await uniqueResourceSlug(fields.title),
      createdById: admin.id,
      updatedById: admin.id,
      publishedAt: fields.status === "PUBLISHED" ? new Date() : null,
    },
  });
  return NextResponse.json({ ok: true, id: resource.id, slug: resource.slug }, { status: 201 });
}
