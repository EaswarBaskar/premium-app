import crypto from "crypto";

const SESSION_SALT = "traxva_superadmin_secure_v2";
const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const derivedKeyCache = new Map<string, Buffer>();

/**
 * Derives and caches a cryptographically strong signing key from the admin passcode.
 */
function getDerivedKey(): Buffer | null {
  const passcode = process.env.ADMIN_PASSCODE?.trim();
  if (!passcode) return null;

  const cached = derivedKeyCache.get(passcode);
  if (cached) return cached;

  const derived = crypto.pbkdf2Sync(passcode, SESSION_SALT, 10000, 32, "sha256");
  derivedKeyCache.set(passcode, derived);
  return derived;
}

/**
 * Constant-time string comparison to prevent timing attacks.
 */
export function safeEqual(a: string, b: string): boolean {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) {
    crypto.timingSafeEqual(bufA, bufA);
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Creates a signed, expiring admin session token.
 * Format: `<timestamp>.<nonce>.<hmac>`
 */
export function createAdminSessionToken(): string | null {
  const key = getDerivedKey();
  if (!key) return null;

  const timestamp = Date.now().toString(36);
  const nonce = crypto.randomBytes(16).toString("hex");
  const payload = `${timestamp}.${nonce}`;

  const hmac = crypto
    .createHmac("sha256", key)
    .update(payload)
    .digest("hex");

  return `${payload}.${hmac}`;
}

/**
 * Validates a signed admin session token:
 * 1. Verifies HMAC signature using constant-time comparison
 * 2. Checks token expiration (24h TTL)
 */
export function verifyAdminSessionToken(token: string | null | undefined): boolean {
  if (!token || typeof token !== "string") return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;

  const [timestampStr, nonce, receivedHmac] = parts;
  const key = getDerivedKey();
  if (!key) return false;

  const expectedHmac = crypto
    .createHmac("sha256", key)
    .update(`${timestampStr}.${nonce}`)
    .digest("hex");

  if (!safeEqual(receivedHmac, expectedHmac)) {
    return false;
  }

  const timestamp = parseInt(timestampStr, 36);
  if (isNaN(timestamp) || Date.now() - timestamp > SESSION_TTL_MS || timestamp > Date.now() + 60000) {
    return false;
  }

  return true;
}

/**
 * Checks whether the entered passcode matches the configured ADMIN_PASSCODE in constant time.
 */
export function verifyPasscode(inputPasscode: string): boolean {
  const configured = process.env.ADMIN_PASSCODE?.trim();
  if (!configured) return false;
  return safeEqual(inputPasscode.trim(), configured);
}
