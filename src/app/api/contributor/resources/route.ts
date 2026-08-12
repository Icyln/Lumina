import { NextRequest, NextResponse } from "next/server";
import { apiUser } from "@/lib/auth";
import { parseResourceForm, uniqueResourceSlug, verifyResourceCover } from "@/lib/admin-resources";
import { demoWriteGuard } from "@/lib/demo-mode";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  const user = await apiUser();
  if (!user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  const demoBlocked = demoWriteGuard(user);
  if (demoBlocked) return demoBlocked;
  if (user.contributorStatus !== "APPROVED")
    return NextResponse.json(
      { message: "Contributor permission is required before submitting Discover content." },
      { status: 403 },
    );

  const form = await request.formData();
  // Contributors can submit drafts only. Admins remain responsible for review and publication.
  form.set("status", "DRAFT");
  form.set("featured", "false");
  form.set("sortOrder", "999");
  form.set("removeCover", "false");
  const parsed = await parseResourceForm(form);
  if ("error" in parsed) return NextResponse.json({ message: parsed.error }, { status: 400 });
  try {
    await verifyResourceCover(parsed.cover, user.id);
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "The cover upload could not be verified." },
      { status: 400 },
    );
  }
  const { removeCover, status, featured, sortOrder, ...fields } = parsed.data;
  void removeCover;
  void status;
  void featured;
  void sortOrder;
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
