import { NextRequest, NextResponse } from "next/server";
import { apiUser } from "@/lib/auth";
import { parseResourceForm, uniqueResourceSlug } from "@/lib/admin-resources";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  const user = await apiUser();
  if (!user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  if (user.contributorStatus !== "APPROVED") return NextResponse.json({ message: "Contributor permission is required before submitting Discover content." }, { status: 403 });

  const form = await request.formData();
  // Contributors can submit drafts only. Admins remain responsible for review and publication.
  form.set("status", "DRAFT");
  form.set("featured", "false");
  form.set("sortOrder", "999");
  form.set("removeCover", "false");
  const parsed = await parseResourceForm(form);
  if ("error" in parsed) return NextResponse.json({ message: parsed.error }, { status: 400 });
  const { removeCover: _, status: __, featured: ___, sortOrder: ____, ...fields } = parsed.data;
  const resource = await prisma.christianResource.create({
    data: {
      ...fields,
      ...parsed.cover,
      status: "DRAFT",
      featured: false,
      sortOrder: 999,
      slug: await uniqueResourceSlug(fields.title),
      createdById: user.id,
      updatedById: user.id,
      publishedAt: null,
    },
  });
  return NextResponse.json({ ok: true, id: resource.id }, { status: 201 });
}
