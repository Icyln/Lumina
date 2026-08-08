import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apiUser } from "@/lib/auth";
import { communityWriteAccess, screenCommunityText } from "@/lib/community";
import { prepareCommunityMedia } from "@/lib/community-media";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";

const schema = z.object({
  content: z.string().trim().min(2).max(2000),
  title: z.string().trim().max(140).optional(),
  scriptureReference: z.string().trim().max(80).optional(),
  type: z.enum(["REFLECTION", "PRAYER", "DISCUSSION"]),
  visibility: z.enum(["PUBLIC", "FOLLOWERS", "PRIVATE"]),
  forumCategoryId: z.string().trim().optional(),
}).superRefine((value, context) => {
  if (value.type === "DISCUSSION" && (!value.title || !value.forumCategoryId)) context.addIssue({ code: "custom", message: "Discussions require a title and category." });
  if (value.type === "DISCUSSION" && value.visibility !== "PUBLIC") context.addIssue({ code: "custom", message: "Forum discussions are public." });
});

export async function POST(request: NextRequest) {
  const user = await apiUser();
  if (!user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  const access = communityWriteAccess(user);
  if (!access.allowed) return NextResponse.json({ message: access.message }, { status: access.status });
  if (!rateLimit(`community:post:${user.id}`, 3, 10 * 60_000).allowed) return NextResponse.json({ message: "Please pause before sharing another post." }, { status: 429 });
  const length = Number(request.headers.get("content-length") || 0);
  if (length > 27 * 1024 * 1024) return NextResponse.json({ message: "The post and its media must be smaller than 25 MB." }, { status: 413 });

  try {
    const form = await request.formData();
    const parsed = schema.safeParse({ content: form.get("content"), title: form.get("title") || undefined, scriptureReference: form.get("scriptureReference") || undefined, type: form.get("type"), visibility: form.get("visibility"), forumCategoryId: form.get("forumCategoryId") || undefined });
    if (!parsed.success) return NextResponse.json({ message: "Write at least two characters and choose a valid post type and visibility." }, { status: 400 });
    const files = form.getAll("media").filter((item): item is File => item instanceof File && item.size > 0);
    const media = await prepareCommunityMedia(files);
    if (parsed.data.type === "DISCUSSION" && !await prisma.communityForumCategory.findFirst({ where: { id: parsed.data.forumCategoryId, isActive: true }, select: { id: true } })) return NextResponse.json({ message: "Choose an active discussion category." }, { status: 400 });
    const status = parsed.data.visibility === "PRIVATE" ? "VISIBLE" as const : screenCommunityText(parsed.data.content);
    const post = await prisma.$transaction(async (tx) => {
      const created = await tx.communityPost.create({ data: { authorId: user.id, title: parsed.data.title || null, content: parsed.data.content, scriptureReference: parsed.data.scriptureReference || null, type: parsed.data.type, visibility: parsed.data.visibility, forumCategoryId: parsed.data.type === "DISCUSSION" ? parsed.data.forumCategoryId : null, status, publishedAt: status === "VISIBLE" ? new Date() : null, media: { create: media } } });
      if (status === "UNDER_REVIEW") await tx.communityReport.create({ data: { reporterId: user.id, postId: created.id, reason: "SPAM", automated: true, details: "Automatically queued because the post contains several links or an unusually repeated character pattern." } });
      return created;
    });
    return NextResponse.json({ post, underReview: status === "UNDER_REVIEW" });
  } catch (error) {
    return NextResponse.json({ message: error instanceof Error ? error.message : "The post could not be created." }, { status: 415 });
  }
}
