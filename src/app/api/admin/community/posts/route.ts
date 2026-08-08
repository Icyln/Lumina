import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apiAdmin } from "@/lib/auth";
import { prepareCommunityMedia } from "@/lib/community-media";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  type: z.enum(["ANNOUNCEMENT", "NOTICE", "INSIGHT", "POLL"]),
  title: z.string().trim().min(3).max(140),
  content: z.string().trim().min(2).max(3000),
  scriptureReference: z.string().trim().max(80).optional(),
  isPinned: z.boolean().default(false),
  commentsLocked: z.boolean().default(false),
  notifyUsers: z.boolean().default(false),
  pollOptions: z.array(z.string().trim().min(1).max(120)).max(6).optional(),
  pollEndsAt: z.string().datetime().optional().nullable(),
}).superRefine((value, context) => {
  if (value.type === "POLL" && (!value.pollOptions || value.pollOptions.length < 2)) {
    context.addIssue({ code: "custom", message: "Polls require at least two options." });
  }
});

function checked(value: FormDataEntryValue | null) {
  return value === "true" || value === "on";
}

export async function POST(request: NextRequest) {
  const admin = await apiAdmin();
  if (!admin) return NextResponse.json({ message: "Administrator access required." }, { status: 403 });

  const length = Number(request.headers.get("content-length") || 0);
  if (length > 7 * 1024 * 1024) return NextResponse.json({ message: "The official post image must be smaller than 5 MB." }, { status: 413 });

  try {
    const form = await request.formData();
    const pollOptions = form.getAll("pollOption").map((item) => String(item).trim()).filter(Boolean);
    const pollEndsAtValue = String(form.get("pollEndsAt") || "").trim();
    const parsed = schema.safeParse({
      type: form.get("type"),
      title: form.get("title"),
      content: form.get("content"),
      scriptureReference: form.get("scriptureReference") || undefined,
      isPinned: checked(form.get("isPinned")),
      commentsLocked: checked(form.get("commentsLocked")),
      notifyUsers: checked(form.get("notifyUsers")),
      pollOptions: pollOptions.length ? pollOptions : undefined,
      pollEndsAt: pollEndsAtValue ? new Date(pollEndsAtValue).toISOString() : null,
    });
    if (!parsed.success) return NextResponse.json({ message: parsed.error.issues[0]?.message || "Check the Community post." }, { status: 400 });

    const files = form.getAll("media").filter((item): item is File => item instanceof File && item.size > 0);
    if (files.length > 1) return NextResponse.json({ message: "Official posts can include one image." }, { status: 400 });
    const media = await prepareCommunityMedia(files);
    if (media.some((item) => item.kind !== "IMAGE")) return NextResponse.json({ message: "Official posts currently support images only." }, { status: 400 });

    const data = parsed.data;
    const now = new Date();
    const post = await prisma.$transaction(async (tx) => {
      const created = await tx.communityPost.create({
        data: {
          authorId: admin.id,
          type: data.type,
          title: data.title,
          content: data.content,
          scriptureReference: data.scriptureReference || null,
          visibility: "PUBLIC",
          status: "VISIBLE",
          isPinned: data.isPinned,
          commentsLocked: data.commentsLocked,
          publishedAt: now,
          media: { create: media },
        },
      });

      if (data.type === "POLL") {
        await tx.communityPoll.create({
          data: {
            postId: created.id,
            endsAt: data.pollEndsAt ? new Date(data.pollEndsAt) : null,
            options: { create: data.pollOptions!.map((label, sortOrder) => ({ label, sortOrder })) },
          },
        });
      }

      if (data.notifyUsers) {
        const users = await tx.user.findMany({ where: { role: "USER", isActive: true }, select: { id: true } });
        if (users.length) {
          await tx.notification.createMany({
            data: users.map((user) => ({
              userId: user.id,
              type: "COMMUNITY_ANNOUNCEMENT" as const,
              title: data.title,
              message: data.content.slice(0, 180),
              href: `/community/posts/${created.id}`,
            })),
          });
        }
      }
      return created;
    });

    return NextResponse.json({ post });
  } catch (error) {
    return NextResponse.json({ message: error instanceof Error ? error.message : "The Community post could not be published." }, { status: 415 });
  }
}
