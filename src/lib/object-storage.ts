import { createHash } from "node:crypto";
import { v2 as cloudinary } from "cloudinary";
import { extensionForContentType, uploadKind } from "@/lib/upload-policy";

function storageConfig() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error(
      "Cloudinary is not configured. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET."
    );
  }

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
  });

  return {
    cloudName,
    apiKey,
    apiSecret,
  };
}


function resourceTypeFor(contentType: string) {
  return uploadKind(contentType) === "VIDEO"
    ? "video"
    : "image";
}


function cloudinarySignature(
  params: Record<string, string | number>,
  apiSecret: string
) {
  const canonical = Object.entries(params)
    .filter(([, value]) => value !== "" && value !== undefined)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${value}`)
    .join("&");

  return createHash("sha1")
    .update(`${canonical}${apiSecret}`)
    .digest("hex");
}


export async function createObjectUploadAuthorization(
  objectKey: string,
  contentType: string
) {
  const config = storageConfig();

  const timestamp = Math.floor(Date.now() / 1000);

  const resourceType = resourceTypeFor(contentType);


  const params = {
    folder: objectKey.split("/").slice(0, -1).join("/"),
    public_id: objectKey.split("/").pop()!,
    overwrite: "false",
    timestamp,
    type: "authenticated",
  };


  const signature = cloudinarySignature(
    params,
    config.apiSecret
  );


  return {
    uploadUrl:
      `https://api.cloudinary.com/v1_1/${config.cloudName}/${resourceType}/upload`,

    uploadFields: {
      api_key: config.apiKey,
      timestamp: String(timestamp),
      folder: params.folder,
      public_id: params.public_id,
      overwrite: "false",
      type: "authenticated",
      signature,
    },
  };
}



export async function createObjectDownloadUrl(
  objectKey: string,
  contentType: string
) {

  storageConfig();


  return cloudinary.url(objectKey, {
    secure: true,
    type: "authenticated",
    resource_type: resourceTypeFor(contentType),
    sign_url: true,
    transformation: [
      {
        quality: "auto",
        fetch_format: "auto",
      },
    ],
  });
}



export async function verifyStoredObject(input: {
  objectKey: string;
  contentType: string;
  byteSize: number;
}) {

  const config = storageConfig();

  const resourceType = resourceTypeFor(
    input.contentType
  );


  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${config.cloudName}/resources/${resourceType}/authenticated/${encodeURIComponent(input.objectKey)}`,
    {
      headers: {
        Authorization:
          "Basic " +
          Buffer.from(
            `${config.apiKey}:${config.apiSecret}`
          ).toString("base64"),
      },
      cache: "no-store",
    }
  );


  if (!response.ok) {
    throw new Error(
      "Uploaded media was not found in Cloudinary."
    );
  }


  const asset = await response.json();


  if (
    asset.public_id !== input.objectKey ||
    asset.type !== "authenticated"
  ) {
    throw new Error(
      "Cloudinary metadata validation failed."
    );
  }
}



export async function deleteStoredObject(
  objectKey: string | null | undefined,
  contentType: string | null | undefined
) {

  if (!objectKey || !contentType) return;


  const config = storageConfig();


  await cloudinary.uploader.destroy(
    objectKey,
    {
      type: "authenticated",
      resource_type: resourceTypeFor(contentType),
    }
  );
}