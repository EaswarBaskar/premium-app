import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { localStore, type ExtendedInvitationRecord } from "@/lib/local-store";
import { verifyAdminAuth } from "@/lib/admin-auth";
import { getEnvironmentHealth } from "@/lib/env";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { sanitizeSlug } from "@/lib/sanitize";
import { sanitizeAdPlanSettings, type AdPlanSettings } from "@/lib/ads";

export const dynamic = "force-dynamic";

type RawAdminInvitation = {
  id: string;
  slug: string;
  first_name?: string;
  firstName?: string;
  second_name?: string | null;
  secondName?: string | null;
  event_type?: string;
  eventType?: string;
  date: string;
  time: string;
  venue: string;
  template?: string;
  plan?: string;
  views?: number;
  viewsByPlace?: Record<string, number>;
  views_by_place?: Record<string, number>;
  created_at?: string;
  expires_at?: string | null;
};

type RawAdminRsvp = {
  id: string;
  invitation_id: string;
  name: string;
  guest_count: number;
  response: string;
  message: string;
  event_name?: string | null;
  created_at: string;
  invitations?: {
    slug: string;
    first_name: string;
    second_name?: string | null;
  } | null;
};

export async function GET(request: Request) {
  const ip = getClientIp(request);
  const rateLimit = checkRateLimit(`admin-overview-get:${ip}`, { windowMs: 60 * 1000, max: 60 });
  if (!rateLimit.success) {
    return NextResponse.json({ error: "Too many requests." }, { status: 429, headers: rateLimit.headers });
  }

  const isAuthed = await verifyAdminAuth(request);
  if (!isAuthed) return NextResponse.json({ error: "Unauthorized. Admin passcode required." }, { status: 401, headers: rateLimit.headers });
  const supabase = getSupabaseAdmin();

  let invitations: RawAdminInvitation[] = [];
  let rsvps: RawAdminRsvp[] = [];
  const isLive = Boolean(supabase);

  if (!supabase) {
    invitations = localStore.getAllInvitations() as RawAdminInvitation[];
    rsvps = localStore.getRsvps();
  } else {
    const [invRes, rsvpRes] = await Promise.all([
      supabase.from("invitations").select("*").order("created_at", { ascending: false }),
      supabase.from("rsvps").select("*, invitations(slug, first_name, second_name)").order("created_at", { ascending: false }),
    ]);

    const liveInvs = (invRes.data || []) as RawAdminInvitation[];
    const liveRsvps = (rsvpRes.data || []) as RawAdminRsvp[];

    // Also include any local invitations not yet synced to guarantee zero data loss
    const seenSlugs = new Set(liveInvs.map((i) => (i.slug || "").toLowerCase()));
    const localInvs = (localStore.getAllInvitations() as ExtendedInvitationRecord[]).filter(
      (i) => !seenSlugs.has((i.slug || "").toLowerCase())
    ) as RawAdminInvitation[];

    const seenRsvpIds = new Set(liveRsvps.map((r) => r.id));
    const localRsvps = localStore.getRsvps().filter((r) => !seenRsvpIds.has(r.id));

    invitations = [...liveInvs, ...localInvs];
    rsvps = [...liveRsvps, ...localRsvps];
  }

  // Calculate platform metrics
  const now = Date.now();
  let totalViews = 0;
  let activeCount = 0;
  let expiredCount = 0;
  const templateBreakdown: Record<string, number> = {};
  const globalPlaces: Record<string, number> = {};
  const planBreakdown: Record<string, number> = { starter: 0, signature: 0, keepsake: 0 };

  const enrichedInvitations = invitations.map((inv) => {
    const views = Number(inv.views) || 0;
    totalViews += views;

    const expiryTime = inv.expires_at ? new Date(inv.expires_at).getTime() : 0;
    const isExpired = expiryTime > 0 && expiryTime < now;
    if (isExpired) {
      expiredCount++;
    } else {
      activeCount++;
    }

    const t = inv.template || "Elegant Gold";
    const resolvedPlaces =
      inv.viewsByPlace && Object.keys(inv.viewsByPlace).length > 0
        ? inv.viewsByPlace
        : inv.views_by_place && typeof inv.views_by_place === "object"
        ? inv.views_by_place
        : {};
    Object.entries(resolvedPlaces).forEach(([place, count]) => {
      globalPlaces[place] = (globalPlaces[place] || 0) + Number(count);
    });
    templateBreakdown[t] = (templateBreakdown[t] || 0) + 1;

    const p = (inv.plan || "starter").toLowerCase();
    planBreakdown[p] = (planBreakdown[p] || 0) + 1;

    // Count RSVPs for this invitation
    const matchingRsvps = rsvps.filter((r) => r.invitation_id === inv.id || r.invitation_id === inv.slug);

    return {
      id: inv.id,
      slug: inv.slug,
      firstName: inv.first_name || inv.firstName || "",
      secondName: inv.second_name || inv.secondName || "",
      eventType: inv.event_type || inv.eventType || "Wedding",
      date: inv.date,
      time: inv.time,
      venue: inv.venue,
      template: t,
      plan: p,
      views,
      viewsByPlace: resolvedPlaces,
      createdAt: inv.created_at || new Date().toISOString(),
      expiresAt: inv.expires_at,
      isExpired,
      rsvpsCount: matchingRsvps.length,
      attendingCount: matchingRsvps.filter((r) => r.response === "attending").length,
    };
  });

  const enrichedRsvps = rsvps.map((r) => {
    if (!r.invitations) {
      const match = invitations.find((i) => i.id === r.invitation_id || i.slug === r.invitation_id);
      if (match) {
        return {
          ...r,
          invitations: {
            slug: match.slug,
            first_name: match.first_name || match.firstName || "",
            second_name: match.second_name || match.secondName || null,
          },
        };
      }
    }
    return r;
  });

  const attendingRsvps = rsvps.filter((r) => r.response === "attending").length;
  const declinedRsvps = rsvps.filter((r) => r.response === "declined").length;
  const maybeRsvps = rsvps.filter((r) => r.response === "maybe").length;

  return NextResponse.json({
    isLive,
    databaseEngine: isLive ? "Supabase PostgreSQL (Live Production)" : "Local JSON Store",
    databaseHost: process.env.NEXT_PUBLIC_SUPABASE_URL || "Local DB",
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL || "",
    envHealth: getEnvironmentHealth(),
    adSettings: localStore.getAdSettings(),
    serverTimestamp: new Date().toISOString(),
    metrics: {
      totalInvitations: invitations.length,
      activeCount,
      expiredCount,
      totalViews,
      totalRsvps: rsvps.length,
      attendingRsvps,
      declinedRsvps,
      maybeRsvps,
      templateBreakdown,
      globalPlaces,
      planBreakdown,
    },
    invitations: enrichedInvitations,
    rsvps: enrichedRsvps,
  });
}

