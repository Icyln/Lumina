"use client";

import { uploadKind, uploadLimits, validateUploadRequest, type UploadPurpose } from "@/lib/upload-policy";

export type UploadedObject = {
  storageName: string;
  contentType: string;
  byteSize: number;
  width: number | null;
  height: number | null;
};

type PreparedUpload = {
  file: File;
  width: number | null;
  height: number | null;
};

function imageMaxEdge(purpose: UploadPurpose) {
  if (purpose === "PROFILE_PHOTO") return 512;
  if (purpose === "RESOURCE_COVER") return 1600;
  return 1920;
}

async function prepareImage(file: File, purpose: UploadPurpose): Promise<PreparedUpload> {
  const sourceError = validateUploadRequest({ purpose, contentType: file.type, byteSize: file.size });
  if (sourceError) throw new Error(sourceError);

  const bitmap = await createImageBitmap(file);
  try {
    const maxEdge = imageMaxEdge(purpose);
    const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("This browser could not prepare the image for upload.");
    context.drawImage(bitmap, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.88));
    if (!blob) throw new Error("This browser could not encode the image for upload.");
    const prepared = new File([blob], "upload.webp", { type: "image/webp" });
    const preparedError = validateUploadRequest({ purpose, contentType: prepared.type, byteSize: prepared.size });
    if (preparedError) throw new Error(preparedError);
    return { file: prepared, width, height };
  } finally {
    bitmap.close();
  }
}

async function prepareUpload(file: File, purpose: UploadPurpose): Promise<PreparedUpload> {
  if (uploadKind(file.type) === "IMAGE" || (purpose !== "COMMUNITY_MEDIA" && file.type.startsWith("image/"))) {
    return prepareImage(file, purpose);
  }
  const validationError = validateUploadRequest({ purpose, contentType: file.type, byteSize: file.size });
  if (validationError) throw new Error(validationError);
  return { file, width: null, height: null };
}

export async function uploadObject(file: File, purpose: UploadPurpose): Promise<UploadedObject> {
  const prepared = await prepareUpload(file, purpose);
  const signed = await fetch("/api/uploads", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ purpose, contentType: prepared.file.type, byteSize: prepared.file.size }),
  });
  const payload = await signed.json().catch(() => ({}));
  if (!signed.ok) throw new Error(payload.message || "Could not prepare the upload.");

  const form = new FormData();
  form.append("file", prepared.file);
  for (const [key, value] of Object.entries(payload.uploadFields || {})) {
    form.append(key, String(value));
  }
  const upload = await fetch(payload.uploadUrl, { method: "POST", body: form });
  const cloudinary = await upload.json().catch(() => ({}));
  if (!upload.ok) {
    throw new Error(cloudinary?.error?.message || "The file could not be uploaded to Cloudinary.");
  }
  if (cloudinary.public_id !== payload.storageName || cloudinary.type !== "authenticated") {
    throw new Error("Cloudinary returned unexpected upload metadata.");
  }

  return {
    storageName: cloudinary.public_id,
    contentType: prepared.file.type,
    byteSize: prepared.file.size,
    width: prepared.width,
    height: prepared.height,
  };
}

export async function uploadCommunityFiles(files: File[]) {
  if (files.length > 4) throw new Error("Choose up to four images.");
  const videos = files.filter((file) => uploadKind(file.type) === "VIDEO");
  if (videos.length > 1 || (videos.length === 1 && files.length > 1)) {
    throw new Error("Choose one video by itself, or up to four images.");
  }

  const uploaded: UploadedObject[] = [];
  let total = 0;
  for (const file of files) {
    const object = await uploadObject(file, "COMMUNITY_MEDIA");
    total += object.byteSize;
    if (total > uploadLimits.communityTotal) throw new Error("Community media must total 25 MB or less.");
    uploaded.push(object);
  }
  return uploaded;
}
