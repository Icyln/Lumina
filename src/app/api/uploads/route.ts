import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { currentActor } from "@/lib/auth";
import { communityWriteAccess } from "@/lib/community";
import { demoWriteGuard } from "@/lib/demo-mode";
import { createObjectUploadAuthorization } from "@/lib/object-storage";
import { rateLimit } from "@/lib/rate-limit";
import { validateUploadRequest } from "@/lib/upload-policy";

const schema = z.object({
  purpose: z.enum(["COMMUNITY_MEDIA", "PROFILE_PHOTO", "RESOURCE_COVER"]),
  contentType: z.string().min(1).max(120),
  byteSize: z.number().int().positive(),
});

export async function POST(request: NextRequest) {
  const actor = await currentActor();
  if (!actor?.isActive) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  const demoBlocked = demoWriteGuard(actor);
  if (demoBlocked) return demoBlocked;

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "Choose a valid file before uploading." }, { status: 400 });

  const validationError = validateUploadRequest(parsed.data);
  if (validationError) return NextResponse.json({ message: validationError }, { status: 400 });

  if (!(await rateLimit(`upload-sign:${actor.id}`, 12, 10 * 60_000)).allowed) {
    return NextResponse.json({ message: "Please wait before starting more uploads." }, { status: 429 });
  }

  if (parsed.data.purpose === "COMMUNITY_MEDIA" && actor.role === "USER") {
    const access = communityWriteAccess(actor);
    if (!access.allowed) return NextResponse.json({ message: access.message }, { status: access.status });
  }

  if (parsed.data.purpose === "PROFILE_PHOTO" && actor.role !== "USER") {
    return NextResponse.json({ message: "Profile uploads are available to user accounts only." }, { status: 403 });
  }
  if (parsed.data.purpose === "RESOURCE_COVER" && actor.role !== "ADMIN" && actor.contributorStatus !== "APPROVED") {
    return NextResponse.json({ message: "Contributor permission is required for resource uploads." }, { status: 403 });
  }

  const scope =
    parsed.data.purpose === "COMMUNITY_MEDIA"
      ? "community"
      : parsed.data.purpose === "PROFILE_PHOTO"
        ? "profile"
        : "resource-covers";
  const storageName = `${scope}/${actor.id}/${randomUUID()}`;

  try {
    const authorization = await createObjectUploadAuthorization(storageName, parsed.data.contentType);
    return NextResponse.json({ ...authorization, storageName });
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "Media storage is unavailable." },
      { status: 503 },
    );
  }
}