export async function DELETE(request: Request) {
  const ip = getClientIp(request);
  const rateLimit = checkRateLimit(`admin-delete:${ip}`, { windowMs: 10 * 60 * 1000, max: 20 });
  if (!rateLimit.success) {
    return NextResponse.json({ error: "Too many delete requests." }, { status: 429, headers: rateLimit.headers });
  }

  const isAuthed = await verifyAdminAuth(request);
  if (!isAuthed) return NextResponse.json({ error: "Unauthorized. Admin passcode required." }, { status: 401, headers: rateLimit.headers });
  const { searchParams } = new URL(request.url);
  const rsvpId = searchParams.get("rsvpId")?.trim();
  if (rsvpId) {
    const supabase = getSupabaseAdmin();
    if (supabase) {
      try {
        await supabase.from("rsvps").delete().eq("id", rsvpId);
      } catch {}
    }
    localStore.deleteRsvp(rsvpId);
    return NextResponse.json({ success: true }, { headers: rateLimit.headers });
  }

  const rawSlug = searchParams.get("slug");
  const slug = rawSlug ? sanitizeSlug(rawSlug) : null;
  if (!slug) return NextResponse.json({ error: "Slug required." }, { status: 400, headers: rateLimit.headers });

  // Protected system demo slugs cannot be deleted
  if (slug === "demo" || slug.startsWith("demo-")) {
    return NextResponse.json(
      { error: "Protected system demo invitations cannot be deleted." },
      { status: 403, headers: rateLimit.headers }
    );
  }

  const supabase = getSupabaseAdmin();
  if (supabase) {
    try {
      await supabase.from("invitations").delete().eq("slug", slug.toLowerCase());
    } catch {}
  }

  // Always delete from local store to guarantee dual-write synchronization
  localStore.deleteInvitation(slug);
  return NextResponse.json({ success: true }, { headers: rateLimit.headers });
}

export async function PATCH(request: Request) {
  const ip = getClientIp(request);
  const rateLimit = checkRateLimit(`admin-patch:${ip}`, { windowMs: 10 * 60 * 1000, max: 30 });
  if (!rateLimit.success) {
    return NextResponse.json({ error: "Too many modification requests." }, { status: 429, headers: rateLimit.headers });
  }

  const isAuthed = await verifyAdminAuth(request);
  if (!isAuthed) return NextResponse.json({ error: "Unauthorized. Admin passcode required." }, { status: 401, headers: rateLimit.headers });
  const body = (await request.json().catch(() => ({}))) as {
    slug?: string;
    action?: string;
    extraDays?: number;
    adSettings?: Partial<AdPlanSettings>;
  };
  const { slug: rawSlug, action = "extend", extraDays = 7 } = body;

  if (action === "update_ad_settings") {
    const current = localStore.getAdSettings();
    const nextSettings = sanitizeAdPlanSettings({
      ...current,
      ...(body.adSettings || {}),
    });
    const saved = localStore.saveAdSettings(nextSettings);
    return NextResponse.json({ success: true, adSettings: saved }, { headers: rateLimit.headers });
  }

  const slug = rawSlug ? sanitizeSlug(rawSlug) : null;
  if (!slug) return NextResponse.json({ error: "Slug required." }, { status: 400, headers: rateLimit.headers });

  if (action !== "extend") return NextResponse.json({ success: true }, { headers: rateLimit.headers });
  const days = Number(extraDays) || 7;
  if (days < 1 || days > 365) {
    return NextResponse.json({ error: "Extension days must be between 1 and 365." }, { status: 400, headers: rateLimit.headers });
  }
  const localExpiry = localStore.extendValidity(slug, days);

  const supabase = getSupabaseAdmin();
  if (supabase) {
    try {
      const { data: inv } = await supabase.from("invitations").select("expires_at, plan").eq("slug", slug.toLowerCase()).single();
      const currentExpiry = inv?.expires_at ? new Date(inv.expires_at).getTime() : Date.now();
      const newExpiry = new Date(Math.max(Date.now(), currentExpiry) + days * 86400000).toISOString();
      const nextPlan = !inv?.plan || inv.plan === "starter" ? "signature" : inv.plan;
      await supabase.from("invitations").update({ expires_at: newExpiry, plan: nextPlan }).eq("slug", slug.toLowerCase());
      return NextResponse.json({ success: true, expiresAt: newExpiry, plan: nextPlan }, { headers: rateLimit.headers });
    } catch {}
  }

  return NextResponse.json({ success: true, expiresAt: localExpiry }, { headers: rateLimit.headers });
}
