import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { createSupabaseServerClient } from "@/lib/supabase/auth-server";
import { invitationToClient } from "@/lib/invitations";
import { localStore, type ExtendedInvitationRecord } from "@/lib/local-store";
import { verifyAdminAuth } from "@/lib/admin-auth";
import { canAccessInvitation, computePlanExpiryIso, resolveAllowedPlan, type InvitationPlan } from "@/lib/auth-guards";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { sanitizeImageUrl, sanitizeSlug, sanitizeText, sanitizeUrl, sanitizeUpi, sanitizePhone } from "@/lib/sanitize";
import { canUseCustomDomain, canUseWhiteLabel, isValidCustomDomain, normalizeHostname } from "@/lib/domains";

function extractPlaceFromHeaders(headers: Headers): string {
  const city = headers.get("x-vercel-ip-city") || headers.get("cf-ipcity");
  const country = headers.get("x-vercel-ip-country") || headers.get("cf-ipcountry") || "India";
  return city ? `${city}, ${country}` : country === "IN" ? "India" : country;
}

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug: rawSlug } = await params;
  const slug = sanitizeSlug(rawSlug);
  const place = extractPlaceFromHeaders(request.headers);

  const ip = getClientIp(request);
  const rateLimit = checkRateLimit(`invite-get:${ip}`, { windowMs: 60 * 1000, max: 120 });
  if (!rateLimit.success) {
    return NextResponse.json(
      { error: "Too many requests. Please slow down." },
      { status: 429, headers: rateLimit.headers }
    );
  }

  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data, error } = await supabase.from("invitations").select("*").eq("slug", slug.toLowerCase()).maybeSingle();
    if (error) {
      return NextResponse.json({ error: "Failed to load invitation." }, { status: 500, headers: rateLimit.headers });
    }
    if (!data) {
      return NextResponse.json({ error: "Invitation not found." }, { status: 404, headers: rateLimit.headers });
    }
    const { error: rpcErr } = await supabase.rpc("increment_invitation_views", {
      p_slug: slug.toLowerCase(),
      p_place: place,
    });
    if (rpcErr) {
      await supabase.from("invitations").update({ views: (data.views || 0) + 1 }).eq("id", data.id);
    }
    const currentPlaces =
      data.views_by_place && typeof data.views_by_place === "object"
        ? { ...(data.views_by_place as Record<string, number>) }
        : {};
    currentPlaces[place] = (Number(currentPlaces[place]) || 0) + 1;
    return NextResponse.json(
      invitationToClient({ ...data, views: (data.views || 0) + 1, views_by_place: currentPlaces }),
      { headers: rateLimit.headers }
    );
  }

  const local = localStore.getInvitationBySlug(slug);
  if (!local) {
    return NextResponse.json({ error: "Invitation not found." }, { status: 404, headers: rateLimit.headers });
  }
  localStore.incrementViews(slug, null, place);
  return NextResponse.json(invitationToClient(local), { headers: rateLimit.headers });
}

