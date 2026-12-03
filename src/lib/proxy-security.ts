const SESSION_SALT = "traxva_superadmin_secure_v2";
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;
const edgeKeyCache = new Map<string, CryptoKey>();

export function safeEqualConstantTime(a: string, b: string): boolean {
  if (typeof a !== "string" || typeof b !== "string") return false;
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function getEdgeHmacKey(passcode: string): Promise<CryptoKey> {
  const cached = edgeKeyCache.get(passcode);
  if (cached) return cached;

  const encoder = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    "raw",
    encoder.encode(passcode),
    { name: "PBKDF2" },
    false,
    ["deriveBits"]
  );
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: encoder.encode(SESSION_SALT),
      iterations: 10000,
      hash: "SHA-256",
    },
    baseKey,
    256
  );
  const hmacKey = await crypto.subtle.importKey(
    "raw",
    derivedBits,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  edgeKeyCache.set(passcode, hmacKey);
  return hmacKey;
}

export async function verifyAdminSessionEdge(
  token: string | null | undefined,
  passcode: string | null | undefined
): Promise<boolean> {
  const expectedPasscode = passcode?.trim();
  if (!expectedPasscode || !token || typeof token !== "string") return false;

  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [timestampStr, nonce, receivedHmac] = parts;
  if (!timestampStr || nonce.length !== 32 || receivedHmac.length !== 64) return false;

  try {
    const key = await getEdgeHmacKey(expectedPasscode);
    const sigBuffer = await crypto.subtle.sign(
      "HMAC",
      key,
      new TextEncoder().encode(`${timestampStr}.${nonce}`)
    );
    const expectedHmac = Array.from(new Uint8Array(sigBuffer))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");

    if (!safeEqualConstantTime(receivedHmac, expectedHmac)) {
      return false;
    }

    const timestamp = parseInt(timestampStr, 36);
    if (Number.isNaN(timestamp) || Date.now() - timestamp > SESSION_TTL_MS || timestamp > Date.now() + 60000) {
      return false;
    }

    return true;
  } catch {
    return false;
  }
}

export function isAllowedOrigin(
  origin: string,
  host: string,
  isProd: boolean = process.env.NODE_ENV === "production"
): boolean {
  try {
    const originUrl = new URL(origin);
    if (originUrl.host === host) return true;
    if (isProd) return false;
    const hostname = originUrl.hostname.toLowerCase();
    return hostname === "localhost" || hostname === "127.0.0.1";
  } catch {
    return false;
  }
}
