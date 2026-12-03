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
  owner_id?: string | null;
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

type OwnerInfo = {
  email: string | null;
  name: string | null;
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

type ConversionMetric = {
  invitations: number;
  views: number;
  rsvps: number;
  attending: number;
  viewToRsvpRate: number;
};

const INVITATION_OVERVIEW_COLUMNS =
  "id, owner_id, slug, first_name, second_name, event_type, date, time, venue, template, plan, views, views_by_place, created_at, expires_at";

const INVITATION_OVERVIEW_COLUMNS_FALLBACK =
  "id, slug, first_name, second_name, event_type, date, time, venue, template, plan, views, views_by_place, created_at, expires_at";

const TEMPLATE_FILTER_CANONICAL: Record<string, string> = {
  elegantgold: "Elegant Gold",
  royalindian: "Royal Indian",
  modernivory: "Modern Ivory",
  gardenfloral: "Garden Floral",
  funbright: "Fun & Bright",
  midnightluxe: "Midnight Luxe",
  minimaljoy: "Minimal Joy",
};

function normalizeTemplateKey(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function resolveTemplateFilter(filter: string): string {
  const key = normalizeTemplateKey(filter);
  return TEMPLATE_FILTER_CANONICAL[key] || filter;
}

function resolvePlacesMap(inv: RawAdminInvitation): Record<string, number> {
  if (inv.viewsByPlace && Object.keys(inv.viewsByPlace).length > 0) return inv.viewsByPlace;
  if (inv.views_by_place && typeof inv.views_by_place === "object") return inv.views_by_place;
  return {};
}

async function resolveOwnersMap(
  supabase: NonNullable<ReturnType<typeof getSupabaseAdmin>>,
  invitations: RawAdminInvitation[]
): Promise<Map<string, OwnerInfo>> {
  const uniqueIds = Array.from(
    new Set(
      invitations
        .map((inv) => inv.owner_id)
        .filter((id): id is string => Boolean(id && id !== "local-user"))
    )
  );
  const map = new Map<string, OwnerInfo>();
  if (uniqueIds.length === 0) return map;

  await Promise.all(
    uniqueIds.map(async (uid) => {
      try {
        const { data, error } = await supabase.auth.admin.getUserById(uid);
        if (!error && data?.user) {
          const meta = (data.user.user_metadata || {}) as Record<string, unknown>;
          const name =
            (typeof meta.full_name === "string" && meta.full_name) ||
            (typeof meta.name === "string" && meta.name) ||
            null;
          map.set(uid, { email: data.user.email || null, name });
        }
      } catch {
        // Ignore individual lookup failures so admin overview still loads
      }
    })
  );
  return map;
}

function enrichInvitation(
  inv: RawAdminInvitation,
  rsvpStats: { total: number; attending: number },
  now: number,
  ownersMap?: Map<string, OwnerInfo>
) {
  const views = Number(inv.views) || 0;
  const expiryTime = inv.expires_at ? new Date(inv.expires_at).getTime() : 0;
  const isExpired = expiryTime > 0 && expiryTime < now;
  const ownerId = inv.owner_id || null;
  const ownerInfo = ownerId ? ownersMap?.get(ownerId) : undefined;
  const authType: "logged_in" | "guest" | "local" = !ownerId
    ? "guest"
    : ownerId === "local-user"
      ? "local"
      : "logged_in";

  return {
    id: inv.id,
    ownerId,
    ownerEmail: ownerInfo?.email || null,
    ownerName: ownerInfo?.name || null,
    authType,
    slug: inv.slug,
    firstName: inv.first_name || inv.firstName || "",
    secondName: inv.second_name || inv.secondName || "",
    eventType: inv.event_type || inv.eventType || "Wedding",
    date: inv.date,
    time: inv.time,
    venue: inv.venue,
    template: inv.template || "Elegant Gold",
    plan: (inv.plan || "starter").toLowerCase(),
    views,
    viewsByPlace: resolvePlacesMap(inv),
    createdAt: inv.created_at || new Date().toISOString(),
    expiresAt: inv.expires_at,
    isExpired,
    rsvpsCount: rsvpStats.total,
    attendingCount: rsvpStats.attending,
  };
}

function buildRsvpCountsMap(rsvps: Array<{ invitation_id: string; response: string }>) {
  const map = new Map<string, { total: number; attending: number }>();
  for (const r of rsvps) {
    const entry = map.get(r.invitation_id) ?? { total: 0, attending: 0 };
    entry.total += 1;
    if (r.response === "attending") entry.attending += 1;
    map.set(r.invitation_id, entry);
  }
  return map;
}

function computeMetricsFromMemory(invitations: RawAdminInvitation[], rsvps: RawAdminRsvp[]) {
  const now = Date.now();
  let totalViews = 0;
  let activeCount = 0;
  let expiredCount = 0;
  const templateBreakdown: Record<string, number> = {};
  const globalPlaces: Record<string, number> = {};
  const planBreakdown: Record<string, number> = { starter: 0, signature: 0, keepsake: 0 };
  const conversionByTemplate: Record<string, ConversionMetric> = {};

  const rsvpMap = buildRsvpCountsMap(rsvps);

  for (const inv of invitations) {
    const views = Number(inv.views) || 0;
    totalViews += views;
    const expiryTime = inv.expires_at ? new Date(inv.expires_at).getTime() : 0;
    if (expiryTime > 0 && expiryTime < now) expiredCount++;
    else activeCount++;

    const t = inv.template || "Elegant Gold";
    templateBreakdown[t] = (templateBreakdown[t] || 0) + 1;

    const p = (inv.plan || "starter").toLowerCase();
    planBreakdown[p] = (planBreakdown[p] || 0) + 1;

    for (const [place, count] of Object.entries(resolvePlacesMap(inv))) {
      globalPlaces[place] = (globalPlaces[place] || 0) + Number(count);
    }

    const stats = rsvpMap.get(inv.id) ?? rsvpMap.get(inv.slug) ?? { total: 0, attending: 0 };
    const conv = conversionByTemplate[t] ?? { invitations: 0, views: 0, rsvps: 0, attending: 0, viewToRsvpRate: 0 };
    conv.invitations += 1;
    conv.views += views;
    conv.rsvps += stats.total;
    conv.attending += stats.attending;
    conversionByTemplate[t] = conv;
  }

  for (const conv of Object.values(conversionByTemplate)) {
    conv.viewToRsvpRate = conv.views > 0 ? Number(((conv.rsvps / conv.views) * 100).toFixed(1)) : 0;
  }

  return {
    totalInvitations: invitations.length,
    activeCount,
    expiredCount,
    totalViews,
    totalRsvps: rsvps.length,
    attendingRsvps: rsvps.filter((r) => r.response === "attending").length,
    declinedRsvps: rsvps.filter((r) => r.response === "declined").length,
    maybeRsvps: rsvps.filter((r) => r.response === "maybe").length,
    templateBreakdown,
    globalPlaces,
    planBreakdown,
    conversionByTemplate,
  };
}

export async function GET(request: Request) {
  const ip = getClientIp(request);
  const rateLimit = checkRateLimit(`admin-overview-get:${ip}`, { windowMs: 60 * 1000, max: 60 });
  if (!rateLimit.success) {
    return NextResponse.json({ error: "Too many requests." }, { status: 429, headers: rateLimit.headers });
  }

  const isAuthed = await verifyAdminAuth(request);
  if (!isAuthed) {
    return NextResponse.json({ error: "Unauthorized. Admin passcode required." }, { status: 401, headers: rateLimit.headers });
  }

  const { searchParams } = new URL(request.url);
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(searchParams.get("pageSize")) || 25));
  const rsvpPage = Math.max(1, Number(searchParams.get("rsvpPage")) || 1);
  const rsvpPageSize = Math.min(100, Math.max(1, Number(searchParams.get("rsvpPageSize")) || 25));
  const search = (searchParams.get("search") || "").trim();
  const templateFilter = (searchParams.get("template") || "all").trim();
  const statusFilter = (searchParams.get("status") || "all").trim();
  const planFilter = (searchParams.get("plan") || "all").trim().toLowerCase();

  const supabase = getSupabaseAdmin();
  const isLive = Boolean(supabase);
  const now = Date.now();
  const nowIso = new Date(now).toISOString();

  if (!supabase) {
    const allInvs = localStore.getAllInvitations() as RawAdminInvitation[];
    const allRsvps = localStore.getRsvps() as RawAdminRsvp[];
    const metrics = computeMetricsFromMemory(allInvs, allRsvps);
    const rsvpMap = buildRsvpCountsMap(allRsvps);

    const filteredInvs = allInvs.filter((inv) => {
      const expiryTime = inv.expires_at ? new Date(inv.expires_at).getTime() : 0;
      const isExpired = expiryTime > 0 && expiryTime < now;
      if (statusFilter === "active" && isExpired) return false;
      if (statusFilter === "expired" && !isExpired) return false;
      if (
        templateFilter !== "all" &&
        normalizeTemplateKey(inv.template || "Elegant Gold") !== normalizeTemplateKey(templateFilter)
      ) {
        return false;
      }
      if (planFilter !== "all" && (inv.plan || "starter").toLowerCase() !== planFilter) {
        return false;
      }
      if (search) {
        const q = search.toLowerCase();
        const hay = `${inv.slug} ${inv.first_name || inv.firstName || ""} ${inv.second_name || inv.secondName || ""} ${inv.venue}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const invStart = (page - 1) * pageSize;
    const pagedInvs = filteredInvs.slice(invStart, invStart + pageSize).map((inv) => {
      const stats = rsvpMap.get(inv.id) ?? rsvpMap.get(inv.slug) ?? { total: 0, attending: 0 };
      return enrichInvitation(inv, stats, now);
    });

    const rsvpStart = (rsvpPage - 1) * rsvpPageSize;
    const pagedRsvps = allRsvps.slice(rsvpStart, rsvpStart + rsvpPageSize).map((r) => {
      if (r.invitations) return r;
      const match = allInvs.find((i) => i.id === r.invitation_id || i.slug === r.invitation_id);
      return match
        ? {
            ...r,
            invitations: {
              slug: match.slug,
              first_name: match.first_name || match.firstName || "",
              second_name: match.second_name || match.secondName || null,
            },
          }
        : r;
    });

    return NextResponse.json({
      isLive: false,
      databaseEngine: "Local JSON Store",
      databaseHost: "Local DB",
      supabaseUrl: "",
      envHealth: getEnvironmentHealth(),
      adSettings: localStore.getAdSettings(),
      serverTimestamp: nowIso,
      unsyncedCounts: { invitations: 0, rsvps: 0 },
      pagination: {
        page,
        pageSize,
        totalFilteredInvitations: filteredInvs.length,
        totalPages: Math.max(1, Math.ceil(filteredInvs.length / pageSize)),
        rsvpPage,
        rsvpPageSize,
        totalRsvpsCount: allRsvps.length,
        totalRsvpPages: Math.max(1, Math.ceil(allRsvps.length / rsvpPageSize)),
      },
      metrics,
      invitations: pagedInvs,
      rsvps: pagedRsvps,
    });
  }

  // Build filtered paginated query for invitations
  const buildInvQuery = (columns: string) => {
    let q = supabase
      .from("invitations")
      .select(columns, { count: "exact" })
      .order("created_at", { ascending: false });

    if (templateFilter !== "all") {
      q = q.ilike("template", resolveTemplateFilter(templateFilter));
    }
    if (planFilter !== "all" && ["starter", "signature", "keepsake"].includes(planFilter)) {
      if (planFilter === "starter") {
        q = q.or("plan.eq.starter,plan.is.null");
      } else {
        q = q.eq("plan", planFilter);
      }
    }
    if (statusFilter === "expired") {
      q = q.not("expires_at", "is", null).lt("expires_at", nowIso);
    } else if (statusFilter === "active") {
      q = q.or(`expires_at.is.null,expires_at.gte.${nowIso}`);
    }
    if (search) {
      const safeSearch = search.replace(/[,%()]/g, " ").trim();
      if (safeSearch) {
        q = q.or(
          `slug.ilike.%${safeSearch}%,first_name.ilike.%${safeSearch}%,second_name.ilike.%${safeSearch}%,venue.ilike.%${safeSearch}%`
        );
      }
    }
    return q;
  };

  const invStart = (page - 1) * pageSize;
  const rsvpStart = (rsvpPage - 1) * rsvpPageSize;

  const [rpcRes, initialInvPageRes, rsvpPageRes] = await Promise.all([
    supabase.rpc("get_admin_overview_metrics"),
    buildInvQuery(INVITATION_OVERVIEW_COLUMNS).range(invStart, invStart + pageSize - 1),
    supabase
      .from("rsvps")
      .select("id, invitation_id, name, guest_count, response, message, event_name, created_at, invitations(slug, first_name, second_name)", {
        count: "exact",
      })
      .order("created_at", { ascending: false })
      .range(rsvpStart, rsvpStart + rsvpPageSize - 1),
  ]);

  let invPageRes = initialInvPageRes;
  if (invPageRes.error) {
    console.error("[admin/overview] invitations query failed, retrying without owner_id:", invPageRes.error.message);
    invPageRes = await buildInvQuery(INVITATION_OVERVIEW_COLUMNS_FALLBACK).range(invStart, invStart + pageSize - 1);
  }

  const pageInvs = (invPageRes.data || []) as RawAdminInvitation[];
  const pageIds = pageInvs.map((i) => i.id).filter(Boolean);

  // Fetch RSVP counts only for the current page of invitations
  let pageRsvpCounts = new Map<string, { total: number; attending: number }>();
  if (pageIds.length > 0) {
    const { data: pageRsvps } = await supabase
      .from("rsvps")
      .select("invitation_id, response")
      .in("invitation_id", pageIds);
    pageRsvpCounts = buildRsvpCountsMap((pageRsvps || []) as Array<{ invitation_id: string; response: string }>);
  }

  const ownersMap = await resolveOwnersMap(supabase, pageInvs);

  const enrichedInvitations = pageInvs.map((inv) =>
    enrichInvitation(inv, pageRsvpCounts.get(inv.id) ?? { total: 0, attending: 0 }, now, ownersMap)
  );

  // Use SQL RPC metrics when deployed; gracefully fall back to lightweight column projection if not yet applied
  let metrics = !rpcRes.error && rpcRes.data ? rpcRes.data : null;
  if (!metrics) {
    const [allInvMetricsRes, allRsvpMetricsRes] = await Promise.all([
      supabase.from("invitations").select("id, slug, template, plan, views, views_by_place, expires_at"),
      supabase.from("rsvps").select("id, invitation_id, response"),
    supabase
      .from("app_settings")
      .select("value")
      .eq("key", "ad_settings")
      .maybeSingle(),
    ]);
    metrics = computeMetricsFromMemory(
      (allInvMetricsRes.data || []) as RawAdminInvitation[],
      (allRsvpMetricsRes.data || []) as RawAdminRsvp[]
    );
  }

  let adSettings = localStore.getAdSettings();
  try {
    const { data: adRow } = await supabase
      .from("app_settings")
      .select("value")
      .eq("key", "ad_settings")
      .maybeSingle();
    if (adRow?.value) {
      adSettings = sanitizeAdPlanSettings(adRow.value);
    }
  } catch {}

  // Detect un-synced localStore records
  const localInvs = localStore.getAllInvitations() as ExtendedInvitationRecord[];
  const localRsvps = localStore.getRsvps();
  let unsyncedInvCount = 0;
  let unsyncedRsvpCount = 0;

  if (localInvs.length > 0) {
    const localSlugs = localInvs.map((i) => (i.slug || "").toLowerCase()).filter(Boolean);
    const { data: existingSlugs } = await supabase.from("invitations").select("slug").in("slug", localSlugs);
    const seen = new Set((existingSlugs || []).map((r: { slug: string }) => r.slug.toLowerCase()));
    unsyncedInvCount = localSlugs.filter((s) => !seen.has(s)).length;
  }
  if (localRsvps.length > 0) {
    const localIds = localRsvps.map((r) => r.id).filter(Boolean);
    const { data: existingIds } = await supabase.from("rsvps").select("id").in("id", localIds);
    const seen = new Set((existingIds || []).map((r: { id: string }) => r.id));
    unsyncedRsvpCount = localIds.filter((id) => !seen.has(id)).length;
  }

  const totalFilteredInvitations = invPageRes.count ?? enrichedInvitations.length;
  const totalRsvpsCount = rsvpPageRes.count ?? (rsvpPageRes.data || []).length;

  return NextResponse.json({
    isLive,
    databaseEngine: "Supabase PostgreSQL (Live Production)",
    databaseHost: process.env.NEXT_PUBLIC_SUPABASE_URL || "Local DB",
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL || "",
    envHealth: getEnvironmentHealth(),
    adSettings,
    serverTimestamp: nowIso,
    unsyncedCounts: {
      invitations: unsyncedInvCount,
      rsvps: unsyncedRsvpCount,
    },
    pagination: {
      page,
      pageSize,
      totalFilteredInvitations,
      totalPages: Math.max(1, Math.ceil(totalFilteredInvitations / pageSize)),
      rsvpPage,
      rsvpPageSize,
      totalRsvpsCount,
      totalRsvpPages: Math.max(1, Math.ceil(totalRsvpsCount / rsvpPageSize)),
    },
    metrics,
    invitations: enrichedInvitations,
    rsvps: (rsvpPageRes.data || []) as RawAdminRsvp[],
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
      const { error } = await supabase.from("rsvps").delete().eq("id", rsvpId);
      if (error) {
        return NextResponse.json({ error: "Failed to delete RSVP." }, { status: 500, headers: rateLimit.headers });
      }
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
    const { error } = await supabase.from("invitations").delete().eq("slug", slug.toLowerCase());
    if (error) {
      return NextResponse.json({ error: "Failed to delete invitation." }, { status: 500, headers: rateLimit.headers });
    }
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
    const supabase = getSupabaseAdmin();
    let current = localStore.getAdSettings();
    if (supabase) {
      try {
        const { data: existingRow } = await supabase
          .from("app_settings")
          .select("value")
          .eq("key", "ad_settings")
          .maybeSingle();
        if (existingRow?.value) {
          current = sanitizeAdPlanSettings(existingRow.value);
        }
      } catch {}
    }

    const nextSettings = sanitizeAdPlanSettings({
      ...current,
      ...(body.adSettings || {}),
    });

    if (supabase) {
      const { error: upsertErr } = await supabase
        .from("app_settings")
        .upsert({ key: "ad_settings", value: nextSettings, updated_at: new Date().toISOString() }, { onConflict: "key" });
      if (upsertErr) {
        return NextResponse.json({ error: "Failed to save ad settings." }, { status: 500, headers: rateLimit.headers });
      }
      return NextResponse.json({ success: true, adSettings: nextSettings }, { headers: rateLimit.headers });
    }

    const saved = localStore.saveAdSettings(nextSettings);
    return NextResponse.json({ success: true, adSettings: saved }, { headers: rateLimit.headers });
  }

  if (action === "sync_local") {
    const supabase = getSupabaseAdmin();
    if (!supabase) {
      return NextResponse.json({ error: "Supabase is not configured." }, { status: 400, headers: rateLimit.headers });
    }

    const localInvs = localStore.getAllInvitations() as Array<ExtendedInvitationRecord & Record<string, unknown>>;
    const localRsvps = localStore.getRsvps();
    const localSlugs = Array.from(
      new Set(localInvs.map((i) => (i.slug || "").toLowerCase()).filter(Boolean))
    );

    const { data: existingInvs } =
      localSlugs.length > 0
        ? await supabase.from("invitations").select("id, slug").in("slug", localSlugs)
        : { data: [] };
    const slugToUuid = new Map<string, string>();
    const localIdToUuid = new Map<string, string>();

    for (const row of (existingInvs || []) as Array<{ id: string; slug: string }>) {
      slugToUuid.set(row.slug.toLowerCase(), row.id);
    }

    let syncedInvitations = 0;
    const errors: string[] = [];

    for (const inv of localInvs) {
      const slugKey = (inv.slug || "").toLowerCase();
      if (!slugKey) continue;

      const existingUuid = slugToUuid.get(slugKey);
      if (existingUuid) {
        if (inv.id) localIdToUuid.set(String(inv.id), existingUuid);
        continue;
      }

      const payload = {
        slug: slugKey,
        event_type: (inv.event_type as string) || inv.eventType || "Wedding",
        first_name: (inv.first_name as string) || inv.firstName || "Guest",
        second_name: (inv.second_name as string | null) ?? inv.secondName ?? null,
        age: inv.age ?? null,
        date: inv.date || new Date().toISOString().slice(0, 10),
        time: inv.time || "18:00:00",
        venue: inv.venue || "TBD",
        address: inv.address || "",
        maps: inv.maps ?? null,
        message: inv.message || "",
        template: inv.template || "Elegant Gold",
        plan: (inv.plan || "starter").toLowerCase(),
        expires_at: inv.expires_at ?? null,
        views: Number(inv.views) || 0,
        views_by_place: inv.viewsByPlace || {},
      };

      const { data: inserted, error } = await supabase
        .from("invitations")
        .insert(payload)
        .select("id, slug")
        .single();

      if (error || !inserted) {
        errors.push(`Invitation ${slugKey}: ${error?.message || "insert failed"}`);
      } else {
        syncedInvitations += 1;
        slugToUuid.set(slugKey, inserted.id);
        if (inv.id) localIdToUuid.set(String(inv.id), inserted.id);
      }
    }

    let syncedRsvps = 0;
    if (localRsvps.length > 0) {
      const localRsvpIds = localRsvps.map((r) => r.id).filter(Boolean);
      const { data: existingRsvps } = await supabase.from("rsvps").select("id").in("id", localRsvpIds);
      const seenRsvpIds = new Set((existingRsvps || []).map((r: { id: string }) => r.id));

      for (const rsvp of localRsvps) {
        if (seenRsvpIds.has(rsvp.id)) continue;
        const resolvedInvId =
          localIdToUuid.get(rsvp.invitation_id) ||
          slugToUuid.get(rsvp.invitation_id.toLowerCase());

        if (!resolvedInvId) {
          errors.push(`RSVP ${rsvp.id}: could not resolve invitation ${rsvp.invitation_id}`);
          continue;
        }

        const { error } = await supabase.from("rsvps").insert({
          id: rsvp.id,
          invitation_id: resolvedInvId,
          name: rsvp.name,
          guest_count: Math.max(1, Number(rsvp.guest_count) || 1),
          response: rsvp.response || "attending",
          event_name: rsvp.event_name ?? null,
          message: rsvp.message || "",
          checked_in: Boolean(rsvp.checked_in),
          created_at: rsvp.created_at || new Date().toISOString(),
        });

        if (error) {
          errors.push(`RSVP ${rsvp.id}: ${error.message}`);
        } else {
          syncedRsvps += 1;
        }
      }
    }

    return NextResponse.json(
      { success: true, syncedInvitations, syncedRsvps, errors },
      { headers: rateLimit.headers }
    );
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
    const { data: inv, error: fetchErr } = await supabase
      .from("invitations")
      .select("expires_at, plan")
      .eq("slug", slug.toLowerCase())
      .single();
    if (fetchErr || !inv) {
      return NextResponse.json({ error: "Invitation not found in database." }, { status: 404, headers: rateLimit.headers });
    }
    const currentExpiry = inv.expires_at ? new Date(inv.expires_at).getTime() : Date.now();
    const newExpiry = new Date(Math.max(Date.now(), currentExpiry) + days * 86400000).toISOString();
    const nextPlan = !inv.plan || inv.plan === "starter" ? "signature" : inv.plan;
    const { error: updateErr } = await supabase
      .from("invitations")
      .update({ expires_at: newExpiry, plan: nextPlan })
      .eq("slug", slug.toLowerCase());
    if (updateErr) {
      return NextResponse.json({ error: "Failed to extend invitation validity." }, { status: 500, headers: rateLimit.headers });
    }
    return NextResponse.json({ success: true, expiresAt: newExpiry, plan: nextPlan }, { headers: rateLimit.headers });
  }

  return NextResponse.json({ success: true, expiresAt: localExpiry }, { headers: rateLimit.headers });
}
