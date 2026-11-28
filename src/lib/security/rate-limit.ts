const buckets = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(
  key: string,
  limit = 30,
  windowMs = 60_000
): { allowed: boolean; remaining: number; resetAt: number } {
  const now = Date.now();
  const current = buckets.get(key);
  if (!current || now > current.resetAt) {
    const next = { count: 1, resetAt: now + windowMs };
    buckets.set(key, next);
    return { allowed: true, remaining: limit - 1, resetAt: next.resetAt };
  }
  if (current.count >= limit) {
    return { allowed: false, remaining: 0, resetAt: current.resetAt };
  }
  current.count += 1;
  return { allowed: true, remaining: limit - current.count, resetAt: current.resetAt };
}

export const ALLOWED_UPLOAD_MIME_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "text/plain",
]);

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

export function validateDocumentUpload(input: {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
}): { ok: true } | { ok: false; error: string } {
  if (!input.fileName || input.fileName.length > 180) {
    return { ok: false, error: "Invalid file name." };
  }
  if (!ALLOWED_UPLOAD_MIME_TYPES.has(input.mimeType)) {
    return { ok: false, error: "Unsupported file type. Allowed: PDF, JPG, PNG, WEBP." };
  }
  if (input.sizeBytes <= 0 || input.sizeBytes > MAX_UPLOAD_BYTES) {
    return { ok: false, error: "File size must be between 1 byte and 5 MB." };
  }
  return { ok: true };
}
