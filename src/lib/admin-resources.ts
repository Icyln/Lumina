import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { isAllowedResourceHost, isAllowedThumbnailHost, safeExternalUrl, slugify } from "@/lib/resources";
import { verifyStoredObject } from "@/lib/object-storage";
import { validateUploadRequest } from "@/lib/upload-policy";

const resourceSchema = z.object({
  title: z.string().trim().min(3).max(140),
  creator: z.string().trim().min(2).max(120),
  type: z.enum(["BOOK", "VIDEO", "PODCAST", "ARTICLE"]),
  source: z.enum(["BIBLEPROJECT", "GLORY_TO_GOD"]),
  description: z.string().trim().min(20).max(2000),
  topic: z.string().trim().min(2).max(60),
  difficulty: z.enum(["ALL_LEVELS", "BEGINNER", "INTERMEDIATE", "ADVANCED"]),
  externalUrl: z.string().trim().max(1000),
  sourcePageUrl: z.string().trim().max(1000).optional(),
  thumbnailUrl: z.string().trim().max(1600).optional(),
  seriesTitle: z.string().trim().max(140).optional(),
  sequenceNumber: z.number().int().min(1).max(999).nullable(),
  durationMinutes: z.number().int().min(1).max(2000).nullable(),
  readingMinutes: z.number().int().min(1).max(1000).nullable(),
  pageCount: z.number().int().min(1).max(10000).nullable(),
  featured: z.boolean(),
  sortOrder: z.number().int().min(0).max(9999),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]),
  copyrightStatus: z.enum(["OWNED_OR_LICENSED", "PUBLIC_DOMAIN", "EXTERNAL_LINK_ONLY"]),
  copyrightNote: z.string().trim().max(500).optional(),
  removeCover: z.boolean(),
});

export type ResourceCoverUpload = {
  coverStorageName: string;
  coverContentType: string;
  coverByteSize: number;
};

export async function parseResourceForm(form: FormData) {
  const optionalNumber = (name: string) => {
    const value = String(form.get(name) || "").trim();
    return value ? Number(value) : null;
  };
  const parsed = resourceSchema.safeParse({
    title: form.get("title"),
    creator: form.get("creator"),
    type: form.get("type"),
    source: form.get("source"),
    description: form.get("description"),
    topic: form.get("topic"),
    difficulty: form.get("difficulty"),
    externalUrl: form.get("externalUrl"),
    sourcePageUrl: String(form.get("sourcePageUrl") || ""),
    thumbnailUrl: String(form.get("thumbnailUrl") || ""),
    seriesTitle: String(form.get("seriesTitle") || ""),
    sequenceNumber: optionalNumber("sequenceNumber"),
    durationMinutes: optionalNumber("durationMinutes"),
    readingMinutes: optionalNumber("readingMinutes"),
    pageCount: optionalNumber("pageCount"),
    featured: form.get("featured") === "true",
    sortOrder: Number(form.get("sortOrder") || 0),
    status: form.get("status"),
    copyrightStatus: form.get("copyrightStatus"),
    copyrightNote: String(form.get("copyrightNote") || ""),
    removeCover: form.get("removeCover") === "true",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message || "Check the resource details." } as const;

  const externalUrl = safeExternalUrl(parsed.data.externalUrl);
  if (!externalUrl) return { error: "Use a safe public HTTP or HTTPS official-source URL." } as const;
  if (!isAllowedResourceHost(externalUrl, parsed.data.source))
    return {
      error:
        parsed.data.source === "BIBLEPROJECT"
          ? "BibleProject videos, podcasts, and articles must link to bibleproject.com."
          : "Books must use an official glorytogod.org PDF link.",
    } as const;
  if (parsed.data.type === "BOOK" && parsed.data.source !== "GLORY_TO_GOD")
    return { error: "PDF books in Discover must come from Glory to God Ministries." } as const;
  if (parsed.data.type !== "BOOK" && parsed.data.source !== "BIBLEPROJECT")
    return { error: "Videos, podcasts, and articles in Discover must come from BibleProject." } as const;
  const sourcePageUrl = parsed.data.sourcePageUrl ? safeExternalUrl(parsed.data.sourcePageUrl) : null;
  if (parsed.data.sourcePageUrl && (!sourcePageUrl || !isAllowedResourceHost(sourcePageUrl, parsed.data.source)))
    return { error: "Use an official source-page URL from the selected provider." } as const;
  const thumbnailUrl = parsed.data.thumbnailUrl ? safeExternalUrl(parsed.data.thumbnailUrl) : null;
  if (parsed.data.thumbnailUrl && (!thumbnailUrl || !isAllowedThumbnailHost(thumbnailUrl, parsed.data.source)))
    return { error: "Use an approved official thumbnail URL for the selected provider." } as const;

  const storageName = String(form.get("coverStorageName") || "").trim();
  const contentType = String(form.get("coverContentType") || "").trim();
  const byteSize = Number(form.get("coverByteSize") || 0);
  let cover: ResourceCoverUpload | undefined;
  if (storageName || contentType || byteSize) {
    if (!storageName || !contentType || !byteSize)
      return { error: "The cover upload metadata is incomplete." } as const;
    const validationError = validateUploadRequest({ purpose: "RESOURCE_COVER", contentType, byteSize });
    if (validationError) return { error: validationError } as const;
    cover = { coverStorageName: storageName, coverContentType: contentType, coverByteSize: byteSize };
  }

  return {
    data: {
      ...parsed.data,
      externalUrl,
      sourcePageUrl,
      thumbnailUrl,
      seriesTitle: parsed.data.seriesTitle || null,
      copyrightNote: parsed.data.copyrightNote || null,
    },
    cover,
  } as const;
}

export async function verifyResourceCover(cover: ResourceCoverUpload | undefined, actorId: string) {
  if (!cover) return;
  if (!cover.coverStorageName.startsWith(`resource-covers/${actorId}/`))
    throw new Error("This cover upload does not belong to the signed-in account.");
  await verifyStoredObject({
    objectKey: cover.coverStorageName,
    contentType: cover.coverContentType,
    byteSize: cover.coverByteSize,
  });
}

export async function uniqueResourceSlug(title: string) {
  const base = slugify(title);
  let slug = base;
  let index = 2;
  while (await prisma.christianResource.findUnique({ where: { slug }, select: { id: true } }))
    slug = `${base}-${index++}`;
  return slug;
}
