import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { createSupabaseServerClient } from "@/lib/supabase/auth-server";
import { invitationToClient } from "@/lib/invitations";
import { localStore } from "@/lib/local-store";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { canAccessInvitation } from "@/lib/auth-guards";
import { sanitizeSlug } from "@/lib/sanitize";

export async function GET(request: Request) {
  const ip = getClientIp(request);
  const rateLimit = await checkRateLimit(`invitations-mine:${ip}`, { windowMs: 60 * 1000, max: 60 });
  if (!rateLimit.success) {
    return NextResponse.json(
      { error: "Too many requests. Please slow down." },
      { status: 429, headers: rateLimit.headers }
    );
  }

  const { searchParams } = new URL(request.url);
  const rawSlug = searchParams.get("slug");
  const requestedSlug = rawSlug ? sanitizeSlug(rawSlug) : null;

  const supabase = getSupabaseAdmin();
  const authClient = await createSupabaseServerClient();
  const { data: { user } } = await authClient.auth.getUser();

  // 1. If in local demo mode (Supabase not configured)
  if (!supabase) {
    if (requestedSlug) {
      const inv = localStore.getInvitationBySlug(requestedSlug);
      if (inv) {
        if (inv.owner_id && inv.owner_id !== "local-user") {
          return NextResponse.json(
            { error: "Access denied. You do not own this invitation." },
            { status: 403, headers: rateLimit.headers }
          );
        }
        return NextResponse.json(invitationToClient(inv), { headers: rateLimit.headers });
      }
    }
    const local = localStore.getLatestInvitation();
    return NextResponse.json(local ? invitationToClient(local) : null, { headers: rateLimit.headers });
  }

  // Supabase is configured: user must be authenticated to access their host dashboard
  if (!user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401, headers: rateLimit.headers });
  }

  // 2. If a specific slug is requested (from /dashboard?slug=... or localStorage)
  if (requestedSlug) {
    const { data, error } = await supabase.from("invitations").select("*").eq("slug", requestedSlug).maybeSingle();
    if (error) {
      return NextResponse.json({ error: "Failed to load invitation." }, { status: 500, headers: rateLimit.headers });
    }
    if (data) {
      // Enforce fail-closed ownership check: do NOT allow reading or claiming unowned/other invitations
      if (!canAccessInvitation(data.owner_id, user.id, false, false)) {
        return NextResponse.json(
          { error: "Access denied. You do not own this invitation." },
          { status: 403, headers: rateLimit.headers }
        );
      }
      return NextResponse.json(invitationToClient(data), { headers: rateLimit.headers });
    }
    return NextResponse.json(null, { headers: rateLimit.headers });
  }

  // 3. No specific slug requested: look for the latest invitation owned by this user in Supabase
  const { data, error } = await supabase
    .from("invitations")
    .select("*")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!error && data) {
    return NextResponse.json(invitationToClient(data), { headers: rateLimit.headers });
  }

  // 4. User has no invitations yet.
  return NextResponse.json(null, { headers: rateLimit.headers });
}
