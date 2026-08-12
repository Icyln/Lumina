import { z } from "zod";
import { verifyStoredObject } from "@/lib/object-storage";
import { uploadKind, uploadLimits, validateUploadRequest } from "@/lib/upload-policy";

const mediaSchema = z.object({
  storageName: z.string().min(1).max(500),
  contentType: z.string().min(1).max(120),
  byteSize: z.number().int().positive(),
  width: z.number().int().positive().max(20_000).nullable().optional(),
  height: z.number().int().positive().max(20_000).nullable().optional(),
});

export type PreparedCommunityMedia = {
  kind: "IMAGE" | "VIDEO";
  storageName: string;
  contentType: string;
  byteSize: number;
  width: number | null;
  height: number | null;
  sortOrder: number;
};

export async function prepareCommunityMedia(input: unknown, ownerId: string): Promise<PreparedCommunityMedia[]> {
  const parsed = z
    .array(mediaSchema)
    .max(4)
    .safeParse(input ?? []);
  if (!parsed.success) throw new Error("Add up to four images, or one video.");
  const media = parsed.data;
  const total = media.reduce((sum, item) => sum + item.byteSize, 0);
  if (total > uploadLimits.communityTotal) throw new Error("Post media must be 25 MB or smaller in total.");

  const kinds = media.map((item) => uploadKind(item.contentType));
  if (kinds.some((kind) => !kind)) throw new Error("Only JPG, PNG, WebP, MP4, and WebM media are accepted.");
  const videos = kinds.filter((kind) => kind === "VIDEO");
  if (videos.length && media.length !== 1) throw new Error("A video must be posted by itself.");

  const prepared: PreparedCommunityMedia[] = [];
  for (const [sortOrder, item] of media.entries()) {
    const error = validateUploadRequest({
      purpose: "COMMUNITY_MEDIA",
      contentType: item.contentType,
      byteSize: item.byteSize,
    });
    if (error) throw new Error(error);
    if (!item.storageName.startsWith(`community/${ownerId}/`))
      throw new Error("This upload does not belong to the signed-in account.");
    await verifyStoredObject({ objectKey: item.storageName, contentType: item.contentType, byteSize: item.byteSize });
    prepared.push({
      kind: uploadKind(item.contentType)!,
      storageName: item.storageName,
      contentType: item.contentType,
      byteSize: item.byteSize,
      width: item.width ?? null,
      height: item.height ?? null,
      sortOrder,
    });
  }
  return prepared;
}
