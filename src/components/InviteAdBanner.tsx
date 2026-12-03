"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import Script from "next/script";
import { getAdSenseConfig, isAdEligiblePlan, isDemoInviteSlug } from "@/lib/ads";

declare global {
  interface Window {
    adsbygoogle?: Array<Record<string, unknown>>;
  }
}

type InviteAdBannerProps = {
  plan?: string | null;
  whiteLabel?: boolean | null;
  slug: string;
  /** Server-resolved eligibility (admin plan toggle, expiry, and substantive content check). */
  adsAllowed?: boolean;
};

/**
 * Renders a single responsive Google AdSense unit at the bottom of eligible free-tier invitations.
 * Paid plans, white-label invitations, demo previews, expired pages, and thin pages never load AdSense scripts.
 */
export default function InviteAdBanner({
  plan,
  whiteLabel,
  slug,
  adsAllowed,
}: InviteAdBannerProps) {
  const pushedRef = useRef(false);
  const { publisherId, inviteSlotId } = getAdSenseConfig();

  const isDemo = isDemoInviteSlug(slug);
  const planAllowed =
    typeof adsAllowed === "boolean"
      ? adsAllowed && !whiteLabel
      : isAdEligiblePlan(plan, whiteLabel);
  const shouldShow =
    !isDemo &&
    planAllowed &&
    Boolean(publisherId) &&
    Boolean(inviteSlotId);

  useEffect(() => {
    if (!shouldShow || pushedRef.current) return;
    pushedRef.current = true;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // Ad blockers or script load timing may prevent adsbygoogle push
    }
  }, [shouldShow]);

  if (!shouldShow) return null;

  return (
    <aside
      aria-label="Sponsored advertisement"
      style={{
        width: "min(680px, calc(100% - 24px))",
        maxWidth: "100%",
        boxSizing: "border-box",
        overflow: "hidden",
        margin: "24px auto 8px",
        padding: "12px 12px 14px",
        borderRadius: "16px",
        border: "1px solid rgba(140, 130, 117, 0.2)",
        background: "rgba(255, 255, 255, 0.55)",
        textAlign: "center",
      }}
    >
      <Script
        id="google-adsense-script"
        async
        strategy="afterInteractive"
        src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(publisherId)}`}
        crossOrigin="anonymous"
      />
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "8px",
          fontSize: "10px",
          letterSpacing: "0.1em",
          textTransform: "uppercase",
          color: "#8c8275",
          marginBottom: "8px",
        }}
      >
        <span>Sponsored</span>
        <Link
          href="/privacy"
          style={{
            color: "#8c8275",
            textDecoration: "underline",
            textTransform: "none",
            letterSpacing: "0.02em",
          }}
        >
          Privacy &amp; Ad Choices
        </Link>
      </div>
      <ins
        className="adsbygoogle"
        style={{ display: "block", width: "100%", minHeight: "90px" }}
        data-ad-client={publisherId}
        data-ad-slot={inviteSlotId}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </aside>
  );
}
