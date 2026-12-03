import crypto from "crypto";
import { getSupabaseAdmin } from "@/lib/supabase/server";

export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

export const ALLOWED_AUDIO_MIME_TYPES = new Set([
  "audio/mpeg",
  "audio/mp3",
  "audio/wav",
  "audio/wave",
  "audio/x-wav",
  "audio/ogg",
  "audio/mp4",
  "audio/x-m4a",
  "audio/webm",
]);

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "audio/mpeg": "mp3",
  "audio/mp3": "mp3",
  "audio/wav": "wav",
  "audio/wave": "wav",
  "audio/x-wav": "wav",
  "audio/ogg": "ogg",
  "audio/mp4": "m4a",
  "audio/x-m4a": "m4a",
  "audio/webm": "webm",
};

export function isAllowedMediaMime(mimeType: string): boolean {
  return ALLOWED_IMAGE_MIME_TYPES.has(mimeType) || ALLOWED_AUDIO_MIME_TYPES.has(mimeType);
}

export function isAudioMime(mimeType: string): boolean {
  return ALLOWED_AUDIO_MIME_TYPES.has(mimeType);
}

export function getMaxSizeBytes(mimeType: string): number {
  return isAudioMime(mimeType) ? 15 * 1024 * 1024 : 8 * 1024 * 1024;
}

export function isValidMediaBytes(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 12) return false;

  // Images
  if (mimeType === "image/jpeg") {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === "image/png") {
    return buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
  }
  if (mimeType === "image/gif") {
    return buffer[0] === 0x47 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x38;
  }
  if (mimeType === "image/webp") {
    return (
      buffer[0] === 0x52 &&
      buffer[1] === 0x49 &&
      buffer[2] === 0x46 &&
      buffer[3] === 0x46 &&
      buffer[8] === 0x57 &&
      buffer[9] === 0x45 &&
      buffer[10] === 0x42 &&
      buffer[11] === 0x50
    );
  }

  // Audio
  if (mimeType === "audio/mpeg" || mimeType === "audio/mp3") {
    const isId3 = buffer[0] === 0x49 && buffer[1] === 0x44 && buffer[2] === 0x33; // ID3
    const isMpegFrame = buffer[0] === 0xff && (buffer[1] & 0xe0) === 0xe0;
    return isId3 || isMpegFrame;
  }
  if (mimeType === "audio/wav" || mimeType === "audio/wave" || mimeType === "audio/x-wav") {
    return (
      buffer[0] === 0x52 &&
      buffer[1] === 0x49 &&
      buffer[2] === 0x46 &&
      buffer[3] === 0x46 &&
      buffer[8] === 0x57 &&
      buffer[9] === 0x41 &&
      buffer[10] === 0x56 &&
      buffer[11] === 0x45
    );
  }
  if (mimeType === "audio/ogg") {
    return buffer[0] === 0x4f && buffer[1] === 0x67 && buffer[2] === 0x67 && buffer[3] === 0x53;
  }
  if (mimeType === "audio/mp4" || mimeType === "audio/x-m4a") {
    return buffer[4] === 0x66 && buffer[5] === 0x74 && buffer[6] === 0x79 && buffer[7] === 0x70;
  }
  if (mimeType === "audio/webm") {
    return buffer[0] === 0x1a && buffer[1] === 0x45 && buffer[2] === 0xdf && buffer[3] === 0xa3;
  }

  return false;
}

export function buildMediaObjectKey(ownerPrefix: string, originalName: string, mimeType: string): string {
  const folder = isAudioMime(mimeType) ? "audio" : "images";
  const ext = MIME_TO_EXT[mimeType] || "bin";
  const sanitizedBaseName = originalName
    .replace(/\.[^/.]+$/, "")
    .replace(/[^a-zA-Z0-9_-]/g, "_")
    .slice(0, 32) || "asset";
  const safeOwner = ownerPrefix.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 48) || "guest";
  return `${safeOwner}/${folder}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}-${sanitizedBaseName}.${ext}`;
}

function hmacSha256(key: Buffer | string, data: string): Buffer {
  return crypto.createHmac("sha256", key).update(data, "utf8").digest();
}

function sha256Hex(data: Buffer | string): string {
  return crypto.createHash("sha256").update(data).digest("hex");
}

