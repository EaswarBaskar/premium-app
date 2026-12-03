export type AdPlanKey = "starter" | "signature" | "keepsake";

export type AdPlanSettings = Record<AdPlanKey, boolean>;

export const DEFAULT_AD_PLAN_SETTINGS: AdPlanSettings = {
  starter: true,
  signature: false,
  keepsake: false,
};

export function normalizeAdPlan(plan?: string | null): AdPlanKey | "other" {
  const normalized = (plan || "starter").trim().toLowerCase();
  if (normalized === "free" || normalized === "starter" || normalized === "") return "starter";
  if (normalized === "signature") return "signature";
  if (normalized === "keepsake") return "keepsake";
  return "other";
}

export function sanitizeAdPlanSettings(input: unknown): AdPlanSettings {
  const source = input && typeof input === "object" ? (input as Record<string, unknown>) : {};
  return {
    starter: typeof source.starter === "boolean" ? source.starter : DEFAULT_AD_PLAN_SETTINGS.starter,
    signature: typeof source.signature === "boolean" ? source.signature : DEFAULT_AD_PLAN_SETTINGS.signature,
    keepsake: typeof source.keepsake === "boolean" ? source.keepsake : DEFAULT_AD_PLAN_SETTINGS.keepsake,
  };
}

export function isAdEligiblePlan(
  plan?: string | null,
  whiteLabel?: boolean | null,
  adSettings?: AdPlanSettings | null
): boolean {
  if (whiteLabel) return false;
  const planKey = normalizeAdPlan(plan);
  if (planKey === "other") return false;
  const settings = adSettings ? sanitizeAdPlanSettings(adSettings) : DEFAULT_AD_PLAN_SETTINGS;
  return settings[planKey];
}

export type SubstantiveInviteInput = {
  firstName?: string | null;
  venue?: string | null;
  date?: string | null;
  message?: string | null;
  address?: string | null;
  dressCode?: string | null;
  travelInfo?: string | null;
  events?: unknown[] | null;
};

/**
 * Ensures invitation pages have genuine, useful event content before displaying ads
 * or allowing search indexing (prevents thin/empty template pages from hurting AdSense review).
 */
export function hasSubstantiveInviteContent(invite: SubstantiveInviteInput): boolean {
  const hasCoreDetails = Boolean(
    invite.firstName?.trim() && invite.venue?.trim() && invite.date?.trim()
  );
  if (!hasCoreDetails) return false;

  const messageLen = (invite.message || "").trim().length;
  const hasEvents = Array.isArray(invite.events) && invite.events.length > 0;
  const hasExtraContext = Boolean(
    invite.address?.trim() || invite.dressCode?.trim() || invite.travelInfo?.trim()
  );

  return messageLen >= 20 || hasEvents || hasExtraContext;
}

export function isDemoInviteSlug(slug: string): boolean {
  const lower = slug.trim().toLowerCase();
  return lower === "demo" || lower.startsWith("demo-");
}

export function isInviteExpired(expiresAt?: number | null, nowMs = Date.now()): boolean {
  return Boolean(expiresAt && expiresAt < nowMs);
}

export function resolveInviteAdsAllowed(
  invite: SubstantiveInviteInput & { plan?: string | null; whiteLabel?: boolean | null; expiresAt?: number | null },
  slug: string,
  adSettings?: AdPlanSettings | null
): boolean {
  if (isDemoInviteSlug(slug)) return false;
  if (isInviteExpired(invite.expiresAt)) return false;
  if (!hasSubstantiveInviteContent(invite)) return false;
  return isAdEligiblePlan(invite.plan, invite.whiteLabel, adSettings);
}

export function getAdSenseConfig() {
  return {
    publisherId: (process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID || "").trim(),
    inviteSlotId: (process.env.NEXT_PUBLIC_ADSENSE_INVITE_SLOT_ID || "").trim(),
  };
}
