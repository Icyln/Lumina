import { demoWriteGuard } from "@/lib/demo-mode";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apiUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
const schema = z.object({
  name: z.string().trim().min(2).max(80),
  bio: z.string().trim().max(500).optional(),
  favoriteVerse: z.string().trim().max(120).optional(),
});
export async function POST(request: NextRequest) {
  const user = await apiUser();
  const demoBlocked = demoWriteGuard(user);
  if (demoBlocked) return demoBlocked;
  if (!user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ message: "Check your profile details." }, { status: 400 });
  await prisma.user.update({
    where: { id: user.id },
    data: { name: parsed.data.name, bio: parsed.data.bio || null, favoriteVerse: parsed.data.favoriteVerse || null },
  });
  return NextResponse.json({ ok: true });
}
