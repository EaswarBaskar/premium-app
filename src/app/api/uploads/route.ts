import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { createSupabaseServerClient } from "@/lib/supabase/auth-server";
import { verifyAdminAuth } from "@/lib/admin-auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  getMaxSizeBytes,
  isAllowedMediaMime,
  isAudioMime,
  isValidMediaBytes,
  storeMediaAsset,
} from "@/lib/media-storage";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rateLimit = await checkRateLimit(`uploads:${ip}`, {
    windowMs: 10 * 60 * 1000, // 10 minutes
    max: 25,                  // Max 25 media uploads
  });

  if (!rateLimit.success) {
    return NextResponse.json(
      { error: "Upload rate limit exceeded. Please wait a few minutes." },
      { status: 429, headers: rateLimit.headers }
    );
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data." }, { status: 400, headers: rateLimit.headers });
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Please choose a file to upload." }, { status: 400, headers: rateLimit.headers });
  }

  const normalizedMime = file.type.toLowerCase();

  // Strict MIME type validation (blocks SVG, HTML, executable scripts)
  if (!isAllowedMediaMime(normalizedMime)) {
    return NextResponse.json(
      {
        error:
          "Unsupported file type. Only JPG, PNG, WEBP, GIF images and MP3, WAV, OGG, M4A, WEBM audio are allowed.",
      },
      { status: 400, headers: rateLimit.headers }
    );
  }

  const maxBytes = getMaxSizeBytes(normalizedMime);
  if (file.size > maxBytes) {
    const maxMb = Math.round(maxBytes / (1024 * 1024));
    const kind = isAudioMime(normalizedMime) ? "Audio files" : "Images";
    return NextResponse.json(
      { error: `${kind} must be smaller than ${maxMb} MB.` },
      { status: 400, headers: rateLimit.headers }
    );
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  // Content sniffing verification: check magic byte signatures
  if (!isValidMediaBytes(buffer, normalizedMime)) {
    return NextResponse.json(
      { error: "Corrupted or invalid media file. File content does not match allowed headers." },
      { status: 400, headers: rateLimit.headers }
    );
  }

  let ownerId: string | null = null;
  if (getSupabaseAdmin()) {
    const isAdmin = await verifyAdminAuth(request);
    try {
      const authClient = await createSupabaseServerClient();
      const {
        data: { user },
      } = await authClient.auth.getUser();
      ownerId = user?.id || null;
    } catch {}

    if (!isAdmin && !ownerId) {
      return NextResponse.json(
        { error: "Authentication required to upload media assets." },
        { status: 401, headers: rateLimit.headers }
      );
    }
  }

  try {
    const stored = await storeMediaAsset({
      buffer,
      contentType: normalizedMime,
      originalName: file.name,
      ownerId,
    });

    return NextResponse.json(
      {
        url: stored.url,
        provider: stored.provider,
        mediaType: isAudioMime(normalizedMime) ? "audio" : "image",
      },
      { headers: rateLimit.headers }
    );
  } catch (err) {
    console.error("Media upload failed:", err instanceof Error ? err.message : "Unknown storage error");
    return NextResponse.json({ error: "Media upload failed. Please try again." }, { status: 502, headers: rateLimit.headers });
  }
}
