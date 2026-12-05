import { createHmac } from "crypto";
import { getSupabaseAdmin } from "@/lib/supabase/server";

interface RateLimitRecord {
  count: number;
  resetAt: number;
}

const localRateLimitMap = new Map<string, RateLimitRecord>();

if (typeof setInterval !== "undefined") {
  setInterval(() => {
    const now = Date.now();
    for (const [key, record] of localRateLimitMap.entries()) {
      if (record.resetAt <= now) localRateLimitMap.delete(key);
    }
  }, 2 * 60 * 1000).unref?.();
}

export interface RateLimitOptions {
  windowMs?: number;
  max?: number;
}

export interface RateLimitResult {
  success: boolean;
  limit: number;
  remaining: number;
  reset: number;
  headers: Record<string, string>;
}

const IPV4_RE = /^(?:\d{1,3}\.){3}\d{1,3}$/;
const IPV6_RE = /^[0-9a-fA-F:]+$/;

function isValidIp(candidate: string): boolean {
  const trimmed = candidate.trim();
  if (!trimmed || trimmed.length > 45) return false;
  if (IPV4_RE.test(trimmed)) {
    return trimmed.split(".").every((octet) => {
      const n = Number(octet);
      return n >= 0 && n <= 255;
    });
  }
  return trimmed.includes(":") && IPV6_RE.test(trimmed);
}

/** Uses platform-set IP headers only when the deployment indicates it trusts that proxy. */
export function getClientIp(request: Request): string {
  const trustVercelHeader = process.env.VERCEL === "1" || process.env.NODE_ENV !== "production";
  if (trustVercelHeader) {
    const vercelForwarded = request.headers.get("x-vercel-forwarded-for");
    const first = vercelForwarded?.split(",")[0]?.trim();
    if (first && isValidIp(first)) return first;
  }

  if (process.env.TRUST_PROXY_IP_HEADERS === "true" || process.env.NODE_ENV !== "production") {
    const forwardedIp = request.headers.get("cf-connecting-ip")?.trim() ||
      request.headers.get("x-real-ip")?.trim();
    if (forwardedIp && isValidIp(forwardedIp)) return forwardedIp;
    const forwarded = request.headers.get("x-forwarded-for");
    const parts = forwarded?.split(",").map((part) => part.trim()).filter(isValidIp) || [];
    if (parts.length) return parts[parts.length - 1];
  }

  return "unknown-client";
}

function result(success: boolean, limit: number, remaining: number, resetAt: number): RateLimitResult {
  const resetSeconds = Math.max(1, Math.ceil((resetAt - Date.now()) / 1000));
  const headers: Record<string, string> = {
    "X-RateLimit-Limit": String(limit),
    "X-RateLimit-Remaining": String(Math.max(0, remaining)),
    "X-RateLimit-Reset": String(resetSeconds),
  };
  if (!success) headers["Retry-After"] = String(resetSeconds);
  return { success, limit, remaining: Math.max(0, remaining), reset: resetAt, headers };
}

function checkLocalRateLimit(key: string, windowMs: number, max: number): RateLimitResult {
  const now = Date.now();
  const record = localRateLimitMap.get(key);
  if (!record || record.resetAt <= now) {
    const resetAt = now + windowMs;
    localRateLimitMap.set(key, { count: 1, resetAt });
    return result(true, max, max - 1, resetAt);
  }
  record.count += 1;
  return result(record.count <= max, max, max - record.count, record.resetAt);
}

/**
 * Production limits are atomic and shared through Supabase. Local development
 * keeps an in-memory limiter so the app can run without production credentials.
 */
export async function checkRateLimit(key: string, options: RateLimitOptions = {}): Promise<RateLimitResult> {
  const windowMs = Math.max(1000, Math.floor(options.windowMs ?? 60_000));
  const max = Math.max(1, Math.floor(options.max ?? 20));

  if (process.env.NODE_ENV !== "production") {
    return checkLocalRateLimit(key, windowMs, max);
  }

  try {
    const supabase = getSupabaseAdmin();
    const secret = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || "";
    const opaqueKey = createHmac("sha256", secret).update(key).digest("hex");
    const { data, error } = await supabase.rpc("consume_api_rate_limit", {
      p_key: opaqueKey,
      p_window_ms: windowMs,
      p_max: max,
    });
    if (error || !Array.isArray(data) || !data[0]) {
      throw new Error("Rate limit storage is unavailable.");
    }
    const row = data[0] as { allowed: boolean; remaining: number; reset_at: string };
    const resetAt = new Date(row.reset_at).getTime();
    if (!Number.isFinite(resetAt)) throw new Error("Rate limit response was invalid.");
    return result(Boolean(row.allowed), max, Number(row.remaining), resetAt);
  } catch {
    // Fail closed. A database outage must not disable abuse controls.
    return result(false, max, 0, Date.now() + 30_000);
  }
}
