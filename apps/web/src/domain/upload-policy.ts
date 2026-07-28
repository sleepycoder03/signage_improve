const allowedImageTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const maxImageSize = 16_000_000;

interface UploadCandidate {
  type: string;
  size: number;
}

export type UploadValidationResult =
  | { ok: true }
  | { ok: false; message: string };

export function validateImageFile(file: UploadCandidate): UploadValidationResult {
  if (!allowedImageTypes.has(file.type)) {
    return { ok: false, message: "仅支持 JPG、PNG 或 WebP 图片" };
  }
  if (file.size > maxImageSize) {
    return { ok: false, message: "图片大小不能超过 16 MB" };
  }
  return { ok: true };
}
