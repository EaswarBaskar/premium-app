/**
 * Input sanitization and XSS prevention utilities.
 * Ensures all user-supplied data (URLs, text, phone numbers, UPI identifiers)
 * are validated, stripped of dangerous payloads, and safe for rendering or storage.
 */

const SAFE_URL_PROTOCOLS = new Set(["http:", "https:"]);

/**
 * Validates and sanitizes a URL to prevent JavaScript execution (XSS via javascript: or data: URIs).
 * Only returns valid http or https URLs.
 */
export function sanitizeUrl(rawUrl: unknown, fallback: string | null = null): string | null {
  if (typeof rawUrl !== "string") return fallback;
  const trimmed = rawUrl.trim();
  if (!trimmed) return fallback;

  // Immediately reject dangerous pseudo-protocols even before parsing
  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith("javascript:") ||
    lower.startsWith("data:") ||
    lower.startsWith("vbscript:") ||
    lower.startsWith("file:")
  ) {
    return fallback;
  }

  try {
    const parsed = new URL(trimmed);
    if (SAFE_URL_PROTOCOLS.has(parsed.protocol)) {
      return parsed.toString();
    }
    return fallback;
  } catch {
    // Relative URLs starting with / (excluding // which is protocol-relative)
    if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
      return trimmed;
    }
    return fallback;
  }
}

const SAFE_DATA_IMAGE_RE = /^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/i;

/**
 * Sanitizes image URLs, allowing http(s), safe relative paths, and raster base64 data URLs
 * produced by local/demo uploads (while strictly blocking SVG/HTML data URIs).
 */
export function sanitizeImageUrl(rawUrl: unknown, fallback: string | null = null): string | null {
  if (typeof rawUrl !== "string") return fallback;
  const trimmed = rawUrl.trim();
  if (!trimmed) return fallback;
  if (SAFE_DATA_IMAGE_RE.test(trimmed)) {
    return trimmed;
  }
  return sanitizeUrl(trimmed, fallback);
}

/**
 * Validates a UPI ID format (e.g. name@okhdfcbank, user@upi).
 * Prevents command/parameter injection into upi://, gpay://, phonepe:// intents.
 */
export function sanitizeUpi(rawUpi: unknown): string | null {
  if (typeof rawUpi !== "string") return null;
  const trimmed = rawUpi.trim();
  const upiRegex = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z0-9]{2,64}$/;
  if (upiRegex.test(trimmed)) {
    return trimmed;
  }
  return null;
}

/**
 * Strips script tags, HTML tags, control characters, and enforces length limits.
 */
export function sanitizeText(rawText: unknown, maxLength = 1000): string {
  if (typeof rawText !== "string") return "";
  let text = rawText
    .replace(/<[^>]*>/g, "") // Strip HTML tags
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "") // Strip non-printable control chars
    .trim();

  if (maxLength > 0 && text.length > maxLength) {
    text = text.slice(0, maxLength);
  }
  return text;
}

/**
 * Sanitizes slug strings to ensure only safe URL-friendly characters: [a-z0-9-]
 */
export function sanitizeSlug(rawSlug: unknown): string {
  return String(rawSlug || "")
    .trim()
    .normalize("NFKD")
    .replace(/[^a-zA-Z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase()
    .slice(0, 100);
}

/**
 * Extracts clean numeric digits for phone numbers, retaining optional leading plus.
 */
export function sanitizePhone(rawPhone: unknown): string {
  if (typeof rawPhone !== "string") return "";
  const trimmed = rawPhone.trim();
  const hasPlus = trimmed.startsWith("+");
  const digits = trimmed.replace(/\D/g, "");
  return hasPlus ? `+${digits}` : digits;
}

function isPrivateOrReservedIpv4(ip: string): boolean {
  const parts = ip.split(".").map((n) => Number(n));
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true; // Link-local / cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // RFC1918
  if (a === 192 && b === 168) return true; // RFC1918
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
  return false;
}

/**
 * Validates that a URL is a public http(s) endpoint and not a private, loopback,
 * link-local, or internal host (SSRF protection for server-side fetches).
 */
export function isSafeExternalUrl(rawUrl: string): boolean {
  if (typeof rawUrl !== "string") return false;
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return false;
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return false;
  }

  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (!host) return false;

  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  ) {
    return false;
  }

  // Block IPv4 addresses in private/reserved ranges
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
    return !isPrivateOrReservedIpv4(host);
  }

  // Block IPv6 loopback, link-local, unique-local, and unspecified
  if (host.includes(":")) {
    if (
      host === "::1" ||
      host === "::" ||
      host.startsWith("fe80:") ||
      host.startsWith("fc") ||
      host.startsWith("fd") ||
      host.startsWith("::ffff:127.") ||
      host.startsWith("::ffff:10.") ||
      host.startsWith("::ffff:169.254.") ||
      host.startsWith("::ffff:192.168.")
    ) {
      return false;
    }
  }

  return true;
}
