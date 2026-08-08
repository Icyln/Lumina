import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apiAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({ role: z.enum(["USER", "ADMIN"]).optional(), isActive: z.boolean().optional() }).refine((value) => value.role !== undefined || value.isActive !== undefined);
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const admin = await apiAdmin(); if (!admin) return NextResponse.json({ message: "Administrator access required." }, { status: 403 });
  const { id } = await params; if (id === admin.id) return NextResponse.json({ message: "You cannot change your own role or account status." }, { status: 400 });
  const parsed = schema.safeParse(await request.json()); if (!parsed.success) return NextResponse.json({ message: "Choose a valid role or status." }, { status: 400 });
  const target = await prisma.user.findUnique({ where: { id }, select: { id: true, role: true, isActive: true } }); if (!target) return NextResponse.json({ message: "User not found." }, { status: 404 });
  const wouldRemoveAdmin = target.role === "ADMIN" && (parsed.data.role === "USER" || parsed.data.isActive === false);
  if (wouldRemoveAdmin && await prisma.user.count({ where: { role: "ADMIN", isActive: true } }) <= 1) return NextResponse.json({ message: "Lumina must keep at least one active administrator." }, { status: 409 });
  await prisma.user.update({ where: { id }, data: parsed.data });
  return NextResponse.json({ ok: true });
}
