import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { localStore } from "@/lib/local-store";
import { canUseCustomDomain, canUseWhiteLabel, normalizeHostname } from "@/lib/domains";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const ip = getClientIp(request);
  const rateLimit = await checkRateLimit(`domain-resolve:${ip}`, {
    windowMs: 60 * 1000,
    max: 180,
  });

  if (!rateLimit.success) {
    return NextResponse.json({ error: "Too many requests." }, { status: 429, headers: rateLimit.headers });
  }

  const { searchParams } = new URL(request.url);
  const host = normalizeHostname(searchParams.get("host"));
  if (!host) {
    return NextResponse.json({ error: "Missing host parameter." }, { status: 400, headers: rateLimit.headers });
  }

  const supabase = getSupabaseAdmin();
  if (supabase) {
    try {
      const { data } = await supabase
        .from("invitations")
        .select("slug, plan, white_label, expires_at")
        .ilike("custom_domain", host)
        .maybeSingle();

      if (data?.slug && canUseCustomDomain(data.plan)) {
        return NextResponse.json(
          {
            slug: data.slug,
            whiteLabel: Boolean(data.white_label) || canUseWhiteLabel(data.plan),
          },
          {
            headers: {
              ...rateLimit.headers,
              "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
            },
          }
        );
      }
      return NextResponse.json({ error: "Domain not mapped." }, { status: 404, headers: rateLimit.headers });
    } catch {
      return NextResponse.json({ error: "Domain lookup failed." }, { status: 500, headers: rateLimit.headers });
    }
  }

  const localMatch = localStore
    .getAllInvitations()
    .find((inv) => normalizeHostname(inv.custom_domain) === host && canUseCustomDomain(inv.plan));

  if (localMatch) {
    return NextResponse.json(
      {
        slug: localMatch.slug,
        whiteLabel: Boolean(localMatch.white_label) || canUseWhiteLabel(localMatch.plan),
      },
      {
        headers: {
          ...rateLimit.headers,
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
        },
      }
    );
  }

  return NextResponse.json({ error: "Domain not mapped." }, { status: 404, headers: rateLimit.headers });
}
