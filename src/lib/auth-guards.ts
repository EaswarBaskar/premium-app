export type InvitationPlan = "starter" | "signature" | "keepsake";

/**
 * Enforces fail-closed ownership checks when Supabase is configured.
 * Unowned (`null` / `"local-user"`) invitations are blocked for non-admin users in production.
 */
export function canAccessInvitation(
  ownerId: string | null | undefined,
  userId: string | null | undefined,
  isAdmin: boolean,
  isLocalMode: boolean
): boolean {
  if (isAdmin) return true;
  if (isLocalMode) {
    return !ownerId || ownerId === "local-user" || ownerId === userId;
  }
  if (!userId || !ownerId || ownerId === "local-user") {
    return false;
  }
  return ownerId === userId;
}

/**
 * Prevents client-controlled plan escalation by clamping non-admin requests to `"starter"`.
 */
export function resolveAllowedPlan(requestedPlan: unknown, isAdmin: boolean): InvitationPlan {
  if (!isAdmin) return "starter";
  if (typeof requestedPlan !== "string") return "starter";
  const normalized = requestedPlan.trim().toLowerCase();
  if (normalized === "signature" || normalized === "keepsake" || normalized === "starter") {
    return normalized;
  }
  return "starter";
}

/**
 * Computes the invitation expiry ISO timestamp for a given plan.
 * Free starter plans default to 3 days; paid plans ("signature" / "keepsake")
 * extend at least 7 / 30 days and up to the end of the event date when later.
 */
export function computePlanExpiryIso(
  plan: InvitationPlan,
  eventDate?: string | null,
  existingExpiresAt?: string | number | null,
  nowMs = Date.now()
): string {
  const minDays = plan === "keepsake" ? 30 : plan === "signature" ? 7 : 3;
  let targetMs = nowMs + minDays * 86400000;

  if (plan !== "starter") {
    if (typeof eventDate === "string" && eventDate.trim()) {
      const eventEndMs = Date.parse(`${eventDate.trim()}T23:59:59.999Z`);
      if (!Number.isNaN(eventEndMs) && eventEndMs > targetMs) {
        targetMs = eventEndMs;
      }
    }
    if (existingExpiresAt !== null && existingExpiresAt !== undefined) {
      const existingMs =
        typeof existingExpiresAt === "number"
          ? existingExpiresAt
          : new Date(existingExpiresAt).getTime();
      if (!Number.isNaN(existingMs) && existingMs > targetMs) {
        targetMs = existingMs;
      }
    }
  }

  return new Date(targetMs).toISOString();
}
