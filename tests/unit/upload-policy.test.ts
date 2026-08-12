import { describe, expect, it } from "vitest";
import { uploadLimits, validateUploadRequest } from "@/lib/upload-policy";

describe("upload policy", () => {
  it("accepts a community image within the limit", () => {
    expect(validateUploadRequest({ purpose: "COMMUNITY_MEDIA", contentType: "image/webp", byteSize: 1024 })).toBeNull();
  });

  it("accepts a community video within the limit", () => {
    expect(
      validateUploadRequest({
        purpose: "COMMUNITY_MEDIA",
        contentType: "video/mp4",
        byteSize: uploadLimits.communityVideo,
      }),
    ).toBeNull();
  });

  it("rejects oversized community images", () => {
    expect(
      validateUploadRequest({
        purpose: "COMMUNITY_MEDIA",
        contentType: "image/jpeg",
        byteSize: uploadLimits.communityImage + 1,
      }),
    ).toContain("5 MB");
  });

  it("rejects oversized profile photos", () => {
    expect(
      validateUploadRequest({
        purpose: "PROFILE_PHOTO",
        contentType: "image/png",
        byteSize: uploadLimits.profilePhoto + 1,
      }),
    ).toContain("2 MB");
  });

  it("rejects unsupported executable content", () => {
    expect(
      validateUploadRequest({ purpose: "COMMUNITY_MEDIA", contentType: "application/javascript", byteSize: 100 }),
    ).toContain("must be");
  });
});
