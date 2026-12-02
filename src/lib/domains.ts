/**
 * Custom Domain & Subdomain Routing Helpers
 * Supports:
 * 1. Branded subdomains: <slug>.<ROOT_DOMAIN> (e.g., aarav-meera.traxva.com)
 * 2. Custom domains for high-tier plans: aaravandmeera.com / invite.aaravmeera.com
 */

const RESERVED_SUBDOMAINS = new Set([
  "www",
  "app",
  "api",
  "admin",
  "cdn",
  "media",
  "static",
  "assets",
  "mail",
  "smtp",
  "docs",
  "status",
]);

const DOMAIN_REGEX =
  /^(?=.{4,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;

export function normalizeHostname(raw: string | null | undefined): string {
  if (!raw) return "";
  return raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .split("/")[0]
    .split(":")[0]
    .replace(/\.+$/, "");
}

export function getRootDomain(): string {
  const explicit = normalizeHostname(process.env.NEXT_PUBLIC_ROOT_DOMAIN);
  if (explicit) return explicit;

  const appUrl = normalizeHostname(process.env.NEXT_PUBLIC_APP_URL);
  if (appUrl && appUrl !== "localhost" && appUrl !== "127.0.0.1") {
    return appUrl.startsWith("www.") ? appUrl.slice(4) : appUrl;
  }

  return "localhost";
}

export function isPlatformHost(hostHeader: string | null | undefined): boolean {
  const host = normalizeHostname(hostHeader);
  if (!host) return true;
  if (host === "localhost" || host === "127.0.0.1") return true;
  if (host.endsWith(".vercel.app")) return true;

  const root = getRootDomain();
  return host === root || host === `www.${root}`;
}

export function extractSubdomainSlug(hostHeader: string | null | undefined): string | null {
  const host = normalizeHostname(hostHeader);
  if (!host) return null;

  // Support <slug>.localhost in local development
  if (host.endsWith(".localhost")) {
    const sub = host.slice(0, -".localhost".length);
    if (!sub || sub.includes(".") || RESERVED_SUBDOMAINS.has(sub)) return null;
    return sub;
  }

  const root = getRootDomain();
  if (root === "localhost") return null;

  const suffix = `.${root}`;
  if (!host.endsWith(suffix)) return null;

  const sub = host.slice(0, -suffix.length);
  if (!sub || sub.includes(".") || RESERVED_SUBDOMAINS.has(sub)) return null;
  return sub;
}

export function isValidCustomDomain(raw: string | null | undefined): boolean {
  const domain = normalizeHostname(raw);
  if (!domain || !DOMAIN_REGEX.test(domain)) return false;
  if (domain === "localhost" || domain.endsWith(".localhost") || domain.endsWith(".vercel.app")) {
    return false;
  }
  const root = getRootDomain();
  if (root !== "localhost" && (domain === root || domain.endsWith(`.${root}`))) {
    return false;
  }
  return true;
}

export function canUseCustomDomain(plan?: string | null): boolean {
  const normalized = (plan || "starter").toLowerCase();
  return normalized === "signature" || normalized === "keepsake";
}

export function canUseWhiteLabel(plan?: string | null): boolean {
  return (plan || "starter").toLowerCase() === "keepsake";
}

export function buildInvitationUrl(params: {
  slug: string;
  customDomain?: string | null;
  plan?: string | null;
}): string {
  const { slug, customDomain, plan } = params;
  const normalizedDomain = normalizeHostname(customDomain);
  if (normalizedDomain && canUseCustomDomain(plan)) {
    return `https://${normalizedDomain}`;
  }

  const root = getRootDomain();
  if (root !== "localhost" && canUseCustomDomain(plan)) {
    return `https://${slug}.${root}`;
  }

  const appUrl = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/+$/, "");
  return `${appUrl}/invite/${slug}`;
}
