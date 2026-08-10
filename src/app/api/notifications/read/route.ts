import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apiAdmin, apiUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  all: z.boolean().optional(),
  ids: z.array(z.string()).optional(),
});

export async function POST(request: NextRequest) {
  const actor = (await apiUser()) ?? (await apiAdmin());
  if (!actor) return NextResponse.json({ message: "Please sign in." }, { status: 401 });

  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ message: "Notification not found." }, { status: 400 });

  await prisma.notification.updateMany({
    where: {
      userId: actor.id,
      ...(parsed.data.all ? {} : { id: { in: parsed.data.ids || [] } }),
    },
    data: { readAt: new Date() },
  });

  return NextResponse.json({ ok: true });
}
