import { cookies } from "next/headers";
import {
  createAdminSessionToken,
  safeEqual,
  verifyAdminSessionToken,
  verifyPasscode,
} from "@/lib/admin-token";

export { createAdminSessionToken, safeEqual, verifyAdminSessionToken, verifyPasscode };

/**
 * Validates admin credentials from request headers or session cookie.
 * FAIL-CLOSED: If ADMIN_PASSCODE is not configured, returns FALSE.
 */
export async function verifyAdminAuth(request?: Request): Promise<boolean> {
  const expectedPasscode = process.env.ADMIN_PASSCODE?.trim();
  if (!expectedPasscode) {
    return false;
  }

  if (request) {
    const headerPasscode = request.headers.get("x-admin-passcode")?.trim();
    if (headerPasscode && safeEqual(headerPasscode, expectedPasscode)) {
      return true;
    }

    const authHeader = request.headers.get("authorization");
    if (authHeader?.startsWith("Bearer ")) {
      const bearerToken = authHeader.slice(7).trim();
      if (verifyAdminSessionToken(bearerToken)) {
        return true;
      }
    }
  }

  try {
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get("traxva_admin_session")?.value;
    if (sessionCookie && verifyAdminSessionToken(sessionCookie)) {
      return true;
    }
  } catch {}

  return false;
}
