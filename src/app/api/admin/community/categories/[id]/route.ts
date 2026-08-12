import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apiAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  isActive: z.boolean().optional(),
  name: z.string().trim().min(2).max(80).optional(),
  description: z.string().trim().min(5).max(240).optional(),
});
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const admin = await apiAdmin();
  if (!admin) return NextResponse.json({ message: "Administrator access required." }, { status: 403 });
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ message: "Check the category details." }, { status: 400 });
  const { id } = await params;
  const result = await prisma.communityForumCategory.updateMany({ where: { id }, data: parsed.data });
  return result.count
    ? NextResponse.json({ ok: true })
    : NextResponse.json({ message: "Category not found." }, { status: 404 });
}