function getR2Config() {
  const accountId = process.env.R2_ACCOUNT_ID?.trim();
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim();
  const bucket = process.env.R2_BUCKET_NAME?.trim();
  const publicUrl = (process.env.R2_PUBLIC_URL || process.env.MEDIA_CDN_URL)?.trim().replace(/\/+$/, "");

  if (!accountId || !accessKeyId || !secretAccessKey || !bucket) {
    return null;
  }

  return { accountId, accessKeyId, secretAccessKey, bucket, publicUrl };
}

async function uploadToR2(key: string, buffer: Buffer, contentType: string): Promise<string | null> {
  const r2 = getR2Config();
  if (!r2) return null;

  const host = `${r2.accountId}.r2.cloudflarestorage.com`;
  const encodedKey = key.split("/").map(encodeURIComponent).join("/");
  const canonicalUri = `/${r2.bucket}/${encodedKey}`;
  const endpoint = `https://${host}${canonicalUri}`;

  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const dateStamp = amzDate.slice(0, 8);
  const region = "auto";
  const service = "s3";
  const payloadHash = sha256Hex(buffer);

  const canonicalHeaders =
    `cache-control:public, max-age=31536000, immutable\n` +
    `content-type:${contentType}\n` +
    `host:${host}\n` +
    `x-amz-content-sha256:${payloadHash}\n` +
    `x-amz-date:${amzDate}\n`;

  const signedHeaders = "cache-control;content-type;host;x-amz-content-sha256;x-amz-date";
  const canonicalRequest = [
    "PUT",
    canonicalUri,
    "",
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join("\n");

  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join("\n");

  const kDate = hmacSha256(`AWS4${r2.secretAccessKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, region);
  const kService = hmacSha256(kRegion, service);
  const kSigning = hmacSha256(kService, "aws4_request");
  const signature = crypto.createHmac("sha256", kSigning).update(stringToSign, "utf8").digest("hex");

  const authorization =
    `AWS4-HMAC-SHA256 Credential=${r2.accessKeyId}/${credentialScope}, ` +
    `SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const res = await fetch(endpoint, {
    method: "PUT",
    headers: {
      "Cache-Control": "public, max-age=31536000, immutable",
      "Content-Type": contentType,
      "x-amz-content-sha256": payloadHash,
      "x-amz-date": amzDate,
      Authorization: authorization,
    },
    body: new Uint8Array(buffer),
  });

  if (!res.ok) {
    return null;
  }

  if (r2.publicUrl) {
    return `${r2.publicUrl}/${encodedKey}`;
  }
  return endpoint;
}

export type StoredMediaResult = {
  url: string;
  provider: "r2" | "supabase" | "data-url";
  key?: string;
};

export async function storeMediaAsset(params: {
  buffer: Buffer;
  contentType: string;
  originalName: string;
  ownerId?: string | null;
}): Promise<StoredMediaResult> {
  const { buffer, contentType, originalName, ownerId } = params;
  const key = buildMediaObjectKey(ownerId || "guest", originalName, contentType);

  // 1. Prefer Cloudflare R2 + CDN when configured
  const r2Url = await uploadToR2(key, buffer, contentType);
  if (r2Url) {
    return { url: r2Url, provider: "r2", key };
  }

  // 2. Fall back to Supabase Storage (with optional CDN domain rewrite)
  const supabase = getSupabaseAdmin();
  if (supabase && ownerId) {
    const { error } = await supabase.storage
      .from("invitation-assets")
      .upload(key, buffer, {
        contentType,
        cacheControl: "31536000",
        upsert: false,
      });

    if (!error) {
      const cdnBase = process.env.MEDIA_CDN_URL?.trim().replace(/\/+$/, "");
      if (cdnBase) {
        return { url: `${cdnBase}/${key}`, provider: "supabase", key };
      }
      const { data } = supabase.storage.from("invitation-assets").getPublicUrl(key);
      return { url: data.publicUrl, provider: "supabase", key };
    }
  }

  // 3. Only allow data-url fallback in local demo mode (when neither R2 nor Supabase is configured)
  const r2Configured = Boolean(getR2Config());
  if (r2Configured || supabase) {
    throw new Error("Media storage upload failed. Please try again.");
  }

  const dataUrl = `data:${contentType};base64,${buffer.toString("base64")}`;
  return { url: dataUrl, provider: "data-url" };
}