export async function PATCH(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const ip = getClientIp(request);
  const rateLimit = checkRateLimit(`invite-patch:${ip}`, { windowMs: 10 * 60 * 1000, max: 30 });
  if (!rateLimit.success) {
    return NextResponse.json(
      { error: "Too many update requests. Please wait a few minutes." },
      { status: 429, headers: rateLimit.headers }
    );
  }

  const { slug: rawSlug } = await params;
  const slug = sanitizeSlug(rawSlug);

  let rawBody: Record<string, unknown>;
  try {
    const bodyText = await request.text();
    if (Buffer.byteLength(bodyText, "utf8") > 2 * 1024 * 1024) {
      return NextResponse.json({ error: "Payload too large (max 2MB)." }, { status: 413, headers: rateLimit.headers });
    }
    rawBody = JSON.parse(bodyText) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400, headers: rateLimit.headers });
  }

  if (!rawBody || typeof rawBody !== "object") {
    return NextResponse.json({ error: "Invalid payload." }, { status: 400, headers: rateLimit.headers });
  }

  // 1. Verify Authentication & Authorization
  const supabase = getSupabaseAdmin();
  const isAdmin = await verifyAdminAuth(request);

  let userId: string | null = null;
  let existingPlanFromDb: string | null = null;
  let existingExpiryFromDb: string | null = null;
  let existingDateFromDb: string | null = null;
  if (supabase) {
    const authClient = await createSupabaseServerClient();
    const { data: { user } } = await authClient.auth.getUser();
    userId = user?.id || null;

    if (!isAdmin && !userId) {
      return NextResponse.json({ error: "Authentication required to update invitation." }, { status: 401, headers: rateLimit.headers });
    }

    // Check ownership & expiry in Supabase
    const { data: existingInvite } = await supabase
      .from("invitations")
      .select("id, owner_id, expires_at, plan, date")
      .eq("slug", slug.toLowerCase())
      .maybeSingle();

    if (!existingInvite) {
      return NextResponse.json({ error: "Invitation not found." }, { status: 404, headers: rateLimit.headers });
    }

    existingPlanFromDb = existingInvite.plan || null;
    existingExpiryFromDb = existingInvite.expires_at || null;
    existingDateFromDb = existingInvite.date || null;
    if (!canAccessInvitation(existingInvite.owner_id, userId, isAdmin, false)) {
      return NextResponse.json({ error: "Access denied. You do not own this invitation." }, { status: 403, headers: rateLimit.headers });
    }
    if (!isAdmin && existingInvite.expires_at && new Date(existingInvite.expires_at).getTime() < Date.now()) {
      return NextResponse.json(
        { error: "This invitation has expired and cannot be modified. Please renew or contact support." },
        { status: 410, headers: rateLimit.headers }
      );
    }
  } else {
    // Check local store ownership and expiry when Supabase is not configured
    const localTarget = localStore.getInvitationBySlug(slug);
    if (!localTarget) {
      return NextResponse.json({ error: "Invitation not found." }, { status: 404, headers: rateLimit.headers });
    }
    if (!canAccessInvitation(localTarget.owner_id, userId, isAdmin, true)) {
      return NextResponse.json({ error: "Access denied. You do not own this invitation." }, { status: 403, headers: rateLimit.headers });
    }
    if (!isAdmin && localTarget.expires_at && new Date(localTarget.expires_at).getTime() < Date.now()) {
      return NextResponse.json(
        { error: "This invitation has expired and cannot be modified." },
        { status: 410, headers: rateLimit.headers }
      );
    }
    existingPlanFromDb = localTarget.plan || null;
    existingExpiryFromDb = localTarget.expires_at || null;
    existingDateFromDb = localTarget.date || null;
  }

  // 2. Strict Whitelist & Input Sanitization (mapping to snake_case schema)
  const sanitizedUpdates: Partial<ExtendedInvitationRecord> = {};

  const firstNameInput = rawBody.first_name ?? rawBody.firstName;
  if (typeof firstNameInput === "string") sanitizedUpdates.first_name = sanitizeText(firstNameInput, 80);

  const secondNameInput = rawBody.second_name ?? rawBody.secondName;
  if (typeof secondNameInput === "string") sanitizedUpdates.second_name = sanitizeText(secondNameInput, 80);

  const eventTypeInput = rawBody.event_type ?? rawBody.eventType;
  if (typeof eventTypeInput === "string") sanitizedUpdates.event_type = sanitizeText(eventTypeInput, 50);

  if (typeof rawBody.date === "string") {
    const rawDate = rawBody.date.trim();
    const parsed = new Date(rawDate);
    const minDate = new Date(Date.now() - 90 * 86400000);
    const maxDate = new Date(Date.now() + 5 * 365 * 86400000);
    if (isNaN(parsed.getTime()) || parsed < minDate || parsed > maxDate) {
      return NextResponse.json(
        { error: "Date must be a valid celebration date within the next 5 years." },
        { status: 400, headers: rateLimit.headers }
      );
    }
    sanitizedUpdates.date = sanitizeText(rawDate, 30);
  }
  if (typeof rawBody.time === "string" && rawBody.time.trim()) {
    const cleanTime = sanitizeText(rawBody.time.trim(), 30);
    if (!/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(cleanTime)) {
      return NextResponse.json(
        { error: "Time must be in valid 24-hour HH:MM format." },
        { status: 400, headers: rateLimit.headers }
      );
    }
    sanitizedUpdates.time = cleanTime;
  }
  if (typeof rawBody.venue === "string") sanitizedUpdates.venue = sanitizeText(rawBody.venue, 150);
  if (typeof rawBody.address === "string") sanitizedUpdates.address = sanitizeText(rawBody.address, 300);
  if (typeof rawBody.message === "string") sanitizedUpdates.message = sanitizeText(rawBody.message, 1500);
  if (typeof rawBody.template === "string") sanitizedUpdates.template = sanitizeText(rawBody.template, 50);

  let resolvedPlanUpdate: InvitationPlan | null = null;
  const planInput = rawBody.plan;
  if (typeof planInput === "string" && isAdmin) {
    resolvedPlanUpdate = resolveAllowedPlan(planInput, isAdmin);
    sanitizedUpdates.plan = resolvedPlanUpdate;
  }

  const expiresInput = rawBody.expires_at ?? rawBody.expiresAt;
  if (typeof expiresInput === "string" && isAdmin) {
    const parsedExpiry = new Date(expiresInput);
    if (!isNaN(parsedExpiry.getTime())) {
      sanitizedUpdates.expires_at = parsedExpiry.toISOString();
    }
  } else if (resolvedPlanUpdate && resolvedPlanUpdate !== "starter" && isAdmin) {
    const effectiveDate = sanitizedUpdates.date || existingDateFromDb;
    const effectiveExpiry = existingExpiryFromDb;
    sanitizedUpdates.expires_at = computePlanExpiryIso(
      resolvedPlanUpdate,
      effectiveDate,
      effectiveExpiry
    );
  }

  const layoutInput = rawBody.layout_type ?? rawBody.layoutType;
  if (typeof layoutInput === "string") {
    const l = layoutInput.toLowerCase().trim();
    if (
      [
        "classic",
        "cinematic",
        "cartoon",
        "royalscroll",
        "magazine",
        "watercolor",
        "kinetic",
        "glassmorphic",
        "polaroid",
        "botanical3d",
        "neonoir",
      ].includes(l)
    ) {
      sanitizedUpdates.layout_type = l;
    }
  }

  const dressCodeInput = rawBody.dress_code ?? rawBody.dressCode;
  if (typeof dressCodeInput === "string") sanitizedUpdates.dress_code = sanitizeText(dressCodeInput, 100);

  const travelInfoInput = rawBody.travel_info ?? rawBody.travelInfo;
  if (typeof travelInfoInput === "string") sanitizedUpdates.travel_info = sanitizeText(travelInfoInput, 500);

  if ("maps" in rawBody) sanitizedUpdates.maps = sanitizeUrl(rawBody.maps);

  const coverInput = rawBody.cover_photo_url ?? rawBody.coverPhotoUrl;
  if (coverInput !== undefined) sanitizedUpdates.cover_photo_url = sanitizeImageUrl(coverInput);

  const musicInput = rawBody.music_url ?? rawBody.musicUrl;
  if (musicInput !== undefined) sanitizedUpdates.music_url = sanitizeUrl(musicInput);

  const registryInput = rawBody.registry_url ?? rawBody.registryUrl;
  if (registryInput !== undefined) sanitizedUpdates.registry_url = sanitizeUrl(registryInput);

  const shagunInput = rawBody.shagun_upi ?? rawBody.shagunUpi;
  if (shagunInput !== undefined) sanitizedUpdates.shagun_upi = sanitizeUpi(shagunInput);

  if ("contact" in rawBody) sanitizedUpdates.contact = sanitizePhone(rawBody.contact);

  const effectivePlan =
    sanitizedUpdates.plan || existingPlanFromDb || "starter";

  const customDomainInput = rawBody.custom_domain ?? rawBody.customDomain;
  if (customDomainInput !== undefined) {
    if (customDomainInput === null || customDomainInput === "") {
      sanitizedUpdates.custom_domain = null;
    } else if (typeof customDomainInput === "string") {
      if (!isAdmin && !canUseCustomDomain(effectivePlan)) {
        return NextResponse.json(
          { error: "Custom domains require the Signature or Keepsake plan." },
          { status: 403, headers: rateLimit.headers }
        );
      }
      const normalizedDomain = normalizeHostname(customDomainInput);
      if (!isValidCustomDomain(normalizedDomain)) {
        return NextResponse.json(
          { error: "Please enter a valid domain name (e.g. aaravandmeera.com)." },
          { status: 400, headers: rateLimit.headers }
        );
      }
      const localConflict = localStore
        .getAllInvitations()
        .find((inv) => inv.slug !== slug && normalizeHostname(inv.custom_domain) === normalizedDomain);
      if (localConflict) {
        return NextResponse.json(
          { error: "This custom domain is already linked to another invitation." },
          { status: 409, headers: rateLimit.headers }
        );
      }
      if (supabase) {
        const { data: domainConflict } = await supabase
          .from("invitations")
          .select("slug")
          .ilike("custom_domain", normalizedDomain)
          .neq("slug", slug.toLowerCase())
          .maybeSingle();
        if (domainConflict) {
          return NextResponse.json(
            { error: "This custom domain is already linked to another invitation." },
            { status: 409, headers: rateLimit.headers }
          );
        }
      }
      sanitizedUpdates.custom_domain = normalizedDomain;
    }
  }

  const whiteLabelInput = rawBody.white_label ?? rawBody.whiteLabel;
  if (typeof whiteLabelInput === "boolean") {
    if (whiteLabelInput && !isAdmin && !canUseWhiteLabel(effectivePlan)) {
      return NextResponse.json(
        { error: "White-labeling requires the Keepsake plan." },
        { status: 403, headers: rateLimit.headers }
      );
    }
    sanitizedUpdates.white_label = whiteLabelInput;
  }

  const galleryInput = rawBody.gallery_urls ?? rawBody.galleryUrls;
  if (Array.isArray(galleryInput)) {
    sanitizedUpdates.gallery_urls = galleryInput
      .map((url) => sanitizeImageUrl(url))
      .filter((url): url is string => Boolean(url))
      .slice(0, 20);
  }

  if (Array.isArray(rawBody.events)) {
    sanitizedUpdates.events = rawBody.events
      .slice(0, 10)
      .map((ev) => ({
        name: sanitizeText(ev?.name, 80),
        date: sanitizeText(ev?.date, 30),
        time: sanitizeText(ev?.time, 30),
        venue: sanitizeText(ev?.venue, 150),
        address: sanitizeText(ev?.address, 200),
        maps: sanitizeUrl(ev?.maps) || "",
      }));
  }

  // Update Supabase when configured
  if (supabase) {
    const dbUpdates: Record<string, unknown> = { ...sanitizedUpdates };
    let updateRes = await supabase
      .from("invitations")
      .update(dbUpdates)
      .eq("slug", slug.toLowerCase())
      .select()
      .maybeSingle();

    let attempts = 0;
    while (updateRes.error && (updateRes.error.code === "PGRST204" || updateRes.error.code === "42703") && attempts < 10) {
      attempts++;
      const missingColMatch = updateRes.error.message.match(/Could not find the '([^']+)' column/i);
      if (missingColMatch && missingColMatch[1] && missingColMatch[1] in dbUpdates) {
        delete dbUpdates[missingColMatch[1]];
      } else {
        const coreKeys = ["event_type", "first_name", "second_name", "age", "date", "time", "venue", "address", "maps", "message", "template", "plan", "expires_at"];
        Object.keys(dbUpdates).forEach((k) => {
          if (!coreKeys.includes(k)) delete dbUpdates[k];
        });
      }
      if (Object.keys(dbUpdates).length === 0) {
        updateRes = { data: null, error: null, count: null, status: 200, statusText: "OK" };
        break;
      }
      updateRes = await supabase
        .from("invitations")
        .update(dbUpdates)
        .eq("slug", slug.toLowerCase())
        .select()
        .maybeSingle();
    }

    const { data, error } = updateRes;
    if (error) {
      console.error("Supabase invitation update failed:", error.message);
      return NextResponse.json(
        { error: `Failed to update invitation in database: ${error.message}` },
        { status: 500, headers: rateLimit.headers }
      );
    }
    if (data) {
      return NextResponse.json(invitationToClient({ ...data, ...sanitizedUpdates }), { headers: rateLimit.headers });
    }
    return NextResponse.json({ error: "Invitation not found." }, { status: 404, headers: rateLimit.headers });
  }

  const localUpdated = localStore.updateInvitation(slug, sanitizedUpdates);
  if (!localUpdated) {
    return NextResponse.json({ error: "Invitation not found" }, { status: 404, headers: rateLimit.headers });
  }
  return NextResponse.json(invitationToClient(localUpdated), { headers: rateLimit.headers });
}
