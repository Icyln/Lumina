import { demoWriteGuard } from "@/lib/demo-mode";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apiUser } from "@/lib/auth";
import { communityWriteAccess, screenCommunityText } from "@/lib/community";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  content: z.string().trim().max(2000),
  title: z.string().trim().max(140).optional().nullable(),
  scriptureReference: z.string().trim().max(80).optional().nullable(),
  visibility: z.enum(["PUBLIC", "FOLLOWERS", "PRIVATE"]).optional(),
});

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await apiUser();
  const demoBlocked = demoWriteGuard(user);
  if (demoBlocked) return demoBlocked;
  if (!user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  const access = communityWriteAccess(user);
  if (!access.allowed) return NextResponse.json({ message: access.message }, { status: access.status });
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ message: "Check your post and try again." }, { status: 400 });
  const { id } = await params;
  const existing = await prisma.communityPost.findFirst({
    where: { id, authorId: user.id, status: { in: ["VISIBLE", "UNDER_REVIEW"] } },
    select: { visibility: true, type: true, title: true, scriptureReference: true, scriptureText: true },
  });
  if (!existing) return NextResponse.json({ message: "Post not found." }, { status: 404 });
  if (existing.type === "DISCUSSION" && !(parsed.data.title || existing.title)?.trim())
    return NextResponse.json({ message: "Discussions need a title." }, { status: 400 });
  const nextReference = parsed.data.scriptureReference?.trim() || null;
  const keepsStoredScripture = Boolean(existing.scriptureText && nextReference === existing.scriptureReference);
  if (parsed.data.content.trim().length < 2 && !keepsStoredScripture)
    return NextResponse.json({ message: "Write something or keep the shared Scripture verse." }, { status: 400 });
  const visibility =
    existing.type === "DISCUSSION" ? ("PUBLIC" as const) : parsed.data.visibility || existing.visibility;
  const screenedStatus = visibility === "PRIVATE" ? ("VISIBLE" as const) : screenCommunityText(parsed.data.content);
  const result = await prisma.communityPost.updateMany({
    where: { id, authorId: user.id, status: { in: ["VISIBLE", "UNDER_REVIEW"] } },
    data: {
      content: parsed.data.content,
      title: parsed.data.title === undefined ? undefined : parsed.data.title?.trim() || null,
      scriptureReference: nextReference,
      ...(nextReference !== existing.scriptureReference ? { scriptureText: null } : {}),
      visibility,
      status: screenedStatus,
      editedAt: new Date(),
    },
  });
  if (result.count && screenedStatus === "UNDER_REVIEW") {
    const queued = await prisma.communityReport.findFirst({
      where: { postId: id, automated: true, status: { in: ["OPEN", "REVIEWING"] } },
      select: { id: true },
    });
    if (!queued)
      await prisma.communityReport.create({
        data: {
          reporterId: user.id,
          postId: id,
          reason: "SPAM",
          automated: true,
          details:
            "Automatically queued after an edit because the post contains several links or an unusually repeated character pattern.",
        },
      });
  }
  return result.count
    ? NextResponse.json({ ok: true })
    : NextResponse.json({ message: "Post not found." }, { status: 404 });
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await apiUser();
  const demoBlocked = demoWriteGuard(user);
  if (demoBlocked) return demoBlocked;
  if (!user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  const { id } = await params;
  const result = await prisma.communityPost.updateMany({
    where: { id, authorId: user.id, status: { in: ["VISIBLE", "UNDER_REVIEW"] } },
    data: { status: "REMOVED" },
  });
  return result.count
    ? NextResponse.json({ ok: true })
    : NextResponse.json({ message: "Post not found." }, { status: 404 });
}
