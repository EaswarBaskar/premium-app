import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { extractSubdomainSlug, isPlatformHost, normalizeHostname } from "@/lib/domains";
import {
  isAllowedOrigin,
  safeEqualConstantTime,
  verifyAdminSessionEdge,
} from "@/lib/proxy-security";

function redirectWithNext(request: NextRequest) {
  const loginUrl = new URL("/login", request.url);
  const destination = `${request.nextUrl.pathname}${request.nextUrl.search}`;
  loginUrl.searchParams.set("next", destination);
  return NextResponse.redirect(loginUrl);
}

async function verifyAdminCredentials(request: NextRequest): Promise<boolean> {
  const configuredPasscode = process.env.ADMIN_PASSCODE?.trim();
  if (!configuredPasscode) return false;

  const headerPasscode = request.headers.get("x-admin-passcode")?.trim();
  if (headerPasscode && safeEqualConstantTime(headerPasscode, configuredPasscode)) {
    return true;
  }

  const authHeader = request.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.slice(7).trim();
    if (await verifyAdminSessionEdge(token, configuredPasscode)) {
      return true;
    }
  }

  const sessionCookie = request.cookies.get("traxva_admin_session")?.value;
  if (sessionCookie && (await verifyAdminSessionEdge(sessionCookie, configuredPasscode))) {
    return true;
  }

  return false;
}

function applySecurityHeaders(res: NextResponse): NextResponse {
  res.headers.set("X-Frame-Options", "SAMEORIGIN");
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  res.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), interest-cohort=()"
  );
  res.headers.set("X-XSS-Protection", "1; mode=block");
  return res;
}

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  let response = NextResponse.next({ request });

  // 0. Subdomain & Custom Domain Routing for Invitations
  if (
    !pathname.startsWith("/api/") &&
    !pathname.startsWith("/_next/") &&
    !pathname.startsWith("/invite/") &&
    !pathname.startsWith("/dashboard") &&
    !pathname.startsWith("/admin") &&
    !pathname.startsWith("/login") &&
    !pathname.startsWith("/auth")
  ) {
    const rawHost = request.headers.get("x-forwarded-host") || request.headers.get("host");
    const host = normalizeHostname(rawHost);

    // 0a. Branded subdomain: <slug>.<rootDomain> or <slug>.localhost
    const subdomainSlug = extractSubdomainSlug(host);
    if (subdomainSlug) {
      const rewriteUrl = request.nextUrl.clone();
      rewriteUrl.pathname = `/invite/${subdomainSlug}${pathname === "/" ? "" : pathname}`;
      const res = NextResponse.rewrite(rewriteUrl);
      res.headers.set("x-invite-slug", subdomainSlug);
      return applySecurityHeaders(res);
    }

    // 0b. Custom domain mapping for high-tier invitations
    if (host && !isPlatformHost(host)) {
      try {
        const resolveUrl = new URL(`/api/domains/resolve?host=${encodeURIComponent(host)}`, request.nextUrl.origin);
        const resolveHeaders: Record<string, string> = { "x-internal-resolve": "1" };
        const forwardedFor = request.headers.get("x-forwarded-for");
        const realIp = request.headers.get("x-real-ip");
        if (forwardedFor) resolveHeaders["x-forwarded-for"] = forwardedFor;
        if (realIp) resolveHeaders["x-real-ip"] = realIp;
        const resolveRes = await fetch(resolveUrl.toString(), {
          headers: resolveHeaders,
          next: { revalidate: 60 },
        });
        if (resolveRes.ok) {
          const resolved = (await resolveRes.json()) as { slug?: string; whiteLabel?: boolean };
          if (resolved.slug) {
            const rewriteUrl = request.nextUrl.clone();
            rewriteUrl.pathname = `/invite/${resolved.slug}${pathname === "/" ? "" : pathname}`;
            const res = NextResponse.rewrite(rewriteUrl);
            res.headers.set("x-custom-domain", host);
            res.headers.set("x-white-label", resolved.whiteLabel ? "1" : "0");
            return applySecurityHeaders(res);
          }
        }
      } catch {}
    }
  }

  // 1. Cross-Origin Mutation Restriction (CSRF Protection for API routes)
  if (
    pathname.startsWith("/api/") &&
    !["GET", "HEAD", "OPTIONS"].includes(request.method)
  ) {
    const origin = request.headers.get("origin");
    const rawHost = request.headers.get("x-forwarded-host") || request.headers.get("host");
    const host = rawHost ? rawHost.split(",")[0].trim() : null;
    if (origin && host && !isAllowedOrigin(origin, host)) {
      return applySecurityHeaders(
        NextResponse.json(
          { error: "Forbidden: Cross-origin request blocked." },
          { status: 403 }
        )
      );
    }
  }

  // 2. Admin API Route Protection
  if (pathname.startsWith("/api/admin")) {
    if (pathname !== "/api/admin/auth") {
      if (!(await verifyAdminCredentials(request))) {
        return applySecurityHeaders(
          NextResponse.json(
            { error: "Unauthorized. Administrator authentication required." },
            { status: 401 }
          )
        );
      }
    }
    return applySecurityHeaders(response);
  }

  // 3. Admin Page Lock Protection
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    const configuredPasscode = process.env.ADMIN_PASSCODE?.trim();
    if (configuredPasscode && !(await verifyAdminCredentials(request))) {
      // Let the client page render the admin passcode lock screen
    }
  }

  // 4. Supabase Auth Session Refresh & Dashboard Route Protection
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_ANON_KEY;
  const serverKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key || !serverKey || serverKey.startsWith("sb_publi")) {
    if (
      process.env.NODE_ENV === "production" &&
      (pathname.startsWith("/dashboard") || pathname.startsWith("/api/") || pathname.startsWith("/invite/"))
    ) {
      return applySecurityHeaders(
        NextResponse.json({ error: "Service is not configured." }, { status: 503 })
      );
    }
    return applySecurityHeaders(response);
  }

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (items) => {
        items.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        items.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (pathname.startsWith("/dashboard") && !user) {
    return applySecurityHeaders(redirectWithNext(request));
  }

  return applySecurityHeaders(response);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|service-worker\\.js|audio/|images/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|wav|mp3|ico)$).*)",
  ],
};
