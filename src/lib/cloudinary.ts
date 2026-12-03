import { v2 as cloudinary, type UploadApiResponse } from "cloudinary";

const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
const apiKey = process.env.CLOUDINARY_API_KEY;
const apiSecret = process.env.CLOUDINARY_API_SECRET;
const defaultFolder = process.env.CLOUDINARY_UPLOAD_FOLDER || "nila";

let configured = false;

function ensureCloudinaryConfigured() {
  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error(
      "Cloudinary environment variables are missing. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET."
    );
  }

  if (!configured) {
    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
      secure: true,
    });
    configured = true;
  }
}

export function isCloudinaryConfigured(): boolean {
  return Boolean(cloudName && apiKey && apiSecret);
}

export type UploadedCloudinaryImage = {
  url: string;
  publicId: string;
  width: number;
  height: number;
  format: string;
};

export async function uploadImageBuffer(
  buffer: Buffer,
  options?: {
    folder?: string;
    publicId?: string;
  }
): Promise<UploadedCloudinaryImage> {
  ensureCloudinaryConfigured();

  const targetFolder = options?.folder
    ? `${defaultFolder}/${options.folder.replace(/^\/+|\/+$/g, "")}`
    : defaultFolder;

  const result = await new Promise<UploadApiResponse>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: targetFolder,
        public_id: options?.publicId,
        resource_type: "image",
        transformation: [{ quality: "auto", fetch_format: "auto" }],
      },
      (error, uploadResult) => {
        if (error || !uploadResult) {
          reject(error ?? new Error("Cloudinary upload failed."));
          return;
        }
        resolve(uploadResult);
      }
    );

    stream.end(buffer);
  });

  return {
    url: result.secure_url,
    publicId: result.public_id,
    width: result.width,
    height: result.height,
    format: result.format,
  };
}

export async function deleteCloudinaryImage(publicId: string): Promise<void> {
  if (!publicId || !isCloudinaryConfigured()) {
    return;
  }

  ensureCloudinaryConfigured();
  await cloudinary.uploader.destroy(publicId, { resource_type: "image" });
}

export function getOptimizedCloudinaryUrl(
  url: string,
  options?: { width?: number; height?: number }
): string {
  if (!url || !url.includes("res.cloudinary.com") || !url.includes("/upload/")) {
    return url;
  }

  const transforms = ["f_auto", "q_auto"];
  if (options?.width) transforms.push(`w_${options.width}`);
  if (options?.height) transforms.push(`h_${options.height}`);
  if (options?.width || options?.height) transforms.push("c_limit");

  return url.replace("/upload/", `/upload/${transforms.join(",")}/`);
}
