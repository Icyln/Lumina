import { NextRequest, NextResponse } from "next/server";
import { currentActor } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const actor = await currentActor();
  if (!actor?.isActive) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  const { id } = await params;
  const resource = await prisma.christianResource.findUnique({ where: { id }, select: { coverImage: true, coverContentType: true, status: true, updatedAt: true } });
  if (!resource?.coverImage || (actor.role !== "ADMIN" && resource.status !== "PUBLISHED")) return NextResponse.json({ message: "Cover not found." }, { status: 404 });
  return new NextResponse(new Uint8Array(resource.coverImage), { headers: { "Content-Type": resource.coverContentType || "image/webp", "Cache-Control": resource.status === "PUBLISHED" ? "private, max-age=3600" : "private, no-store", "X-Content-Type-Options": "nosniff", ETag: `"${resource.updatedAt.getTime()}"` } });
}
