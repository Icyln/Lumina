import { randomUUID } from "node:crypto";
import sharp from "sharp";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_VIDEO_BYTES = 25 * 1024 * 1024;
const MAX_TOTAL_BYTES = 25 * 1024 * 1024;
const imageFormats = new Set(["jpeg", "png", "webp"]);

export type PreparedCommunityMedia = {
  kind: "IMAGE" | "VIDEO";
  storageName: string;
  contentType: string;
  bytes: Uint8Array<ArrayBuffer>;
  byteSize: number;
  width: number | null;
  height: number | null;
  sortOrder: number;
};

function detectedVideoType(bytes: Buffer) {
  if (bytes.length >= 12 && bytes.subarray(4, 8).toString("ascii") === "ftyp") return "video/mp4";
  if (bytes.length >= 4 && bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) return "video/webm";
  return null;
}

export async function prepareCommunityMedia(files: File[]) {
  if (files.length > 4) throw new Error("Add up to four images, or one video.");
  if (files.reduce((total, file) => total + file.size, 0) > MAX_TOTAL_BYTES) throw new Error("Post media must be 25 MB or smaller in total.");
  const videoFiles = files.filter((file) => file.type.startsWith("video/"));
  if (videoFiles.length && files.length !== 1) throw new Error("A video must be posted by itself.");

  const prepared: PreparedCommunityMedia[] = [];
  for (const [sortOrder, file] of files.entries()) {
    const input = Buffer.from(await file.arrayBuffer());
    const videoType = detectedVideoType(input);
    if (videoType) {
      if (file.size > MAX_VIDEO_BYTES) throw new Error("Videos must be MP4 or WebM and no larger than 25 MB.");
      prepared.push({ kind: "VIDEO", storageName: `${randomUUID()}.${videoType === "video/mp4" ? "mp4" : "webm"}`, contentType: videoType, bytes: Uint8Array.from(input), byteSize: input.length, width: null, height: null, sortOrder });
      continue;
    }
    if (file.size > MAX_IMAGE_BYTES) throw new Error("Each image must be smaller than 5 MB.");
    try {
      const metadata = await sharp(input, { failOn: "error", limitInputPixels: 30_000_000 }).metadata();
      if (!metadata.format || !imageFormats.has(metadata.format)) throw new Error("unsupported");
      const output = await sharp(input, { failOn: "error", limitInputPixels: 30_000_000 }).rotate().resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true }).webp({ quality: 86 }).toBuffer({ resolveWithObject: true });
      prepared.push({ kind: "IMAGE", storageName: `${randomUUID()}.webp`, contentType: "image/webp", bytes: Uint8Array.from(output.data), byteSize: output.data.length, width: output.info.width, height: output.info.height, sortOrder });
    } catch {
      throw new Error("Only genuine JPG, PNG, and WebP images or MP4 and WebM videos are accepted.");
    }
  }
  return prepared;
}
