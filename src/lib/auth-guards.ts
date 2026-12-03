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
