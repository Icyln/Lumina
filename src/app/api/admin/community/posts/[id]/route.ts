import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apiAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  status: z.enum(["VISIBLE", "HIDDEN", "REMOVED"]).optional(),
  isPinned: z.boolean().optional(),
  commentsLocked: z.boolean().optional(),
});

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const admin = await apiAdmin();
  if (!admin) return NextResponse.json({ message: "Administrator access required." }, { status: 403 });
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ message: "Choose a valid Community control." }, { status: 400 });
  const { id } = await params;
  const result = await prisma.communityPost.updateMany({
    where: { id },
    data: { ...parsed.data, ...(parsed.data.status === "VISIBLE" ? { publishedAt: new Date() } : {}) },
  });
  return result.count
    ? NextResponse.json({ ok: true })
    : NextResponse.json({ message: "Post not found." }, { status: 404 });
}
