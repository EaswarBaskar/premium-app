import { ImageResponse } from "next/og";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { localStore } from "@/lib/local-store";
import { isSafeExternalUrl } from "@/lib/sanitize";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

type OgInvitationData = {
  first_name?: string;
  second_name?: string | null;
  date?: string;
  event_type?: string;
  template?: string;
  venue?: string;
  cover_photo_url?: string | null;
};

const SUPPORTED_DATA_URL_RE = /^data:image\/(jpeg|jpg|png|gif);base64,/i;

async function resolveCoverPhoto(url?: string | null): Promise<string | null> {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  if (SUPPORTED_DATA_URL_RE.test(trimmed)) {
    return trimmed;
  }

  if (!isSafeExternalUrl(trimmed)) {
    return null;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 2500);
  try {
    const res = await fetch(trimmed, { signal: controller.signal });
    if (!res.ok) return null;
    const mime = (res.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
    if (mime !== "image/jpeg" && mime !== "image/jpg" && mime !== "image/png" && mime !== "image/gif") {
      return null;
    }
    const buf = Buffer.from(await res.arrayBuffer());
    return `data:${mime};base64,${buf.toString("base64")}`;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export default async function OpenGraphImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = getSupabaseAdmin();
  let data: OgInvitationData | null = null;
  if (supabase) {
    try {
      const res = await supabase
        .from("invitations")
        .select("first_name, second_name, date, event_type, template, venue, cover_photo_url")
        .eq("slug", slug.toLowerCase())
        .maybeSingle();
      data = res.data;
    } catch {}
  }
  if (!data) {
    data = localStore.getInvitationBySlug(slug);
  }

  const name = data
    ? data.event_type === "Birthday" || !data.second_name
      ? data.first_name || "Your invitation"
      : `${data.first_name} & ${data.second_name}`
    : "Your invitation";
  const eventType = data?.event_type || "Celebration";
  const parsedDate = data?.date ? new Date(`${data.date}T12:00:00`) : null;
  const date =
    parsedDate && !Number.isNaN(parsedDate.getTime())
      ? new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric" }).format(parsedDate)
      : "A moment worth sharing";
  const venue = data?.venue || "";

  const palette =
    data?.template === "Tamil Heritage"
      ? { background: "#7a1220", color: "#fff3d9", accent: "#b8861b", muted: "#f3c6a5" }
      : data?.template === "Temple Kalyanam"
        ? { background: "#25080e", color: "#fbeccb", accent: "#f2c14e", muted: "#f3c6a5" }
        : { background: "#263b33", color: "#ede7dc", accent: "#d4b77d", muted: "#bdc9be" };

  const photoSrc = await resolveCoverPhoto(data?.cover_photo_url);

  if (photoSrc) {
    return new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "row",
            background: palette.background,
            color: palette.color,
            fontFamily: "serif",
          }}
        >
          <div
            style={{
              width: "460px",
              height: "100%",
              display: "flex",
              padding: "28px",
            }}
          >
            <img
              src={photoSrc}
              alt={name}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                borderRadius: "16px",
                border: `2px solid ${palette.accent}`,
              }}
            />
          </div>
          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              padding: "48px 56px 48px 20px",
            }}
          >
            <div style={{ color: palette.accent, fontSize: 22, letterSpacing: 6, textTransform: "uppercase" }}>
              {eventType} Invitation
            </div>
            <div style={{ fontSize: 64, lineHeight: 1.1, marginTop: 22 }}>{name}</div>
            <div style={{ fontSize: 28, marginTop: 24, color: palette.accent }}>{date}</div>
            {venue ? (
              <div style={{ fontSize: 22, marginTop: 12, color: palette.muted }}>{venue}</div>
            ) : null}
            <div
              style={{
                display: "flex",
                marginTop: 36,
                fontSize: 18,
                color: palette.muted,
                letterSpacing: 2,
              }}
            >
              View Schedule · Maps · RSVP on Inviterax
            </div>
          </div>
        </div>
      ),
      { ...size }
    );
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: palette.background,
          color: palette.color,
          fontFamily: "serif",
          padding: "48px",
          textAlign: "center",
        }}
      >
        <div style={{ color: palette.accent, fontSize: 24, letterSpacing: 8, textTransform: "uppercase" }}>
          {eventType} Invitation
        </div>
        <div style={{ fontSize: 74, marginTop: 28 }}>{name}</div>
        <div style={{ fontSize: 30, marginTop: 24, color: palette.accent }}>{date}</div>
        {venue ? (
          <div style={{ fontSize: 22, marginTop: 14, color: palette.muted }}>{venue}</div>
        ) : null}
        <div style={{ fontSize: 18, marginTop: 32, color: palette.muted, letterSpacing: 2 }}>
          Inviterax · View Schedule, Maps & RSVP
        </div>
      </div>
    ),
    { ...size }
  );
}
