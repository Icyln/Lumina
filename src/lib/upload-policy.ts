export type UploadPurpose = "COMMUNITY_MEDIA" | "PROFILE_PHOTO" | "RESOURCE_COVER";

export const uploadLimits = {
  communityImage: 5 * 1024 * 1024,
  communityVideo: 25 * 1024 * 1024,
  communityTotal: 25 * 1024 * 1024,
  profilePhoto: 2 * 1024 * 1024,
  resourceCover: 2 * 1024 * 1024,
} as const;

const imageTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const videoTypes = new Set(["video/mp4", "video/webm"]);

export function uploadKind(contentType: string) {
  if (imageTypes.has(contentType)) return "IMAGE" as const;
  if (videoTypes.has(contentType)) return "VIDEO" as const;
  return null;
}

export function validateUploadRequest(input: { purpose: UploadPurpose; contentType: string; byteSize: number }) {
  const { purpose, contentType, byteSize } = input;
  if (!Number.isInteger(byteSize) || byteSize <= 0) return "Choose a non-empty file.";

  if (purpose === "COMMUNITY_MEDIA") {
    const kind = uploadKind(contentType);
    if (!kind) return "Community uploads must be JPG, PNG, WebP, MP4, or WebM.";
    if (kind === "IMAGE" && byteSize > uploadLimits.communityImage) return "Each image must be 5 MB or smaller.";
    if (kind === "VIDEO" && byteSize > uploadLimits.communityVideo) return "Videos must be 25 MB or smaller.";
    return null;
  }

  if (!imageTypes.has(contentType)) return "Images must be JPG, PNG, or WebP.";
  const limit = purpose === "PROFILE_PHOTO" ? uploadLimits.profilePhoto : uploadLimits.resourceCover;
  if (byteSize > limit) return `The image must be ${limit / (1024 * 1024)} MB or smaller.`;
  return null;
}

export function extensionForContentType(contentType: string) {
  return (
    (
      {
        "image/jpeg": "jpg",
        "image/png": "png",
        "image/webp": "webp",
        "video/mp4": "mp4",
        "video/webm": "webm",
      } as Record<string, string>
    )[contentType] || "bin"
  );
}
