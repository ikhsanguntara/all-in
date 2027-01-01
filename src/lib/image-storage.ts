import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import sharp, { type Metadata } from "sharp";
import {
  ALLOWED_IMAGE_FORMATS,
  MAX_IMAGE_DIMENSION_PX,
  MAX_UPLOAD_SIZE_BYTES,
} from "@/lib/constants";
import { getEnv } from "@/lib/env";

export interface SavedImageResult {
  storagePath: string;
  mimeType: string;
  sizeBytes: number;
}

export async function processAndSaveWebpImage(params: {
  inputBuffer: Buffer;
  projectId: string;
  folder: string;
  allowAnySharpFormat?: boolean;
}): Promise<SavedImageResult> {
  const { inputBuffer, projectId, folder, allowAnySharpFormat = false } =
    params;

  if (inputBuffer.byteLength === 0 || inputBuffer.byteLength > MAX_UPLOAD_SIZE_BYTES) {
    throw new Error("Ukuran foto maksimal 5 MB.");
  }

  let imageMetadata: Metadata;
  try {
    imageMetadata = await sharp(inputBuffer).metadata();
  } catch {
    throw new Error("File bukan gambar yang valid.");
  }

  if (
    !allowAnySharpFormat &&
    (!imageMetadata.format ||
      !ALLOWED_IMAGE_FORMATS.includes(
        imageMetadata.format as (typeof ALLOWED_IMAGE_FORMATS)[number]
      ))
  ) {
    throw new Error("Format foto hanya mendukung JPEG, PNG, atau WebP.");
  }

  const outputBuffer = await sharp(inputBuffer)
    .rotate()
    .resize(MAX_IMAGE_DIMENSION_PX, MAX_IMAGE_DIMENSION_PX, {
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 82 })
    .toBuffer();

  const env = getEnv();
  const now = new Date();
  const monthDir = `${now.getUTCFullYear()}-${String(
    now.getUTCMonth() + 1
  ).padStart(2, "0")}`;

  const fileName = `${crypto.randomUUID()}.webp`;
  const relativePath = path.posix.join(
    "projects",
    projectId,
    folder,
    monthDir,
    fileName
  );

  const uploadRoot = path.resolve(env.UPLOAD_DIR);
  const absolutePath = path.resolve(uploadRoot, relativePath);
  if (!absolutePath.startsWith(uploadRoot + path.sep)) {
    throw new Error("Path penyimpanan tidak valid.");
  }

  await fs.mkdir(path.dirname(absolutePath), { recursive: true });
  await fs.writeFile(absolutePath, outputBuffer);

  return {
    storagePath: relativePath,
    mimeType: "image/webp",
    sizeBytes: outputBuffer.byteLength,
  };
}
