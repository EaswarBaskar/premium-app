"use client";

import React from "react";
import dynamic from "next/dynamic";
import type { Invite } from "@/app/invite/[slug]/InviteClient";

const CinematicMicrositeLayout = dynamic(
  () => import("@/components/layouts/CinematicMicrositeLayout"),
  { ssr: false, loading: () => <PreviewLoading label="Cinematic Microsite" /> }
);
const CartoonCaricatureLayout = dynamic(
  () => import("@/components/layouts/CartoonCaricatureLayout"),
  { ssr: false, loading: () => <PreviewLoading label="Cartoon & Caricature" /> }
);
const RoyalScrollLayout = dynamic(
  () => import("@/components/layouts/RoyalScrollLayout"),
  { ssr: false, loading: () => <PreviewLoading label="Rajwadi Farman" /> }
);
const MagazineEditorialLayout = dynamic(
  () => import("@/components/layouts/MagazineEditorialLayout"),
  { ssr: false, loading: () => <PreviewLoading label="Haute Magazine" /> }
);
const WatercolorRomanceLayout = dynamic(
  () => import("@/components/layouts/WatercolorRomanceLayout"),
  { ssr: false, loading: () => <PreviewLoading label="Watercolor Romance" /> }
);
const KineticEditorialLayout = dynamic(
  () => import("@/components/layouts/KineticEditorialLayout"),
  { ssr: false, loading: () => <PreviewLoading label="Kinetic Editorial" /> }
);
const AuroraGlassLayout = dynamic(
  () => import("@/components/layouts/AuroraGlassLayout"),
  { ssr: false, loading: () => <PreviewLoading label="Aurora Glass" /> }
);
const ScrapbookPolaroidLayout = dynamic(
  () => import("@/components/layouts/ScrapbookPolaroidLayout"),
  { ssr: false, loading: () => <PreviewLoading label="Scrapbook Polaroid" /> }
);
const FloatingBotanicalsLayout = dynamic(
  () => import("@/components/layouts/FloatingBotanicalsLayout"),
  { ssr: false, loading: () => <PreviewLoading label="Floating Botanicals" /> }
);
const MidnightAfterpartyLayout = dynamic(
  () => import("@/components/layouts/MidnightAfterpartyLayout"),
  { ssr: false, loading: () => <PreviewLoading label="Midnight Afterparty" /> }
);

function PreviewLoading({ label }: { label: string }) {
  return (
    <div
      style={{
        height: "100%",
        minHeight: "360px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: "13px",
        color: "#7a6f61",
        background: "#fbf8f1",
      }}
    >
      Loading {label} preview...
    </div>
  );
}

function dateLabel(date: string) {
  const value = new Date(`${date}T12:00:00`);
  return Number.isNaN(value.getTime())
    ? "Date to be announced"
    : new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric" }).format(value);
}

function timeLabel(time: string) {
  const value = new Date(`2026-01-01T${time || "19:00"}`);
  return Number.isNaN(value.getTime())
    ? "Time to be announced"
    : new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit" }).format(value);
}

export interface WizardLivePreviewProps {
  invite: Invite;
  onOpenFullPreview?: () => void;
}

/**
 * Renders a scaled, scrollable live preview of the selected non-classic
 * invitation architecture inside the wizard's preview column.
 */
export default function WizardLivePreview({
  invite,
  onOpenFullPreview,
}: WizardLivePreviewProps) {
  const activeLayout = (invite.layoutType || "classic").toLowerCase().replace(/[^a-z0-9]/g, "");
  const displayName =
    invite.eventType === "Birthday"
      ? invite.firstName
      : `${invite.firstName} & ${invite.secondName}`;
  const targetDate = `${invite.date || "2026-11-28"}T${invite.time || "19:00"}`;
  const noopOrFull = () => onOpenFullPreview?.();

  const sharedProps = {
    invite,
    displayName,
    onRsvpClick: noopOrFull,
    onCalendarClick: noopOrFull,
    onShagunClick: noopOrFull,
    dateLabel,
    timeLabel,
    targetDate,
  };

  return (
    <div
      data-lenis-prevent="true"
      aria-label="Live invitation architecture preview"
      style={{
        width: "100%",
        maxWidth: "420px",
        height: "450px",
        overflowY: "auto",
        overflowX: "hidden",
        borderRadius: "16px",
        border: "1px solid rgba(180, 148, 91, 0.35)",
        boxShadow: "0 18px 40px rgba(24, 20, 15, 0.12)",
        background: "#faf7f0",
        marginBottom: "18px",
        position: "relative",
        overscrollBehavior: "contain",
      }}
    >
      <div style={{ zoom: 0.72, width: "100%" }}>
        {activeLayout === "cinematic" ? (
          <CinematicMicrositeLayout {...sharedProps} />
        ) : activeLayout === "cartoon" ? (
          <CartoonCaricatureLayout {...sharedProps} />
        ) : activeLayout === "royalscroll" ? (
          <RoyalScrollLayout {...sharedProps} />
        ) : activeLayout === "watercolor" ? (
          <WatercolorRomanceLayout {...sharedProps} />
        ) : activeLayout === "kinetic" ? (
          <KineticEditorialLayout {...sharedProps} />
        ) : activeLayout === "glassmorphic" ? (
          <AuroraGlassLayout {...sharedProps} />
        ) : activeLayout === "polaroid" ? (
          <ScrapbookPolaroidLayout {...sharedProps} />
        ) : activeLayout === "botanical3d" ? (
          <FloatingBotanicalsLayout {...sharedProps} />
        ) : activeLayout === "neonoir" ? (
          <MidnightAfterpartyLayout {...sharedProps} />
        ) : (
          <MagazineEditorialLayout {...sharedProps} />
        )}
      </div>
    </div>
  );
}
