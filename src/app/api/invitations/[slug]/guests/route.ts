import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { createSupabaseServerClient } from "@/lib/supabase/auth-server";
import { verifyAdminAuth } from "@/lib/admin-auth";
import { canAccessInvitation } from "@/lib/auth-guards";
import { localStore, type LocalManualGuest } from "@/lib/local-store";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { sanitizePhone, sanitizeSlug, sanitizeText } from "@/lib/sanitize";

type Context = { params: Promise<{ slug: string }> };

async function authorize(request: Request, slug: string) {
  const isAdmin = await verifyAdminAuth(request);
  const supabase = getSupabaseAdmin();

  if (!supabase) {
    const invitation = localStore.getInvitationBySlug(slug);
    if (!invitation) return { error: "Invitation not found.", status: 404 as const };
    return { invitation, supabase: null };
  }

  const authClient = await createSupabaseServerClient();
  const { data: { user } } = await authClient.auth.getUser();
  if (!isAdmin && !user) return { error: "Authentication required.", status: 401 as const };

  const { data: invitation, error } = await supabase
    .from("invitations")
    .select("id, owner_id")
    .eq("slug", slug)
    .maybeSingle();
  if (error) return { error: "Could not load invitation.", status: 500 as const };
  if (!invitation) return { error: "Invitation not found.", status: 404 as const };
  if (!canAccessInvitation(invitation.owner_id, user?.id, isAdmin, false)) {
    return { error: "Access denied.", status: 403 as const };
  }
  return { invitation, supabase };
}

function normalizeRows(value: unknown): LocalManualGuest[] | null {
  if (!Array.isArray(value) || value.length > 2000) return null;
  const result: LocalManualGuest[] = [];
  const seenPhones = new Set<string>();

  for (const row of value) {
    if (!row || typeof row !== "object") return null;
    const input = row as Record<string, unknown>;
    const name = sanitizeText(input.name, 80);
    const phone = sanitizePhone(input.phone).replace(/\D/g, "");
    const guestCount = Number(input.guests);
    if (!name || phone.length < 10 || phone.length > 15 || !Number.isInteger(guestCount) || guestCount < 1 || guestCount > 100) {
      return null;
    }
    if (seenPhones.has(phone)) return null;
    seenPhones.add(phone);

    const status = ["Confirmed", "Maybe", "Declined", "Pending"].includes(String(input.status))
      ? input.status as LocalManualGuest["status"]
      : "Pending";
    result.push({
      id: crypto.randomUUID(),
      name,
      phone,
      group: sanitizeText(input.group, 80) || "Friends",
      guests: guestCount,
      meal: sanitizeText(input.meal, 80) || "Not specified",
      status,
      checkedIn: Boolean(input.checkedIn),
      event: typeof input.event === "string" ? sanitizeText(input.event, 120) : undefined,
    });
  }
  return result;
}

export async function GET(request: Request, { params }: Context) {
  const ip = getClientIp(request);
  const limit = await checkRateLimit(`manual-guests-get:${ip}`, { windowMs: 60_000, max: 60 });
  if (!limit.success) return NextResponse.json({ error: "Too many requests." }, { status: 429, headers: limit.headers });

  const slug = sanitizeSlug((await params).slug);
  const auth = await authorize(request, slug);
  if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status, headers: limit.headers });

  if (!auth.supabase) {
    return NextResponse.json(localStore.getManualGuests(slug), { headers: limit.headers });
  }
  const { data, error } = await auth.supabase
    .from("manual_guests")
    .select("id, name, phone, group_name, guest_count, meal, status, checked_in, event")
    .eq("invitation_id", auth.invitation.id)
    .order("created_at", { ascending: true });
  if (error) return NextResponse.json({ error: "Could not load guest list." }, { status: 500, headers: limit.headers });

  return NextResponse.json((data || []).map((guest: Record<string, unknown>) => ({
    id: guest.id,
    name: guest.name,
    phone: guest.phone,
    group: guest.group_name,
    guests: guest.guest_count,
    meal: guest.meal,
    status: guest.status,
    checkedIn: guest.checked_in,
    event: guest.event,
  })), { headers: limit.headers });
}

export async function PUT(request: Request, { params }: Context) {
  const ip = getClientIp(request);
  const limit = await checkRateLimit(`manual-guests-put:${ip}`, { windowMs: 60_000, max: 30 });
  if (!limit.success) return NextResponse.json({ error: "Too many requests." }, { status: 429, headers: limit.headers });

  const slug = sanitizeSlug((await params).slug);
  const auth = await authorize(request, slug);
  if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status, headers: limit.headers });

  let body: unknown;
  try {
    const raw = await request.text();
    if (Buffer.byteLength(raw, "utf8") > 1_000_000) {
      return NextResponse.json({ error: "Guest list is too large." }, { status: 413, headers: limit.headers });
    }
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Invalid guest list." }, { status: 400, headers: limit.headers });
  }
  const guests = normalizeRows((body as { guests?: unknown } | null)?.guests);
  if (!guests) return NextResponse.json({ error: "Guest list contains invalid entries." }, { status: 400, headers: limit.headers });

  if (!auth.supabase) {
    localStore.replaceManualGuests(slug, guests);
    return NextResponse.json({ ok: true, count: guests.length }, { headers: limit.headers });
  }

  const { error } = await auth.supabase.rpc("replace_manual_guests", {
    p_invitation_id: auth.invitation.id,
    p_rows: guests,
  });
  if (error) return NextResponse.json({ error: "Could not save guest list." }, { status: 500, headers: limit.headers });
  return NextResponse.json({ ok: true, count: guests.length }, { headers: limit.headers });
}
