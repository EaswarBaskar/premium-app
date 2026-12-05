"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { CalendarDays, Check, ChevronLeft, Copy, Download, ExternalLink, Gift, Heart, MailOpen, MapPin, MessageSquare, PhoneCall, Printer, Send, Share2, Sparkles, Volume2, VolumeX } from "lucide-react";
import { toPng } from "html-to-image";
import { motion } from "framer-motion";
import styles from "./invite.module.css";
import ThreeCelebrationScene from "@/components/ThreeCelebrationScene";
import EnvelopeOpening from "@/components/EnvelopeOpening";
import MobileQuickDock from "@/components/MobileQuickDock";
import ShagunModal from "@/components/ShagunModal";
import LuxuryTimeline from "@/components/LuxuryTimeline";
import HeartLoader from "@/components/HeartLoader";
import CinematicMicrositeLayout from "@/components/layouts/CinematicMicrositeLayout";
import CartoonCaricatureLayout from "@/components/layouts/CartoonCaricatureLayout";
import RoyalScrollLayout from "@/components/layouts/RoyalScrollLayout";
import MagazineEditorialLayout from "@/components/layouts/MagazineEditorialLayout";
import WatercolorRomanceLayout from "@/components/layouts/WatercolorRomanceLayout";
import KineticEditorialLayout from "@/components/layouts/KineticEditorialLayout";
import AuroraGlassLayout from "@/components/layouts/AuroraGlassLayout";
import ScrapbookPolaroidLayout from "@/components/layouts/ScrapbookPolaroidLayout";
import FloatingBotanicalsLayout from "@/components/layouts/FloatingBotanicalsLayout";
import MidnightAfterpartyLayout from "@/components/layouts/MidnightAfterpartyLayout";
import ExportStudioModal from "@/components/ExportStudioModal";
import InviteAdBanner from "@/components/InviteAdBanner";
import { sanitizeUrl } from "@/lib/sanitize";
import { resolveThemeKey } from "@/lib/templatePresets";

export type Invite = { id?: string; slug?: string; eventType: string; firstName: string; secondName: string; age?: string; date: string; time: string; venue: string; address: string; maps: string; message: string; contact?: string; template?: string; plan?: string; coverPhotoUrl?: string; galleryUrls?: string[]; events?: InviteEvent[]; dressCode?: string; travelInfo?: string; musicUrl?: string; shagunUpi?: string; registryUrl?: string; expiresAt?: number; views?: number; viewsByPlace?: Record<string, number>; layoutType?: string; customDomain?: string; whiteLabel?: boolean };
export type InviteEvent = { name: string; date: string; time: string; venue: string; address?: string; maps?: string };
export type Wish = { id: string; name: string; message: string; createdAt: string };

function themeName(template = "Elegant Gold") {
  return resolveThemeKey(template);
}

export const STATIONERY_THEMES = [
  { id: "royalIndian", label: "Palace Wedding", icon: "👑" },
  { id: "templeKalyanam", label: "South Indian Temple", icon: "🪔" },
  { id: "islamicNikah", label: "Islamic Nikah", icon: "☪️" },
  { id: "christianWedding", label: "Christian Wedding", icon: "✝️" },
  { id: "destinationGoa", label: "Destination Goa", icon: "🌴" },
  { id: "bollywoodLuxury", label: "Bollywood Luxury", icon: "★" },
  { id: "gardenFloral", label: "Floral Premium", icon: "🌿" },
  { id: "modernIvory", label: "Minimal Luxury", icon: "✧" },
  { id: "watercolorRomance", label: "Watercolor Romance", icon: "🎨" },
  { id: "kineticEditorial", label: "Kinetic Editorial", icon: "⚡" },
  { id: "auroraGlass", label: "Aurora Glass", icon: "◈" },
  { id: "scrapbookPolaroid", label: "Scrapbook Polaroid", icon: "📸" },
  { id: "floatingBotanicals", label: "Floating Botanicals", icon: "❦" },
  { id: "midnightAfterparty", label: "Midnight Afterparty", icon: "🥂" },
  { id: "elegantGold", label: "Elegant Gold", icon: "✦" },
];

export const LAYOUT_OPTIONS = [
  { id: "classic", label: "Classic Stationery", icon: "💌" },
  { id: "cinematic", label: "Cinematic Microsite", icon: "🎬" },
  { id: "cartoon", label: "Cartoon & Doodle", icon: "🎨" },
  { id: "royalscroll", label: "Rajwadi Scroll", icon: "📜" },
  { id: "magazine", label: "Haute Magazine", icon: "✨" },
  { id: "watercolor", label: "Watercolor Romance", icon: "❀" },
  { id: "kinetic", label: "Kinetic Editorial", icon: "⚡" },
  { id: "glassmorphic", label: "Aurora Glass", icon: "◈" },
  { id: "polaroid", label: "Scrapbook Polaroid", icon: "📸" },
  { id: "botanical3d", label: "Floating Botanicals", icon: "🌿" },
  { id: "neonoir", label: "Midnight Afterparty", icon: "🥂" },
];

function formatPhone(phone?: string) {
  if (!phone) return "+91 98765 43210";
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
  if (digits.length === 12 && digits.startsWith("91")) return `+91 ${digits.slice(2, 7)} ${digits.slice(7)}`;
  return phone.startsWith("+") ? phone : `+91 ${phone}`;
}
function waPhone(phone?: string) {
  if (!phone) return "919876543210";
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  return digits;
}
function callPhone(phone?: string) {
  if (!phone) return "+919876543210";
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) return `+91${digits}`;
  return digits.startsWith("+") ? digits : `+${digits}`;
}

function dateLabel(date: string) { const value = new Date(`${date}T12:00:00`); return Number.isNaN(value.getTime()) ? "Date to be announced" : new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric" }).format(value); }
function timeLabel(time: string) { const value = new Date(`2026-01-01T${time || "19:00"}`); return Number.isNaN(value.getTime()) ? "Time to be announced" : new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit" }).format(value); }
function icsText(value: string) { return value.replace(/[\\,;\n]/g, (match) => match === "\n" ? "\\n" : `\\${match}`); }
function formatWishDate(dateStr?: string) {
  if (!dateStr) return "Just now";
  try {
    const d = new Date(dateStr);
    return Number.isNaN(d.getTime())
      ? "Just now"
      : new Intl.DateTimeFormat("en-IN", { month: "short", day: "numeric" }).format(d);
  } catch {
    return "Just now";
  }
}
function calendarValue(value: Date) { return value.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, ""); }

export default function InviteClient({
  invite,
  slug,
  initialWishes = [],
  adsAllowed,
  previewMode = false,
  onClosePreview,
}: {
  invite: Invite;
  slug: string;
  initialWishes?: Wish[];
  adsAllowed?: boolean;
  previewMode?: boolean;
  onClosePreview?: () => void;
}) {
  const searchParams = useSearchParams();
  const guestName = (searchParams.get("guest") || searchParams.get("g") || "").trim();
  const paramTheme = searchParams.get("theme")?.trim() || "";
  const [userTheme, setUserTheme] = useState<string | null>(null);
  const [shareUrl, setShareUrl] = useState("");
  const [showCover, setShowCover] = useState(true);

  useEffect(() => {
    if (previewMode) return;
    try {
      if (sessionStorage.getItem(`traxva_opened_${slug}`) === "true") {
        queueMicrotask(() => setShowCover(false));
      }
    } catch {}
  }, [slug, previewMode]);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlayingMusic, setIsPlayingMusic] = useState(false);

  function toggleMusic() {
    if (!audioRef.current) return;
    if (isPlayingMusic) {
      audioRef.current.pause();
      setIsPlayingMusic(false);
    } else {
      audioRef.current.play().then(() => setIsPlayingMusic(true)).catch(() => {});
    }
  }
  const [showRsvp, setShowRsvp] = useState(false);
  const [sent, setSent] = useState(false);
  const [confetti, setConfetti] = useState(false);
  const [rsvpError, setRsvpError] = useState("");
  const [isSubmittingRsvp, setIsSubmittingRsvp] = useState(false);
  const [rsvp, setRsvp] = useState({ name: guestName, guestCount: "1", response: "attending", eventName: "", message: "" });
  const [remaining, setRemaining] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0, arrived: false });
  const [expired, setExpired] = useState(false);
  const [isCelebrationConcluded, setIsCelebrationConcluded] = useState(false);
  const isHostView = searchParams.get("view") === "host";
  const [wishes, setWishes] = useState<Wish[]>(initialWishes);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [showContactHost, setShowContactHost] = useState(false);
  const [showShagunModal, setShowShagunModal] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [showRsvpHint, setShowRsvpHint] = useState(false);
  const [hintDismissed, setHintDismissed] = useState(false);
  const [showExportStudio, setShowExportStudio] = useState(false);
  const [userLayout, setUserLayout] = useState<string | null>(null);
  const cardRef = useRef<HTMLElement>(null);
  const exportCardRef = useRef<HTMLDivElement>(null);

  async function downloadCard() {
    if (!exportCardRef.current && !cardRef.current) return;
    setDownloading(true);
    try {
      const target = exportCardRef.current || cardRef.current;
      if (!target) return;
      // Guarantee settled layout & fonts
      await new Promise((resolve) => setTimeout(resolve, 80));
      const dataUrl = await toPng(target, {
        pixelRatio: 2,
        cacheBust: false,
        skipFonts: true,
      });
      const link = document.createElement("a");
      link.download = `${slug}-invitation.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error("Failed to export card image", err);
      window.print();
    } finally {
      setDownloading(false);
    }
  }
  const displayName = invite.eventType === "Birthday" ? invite.firstName : `${invite.firstName} & ${invite.secondName}`;
  const isFamilyEvent = ["wedding", "engagement", "reception"].includes((invite.eventType || "").toLowerCase());
  const contactLabel = isFamilyEvent ? "Contact family" : "Get in touch";
  const isDemo = searchParams.get("demo") === "true" || searchParams.get("view") === "demo";
  const canExport = isHostView || previewMode || isDemo;
  const theme = isDemo
    ? (userTheme || (paramTheme ? themeName(paramTheme) : themeName(invite.template)))
    : themeName(invite.template);

  function handleSelectTheme(themeId: string) {
    if (!isDemo) return;
    setUserTheme(themeId);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("theme", themeId);
      window.history.replaceState({}, "", url.toString());
    }
  }

  const rawLayout = isDemo
    ? (userLayout || searchParams.get("layout") || invite.layoutType || "classic")
    : (invite.layoutType || searchParams.get("layout") || "classic");
  const activeLayout = (rawLayout || "classic").toLowerCase().replace(/[^a-z0-9]/g, "");

  function handleSelectLayout(layoutId: string) {
    if (!isDemo) return;
    setUserLayout(layoutId);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("layout", layoutId);
      window.history.replaceState({}, "", url.toString());
    }
  }
  const events = invite.events?.length ? invite.events : [{ name: invite.eventType, date: invite.date, time: invite.time, venue: invite.venue, address: invite.address, maps: invite.maps }];
  const copy = {
    open: "Tap to open your invitation",
    invited: "YOU'RE INVITED",
    rsvp: "RSVP now",
    respond: "Will you join us?",
    save: "SAVE THE DATE",
    together: "Together with their families",
    date: "Date",
    time: "Time",
    venue: "Venue",
    directions: "Directions",
    calendar: "Add to calendar",
    yes: "Yes",
    maybe: "Maybe",
    no: "Can't come",
    name: "Your name",
    guests: "Number of guests",
    message: "Message",
    send: "Send RSVP",
  };
  useEffect(() => { const timer = window.setTimeout(() => setShareUrl(window.location.href), 0); return () => window.clearTimeout(timer); }, []);

  const isDemoInvite = slug.toLowerCase() === "demo" || slug.toLowerCase().startsWith("demo-");
  const rsvpEnabled = previewMode || isDemoInvite || Boolean(invite.plan && invite.plan.toLowerCase() !== "starter");

  useEffect(() => {
    if (!rsvpEnabled || showCover || hintDismissed || showRsvp || sent) return;
    const timer = window.setTimeout(() => {
      setShowRsvpHint(true);
    }, 10000);
    return () => window.clearTimeout(timer);
  }, [rsvpEnabled, showCover, hintDismissed, showRsvp, sent]);

  function dismissHint() {
    setShowRsvpHint(false);
    setHintDismissed(true);
  }

  function handleHintConfirm() {
    setShowRsvpHint(false);
    setHintDismissed(true);
    setShowRsvp(true);
  }

  useEffect(() => { const tick = () => { const difference = new Date(`${invite.date}T${invite.time || "19:00"}`).getTime() - Date.now(); setRemaining(difference <= 0 || Number.isNaN(difference) ? { days: 0, hours: 0, minutes: 0, seconds: 0, arrived: true } : { days: Math.floor(difference / 86400000), hours: Math.floor(difference / 3600000) % 24, minutes: Math.floor(difference / 60000) % 60, seconds: Math.floor(difference / 1000) % 60, arrived: false }); }; tick(); const timer = window.setInterval(tick, 1000); return () => window.clearInterval(timer); }, [invite.date, invite.time]);
  useEffect(() => { const timer = window.setTimeout(() => setExpired(Boolean(invite.expiresAt && invite.expiresAt < Date.now())), 0); return () => window.clearTimeout(timer); }, [invite.expiresAt]);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (!invite.date) return;
      const eventTime = new Date(`${invite.date}T23:59:59`).getTime();
      if (!isNaN(eventTime) && eventTime + 3 * 86400000 < Date.now()) {
        setIsCelebrationConcluded(true);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [invite.date]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setRsvpError("");
    if (previewMode) {
      setSent(true);
      setConfetti(true);
      window.setTimeout(() => setConfetti(false), 2600);
      if (rsvp.message && rsvp.message.trim()) {
        setWishes((prev) => [
          {
            id: crypto.randomUUID(),
            name: rsvp.name.trim() || "Guest Preview",
            message: rsvp.message.trim(),
            createdAt: new Date().toISOString(),
          },
          ...prev,
        ]);
      }
      return;
    }
    setIsSubmittingRsvp(true);
    try {
      const response = await fetch(`/api/invitations/${encodeURIComponent(slug)}/rsvp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...rsvp, eventName: rsvp.eventName || events[0]?.name }),
      });
      if (!response.ok) {
        const body = await response.json();
        setRsvpError(body.error || "Could not send RSVP.");
        return;
      }
      setSent(true);
      setConfetti(true);
      window.setTimeout(() => setConfetti(false), 2600);
      if (rsvp.message && rsvp.message.trim()) {
        setWishes((prev) => [
          {
            id: crypto.randomUUID(),
            name: rsvp.name.trim(),
            message: rsvp.message.trim(),
            createdAt: new Date().toISOString(),
          },
          ...prev,
        ]);
      }
    } catch {
      setRsvpError("Could not send RSVP.");
    } finally {
      setIsSubmittingRsvp(false);
    }
  }
  function addToCalendar() { const eventsIcs = events.map((event, index) => { const start = new Date(`${event.date}T${event.time || "19:00"}`); const end = new Date(start.getTime() + 2 * 60 * 60 * 1000); return ["BEGIN:VEVENT", `UID:invite7-${slug}-${index}@invite7.in`, `DTSTAMP:${calendarValue(new Date())}`, `DTSTART:${calendarValue(start)}`, `DTEND:${calendarValue(end)}`, `SUMMARY:${icsText(`${displayName} · ${event.name}`)}`, `LOCATION:${icsText(`${event.venue}, ${event.address || ""}`)}`, `DESCRIPTION:${icsText(invite.message)}`, "END:VEVENT"].join("\r\n"); }).join("\r\n"); const calendar = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Inviterax//Invitation//EN", eventsIcs, "END:VCALENDAR"].join("\r\n"); const url = URL.createObjectURL(new Blob([calendar], { type: "text/calendar;charset=utf-8" })); const link = document.createElement("a"); link.href = url; link.download = `${invite.firstName}-events.ics`; link.click(); URL.revokeObjectURL(url); }
  if (expired) {
    const supportWa = (process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP || "").replace(/\D/g, "");
    const reactivateMsg = `Hi Inviterax team! My invitation "${displayName}" (slug: ${slug}, event date: ${invite.date}) has expired. Can you tell me about reactivation?`;
    return (
      <main className={styles.expired}>
        <div className={styles.expiredCard}>
          <div className={styles.kicker}>Inviterax</div>
          <h1>This invitation<br /><em>has expired.</em></h1>
          <p>The invitation link is no longer active.</p>
          <div style={{ display: "flex", flexDirection: "column", gap: "12px", alignItems: "center" }}>
            <a
              href={supportWa
                ? `https://wa.me/${supportWa}?text=${encodeURIComponent(reactivateMsg)}`
                : `mailto:support@traxva.in?subject=${encodeURIComponent("Invitation reactivation")}&body=${encodeURIComponent(reactivateMsg)}`}
              target="_blank"
              rel="noreferrer"
              style={{ background: "#a7553f" }}
            >
              Host? Ask about reactivation <Send size={14} />
            </a>
            <Link href="/">Create your own invitation <Send size={14} /></Link>
          </div>
        </div>
      </main>
    );
  }
  return <main className={styles.invitePage} data-theme={theme}>
    <ThreeCelebrationScene variant="ambient" speed={0.8} />
    {confetti && <div className={styles.confetti} aria-hidden="true">{Array.from({ length: 24 }, (_, index) => <i key={index} />)}</div>}

    {invite.musicUrl && (
      <audio
        ref={audioRef}
        src={invite.musicUrl}
        preload="none"
        loop
        onPlay={() => setIsPlayingMusic(true)}
        onPause={() => setIsPlayingMusic(false)}
      />
    )}

    {showCover && (
      <EnvelopeOpening
        invite={invite}
        slug={slug}
        guestName={guestName}
        theme={theme}
        onOpenComplete={() => {
          queueMicrotask(() => setShowCover(false));
          setConfetti(true);
          window.setTimeout(() => setConfetti(false), 2800);
          if (audioRef.current && invite.musicUrl) {
            audioRef.current.play().then(() => setIsPlayingMusic(true)).catch(() => {});
          }
        }}
        onSkip={() => {
          queueMicrotask(() => setShowCover(false));
          try {
            sessionStorage.setItem(`traxva_opened_${slug}`, "true");
          } catch {}
        }}
      />
    )}

    {previewMode && (
      <aside className={styles.hostBanner} aria-label="Live Preview Mode" style={{ position: "sticky", top: 0, zIndex: 120 }}>
        <div className={styles.hostBannerInner}>
          <span>✨ <strong>Live Preview</strong> · This is how your guests will experience your invitation before publishing.</span>
          {onClosePreview && (
            <button type="button" onClick={onClosePreview} className={styles.hostBannerBtn} style={{ cursor: "pointer", border: 0 }}>
              ← Back to Editor
            </button>
          )}
        </div>
      </aside>
    )}

    {isHostView && !previewMode && (
      <aside className={styles.hostBanner} aria-label="Host Mode Preview">
        <div className={styles.hostBannerInner}>
          <span>👑 <strong>Host Preview Mode</strong> · You are viewing how guests experience this invitation.</span>
          <Link href={`/dashboard?slug=${encodeURIComponent(slug)}`} className={styles.hostBannerBtn}>
            Open Host Dashboard →
          </Link>
        </div>
      </aside>
    )}

    <div className={`${styles.petal} ${styles.petalOne}`}>✦</div><div className={`${styles.petal} ${styles.petalTwo}`}>✧</div><div className={`${styles.petal} ${styles.petalThree}`}>✦</div>
    <div className={styles.inviteBack}>
      {previewMode && onClosePreview ? (
        <button
          type="button"
          onClick={onClosePreview}
          style={{ display: "inline-flex", alignItems: "center", gap: "6px", background: "none", border: 0, color: "inherit", cursor: "pointer", padding: 0, font: "inherit" }}
        >
          <ChevronLeft size={15} />
          <Image src="/images/inviterax-logo.svg" alt="Inviterax" width={78} height={22} style={{ objectFit: "contain", height: "18px", width: "auto" }} />
        </button>
      ) : (
        <Link href="/" style={{ display: "inline-flex", alignItems: "center", gap: "6px", textDecoration: "none", color: "inherit" }}>
          <ChevronLeft size={15} />
          <Image src="/images/inviterax-logo.svg" alt="Inviterax" width={78} height={22} style={{ objectFit: "contain", height: "18px", width: "auto" }} />
        </Link>
      )}
      <span><Sparkles size={13} /> {guestName ? `Dear ${guestName}` : "A moment worth sharing"}</span>
      <div className={styles.topActions}>
        {canExport && (
          <button
            type="button"
            className={styles.exportStudioBtn}
            onClick={() => setShowExportStudio(true)}
            title="Multi-Format Export Studio (Reels, VIP Guest Cards, 300 DPI PDF)"
          >
            <Sparkles size={13} /> Export Studio
          </button>
        )}
        <button
          type="button"
          className={styles.replayEnvelopeBtn}
          onClick={() => setShowCover(true)}
          title="Replay Envelope Opening Animation"
        >
          <MailOpen size={13} /> Replay envelope
        </button>
        <button type="button" className={styles.downloadTopBtn} onClick={downloadCard} disabled={downloading}>
          <Download size={13} /> {downloading ? "Saving..." : "Save card image"}
        </button>
        {canExport && (
          <button type="button" className={styles.printTopBtn} onClick={() => window.print()}>
            <Printer size={13} /> Print / PDF
          </button>
        )}
      </div>
    </div>

    {/* Interactive Switcher Bar - ONLY in Demo / Showcase Mode */}
    {isDemo && (
      <div className={styles.layoutSwitcherBar} role="toolbar" aria-label="Demo Preview · Select Layout and Style">
        <div className={styles.layoutSwitcherHeader}>
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <Sparkles size={13} />
            <span>DEMO PREVIEW · CHOOSE INVITATION ARCHITECTURE:</span>
          </div>
          <span style={{ fontSize: "10px", color: "#8a662d", letterSpacing: "0.5px" }}>GUEST MODE: LOCKED TO HOST&apos;S CHOICE</span>
        </div>
        <div className={styles.switcherList} style={{ display: "flex", gap: "8px", overflowX: "auto", paddingBottom: "4px" }}>
          {LAYOUT_OPTIONS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`${styles.switcherPill} ${activeLayout === item.id ? styles.switcherPillActive : ""}`}
              onClick={() => handleSelectLayout(item.id)}
              title={`Switch layout to ${item.label}`}
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </div>

        {/* If Classic Stationery is active, also offer the 5 Stationery Foil Themes */}
        {activeLayout === "classic" && (
          <div style={{ borderTop: "1px dashed rgba(223, 183, 108, 0.4)", paddingTop: "8px", marginTop: "2px" }}>
            <div style={{ fontSize: "10px", fontWeight: 700, letterSpacing: "1px", color: "#666", marginBottom: "6px", textTransform: "uppercase" }}>
              Classic Stationery Foil Theme:
            </div>
            <div className={styles.switcherList} style={{ display: "flex", gap: "6px", overflowX: "auto" }}>
              {STATIONERY_THEMES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`${styles.switcherPill} ${theme === item.id ? styles.switcherPillActive : ""}`}
                  onClick={() => handleSelectTheme(item.id)}
                  title={`Switch style to ${item.label}`}
                >
                  <span>{item.icon}</span>
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    )}

    {activeLayout === "cinematic" ? (
      <CinematicMicrositeLayout
        invite={invite}
        displayName={displayName}
        onRsvpClick={rsvpEnabled ? () => setShowRsvp(true) : undefined}
        onCalendarClick={addToCalendar}
        onShagunClick={() => setShowShagunModal(true)}
        dateLabel={dateLabel}
        timeLabel={timeLabel}
        targetDate={`${invite.date}T${invite.time || "19:00"}`}
      />
    ) : activeLayout === "cartoon" ? (
      <CartoonCaricatureLayout
        invite={invite}
        displayName={displayName}
        onRsvpClick={rsvpEnabled ? () => setShowRsvp(true) : undefined}
        onCalendarClick={addToCalendar}
        onShagunClick={() => setShowShagunModal(true)}
        dateLabel={dateLabel}
        timeLabel={timeLabel}
        targetDate={`${invite.date}T${invite.time || "19:00"}`}
      />
    ) : activeLayout === "royalscroll" ? (
      <RoyalScrollLayout
        invite={invite}
        displayName={displayName}
        onRsvpClick={rsvpEnabled ? () => setShowRsvp(true) : undefined}
        onCalendarClick={addToCalendar}
        onShagunClick={() => setShowShagunModal(true)}
        dateLabel={dateLabel}
        timeLabel={timeLabel}
        targetDate={`${invite.date}T${invite.time || "19:00"}`}
      />
    ) : activeLayout === "magazine" ? (
      <MagazineEditorialLayout
        invite={invite}
        displayName={displayName}
        onRsvpClick={rsvpEnabled ? () => setShowRsvp(true) : undefined}
        onCalendarClick={addToCalendar}
        onShagunClick={() => setShowShagunModal(true)}
        dateLabel={dateLabel}
        timeLabel={timeLabel}
        targetDate={`${invite.date}T${invite.time || "19:00"}`}
      />
    ) : activeLayout === "watercolor" ? (
      <WatercolorRomanceLayout
        invite={invite}
        displayName={displayName}
        onRsvpClick={rsvpEnabled ? () => setShowRsvp(true) : undefined}
        onCalendarClick={addToCalendar}
        onShagunClick={() => setShowShagunModal(true)}
        dateLabel={dateLabel}
        timeLabel={timeLabel}
        targetDate={`${invite.date}T${invite.time || "19:00"}`}
      />
    ) : activeLayout === "kinetic" ? (
      <KineticEditorialLayout
        invite={invite}
        displayName={displayName}
        onRsvpClick={rsvpEnabled ? () => setShowRsvp(true) : undefined}
        onCalendarClick={addToCalendar}
        onShagunClick={() => setShowShagunModal(true)}
        dateLabel={dateLabel}
        timeLabel={timeLabel}
        targetDate={`${invite.date}T${invite.time || "19:00"}`}
      />
    ) : activeLayout === "glassmorphic" ? (
      <AuroraGlassLayout
        invite={invite}
        displayName={displayName}
        onRsvpClick={rsvpEnabled ? () => setShowRsvp(true) : undefined}
        onCalendarClick={addToCalendar}
        onShagunClick={() => setShowShagunModal(true)}
        dateLabel={dateLabel}
        timeLabel={timeLabel}
        targetDate={`${invite.date}T${invite.time || "19:00"}`}
      />
    ) : activeLayout === "polaroid" ? (
      <ScrapbookPolaroidLayout
        invite={invite}
        displayName={displayName}
        onRsvpClick={rsvpEnabled ? () => setShowRsvp(true) : undefined}
        onCalendarClick={addToCalendar}
        onShagunClick={() => setShowShagunModal(true)}
        dateLabel={dateLabel}
        timeLabel={timeLabel}
        targetDate={`${invite.date}T${invite.time || "19:00"}`}
      />
    ) : activeLayout === "botanical3d" ? (
      <FloatingBotanicalsLayout
        invite={invite}
        displayName={displayName}
        onRsvpClick={rsvpEnabled ? () => setShowRsvp(true) : undefined}
        onCalendarClick={addToCalendar}
        onShagunClick={() => setShowShagunModal(true)}
        dateLabel={dateLabel}
        timeLabel={timeLabel}
        targetDate={`${invite.date}T${invite.time || "19:00"}`}
      />
    ) : activeLayout === "neonoir" ? (
      <MidnightAfterpartyLayout
        invite={invite}
        displayName={displayName}
        onRsvpClick={rsvpEnabled ? () => setShowRsvp(true) : undefined}
        onCalendarClick={addToCalendar}
        onShagunClick={() => setShowShagunModal(true)}
        dateLabel={dateLabel}
        timeLabel={timeLabel}
        targetDate={`${invite.date}T${invite.time || "19:00"}`}
      />
    ) : (
      <>
        <section className={styles.modernInvite} ref={cardRef}><div className={styles.modernStory} style={invite.coverPhotoUrl ? { backgroundImage: `linear-gradient(#263b33dd,#263b33dd),url(${invite.coverPhotoUrl})`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}><div className={styles.storyBadge}><Sparkles size={14} /> {copy.save}</div><p className={styles.kicker}>{copy.invited}</p><p className={styles.together}>{copy.together}</p><h1>{displayName}</h1><p className={styles.inviteCopy}>{invite.eventType === "Birthday" ? `invite you to celebrate ${invite.age ? `their ${invite.age}th birthday` : "their birthday"}` : `joyfully invite you to celebrate their ${invite.eventType.toLowerCase()}`}</p><div className={styles.storyLine}><span /> {invite.date.split("-").reverse().join(" · ")} <span /></div><p className={styles.message}>{invite.message}</p><div className={styles.storyFooter}><span>THE INVITERAX EXPERIENCE</span><span>01 / 01</span></div></div>
      <div className={styles.modernInfo}>
        <div className={styles.infoTop}>
          <span className={styles.live}>
            <i /> LIVE INVITATION
          </span>
        </div>

        <div className={styles.details}>
              <div><CalendarDays size={17} /><span><small>{copy.date}</small><strong>{dateLabel(invite.date)}</strong></span></div>
              <div><Heart size={17} /><span><small>{copy.time}</small><strong>{timeLabel(invite.time)}</strong></span></div>
              <div><MapPin size={17} /><span><small>{copy.venue}</small><strong>{invite.venue}</strong><small>{invite.address}</small></span></div>
            </div>
            
            <div className={styles.guestActionsGrid}>
              {rsvpEnabled && (
                <button
                  type="button"
                  onClick={() => {
                    setShowRsvp(true);
                    setShowRsvpHint(false);
                    setHintDismissed(true);
                  }}
                  className={`${styles.guestBtn} ${styles.guestBtnPrimary} ${showRsvpHint ? styles.pulseGlow : ""}`}
                >
                  <Heart size={14} /> Confirm Attendance (RSVP)
                </button>
              )}
              {sanitizeUrl(invite.maps) && (
                <a href={sanitizeUrl(invite.maps)!} target="_blank" rel="noopener noreferrer" className={styles.guestBtn}>
                  <MapPin size={13} /> Directions
                </a>
              )}
              <button type="button" onClick={addToCalendar} className={styles.guestBtn}>
                <CalendarDays size={13} /> Add to calendar
              </button>
              <button type="button" onClick={() => setShowContactHost(true)} className={`${styles.guestBtn} ${styles.guestBtnContact}`}>
                <PhoneCall size={13} /> {contactLabel}
              </button>
            </div>
            {rsvpEnabled && (
              <p className={styles.rsvpExplainer}>
                ✍️ <strong>RSVP</strong> = Let the family know if you will be joining the celebration!
              </p>
            )}

            <div className={styles.modernCountdown}>
              <div>
                <small>COUNTING DOWN TO THE MOMENT</small>
                <strong>{remaining.arrived ? "Today is the day" : `${remaining.days} days to go`}</strong>
              </div>
              {!remaining.arrived && (
                <div className={styles.countdownUnits}>
                  <span>{String(remaining.hours).padStart(2, "0")}<small>hrs</small></span>
                  <span>{String(remaining.minutes).padStart(2, "0")}<small>min</small></span>
                  <span>{String(remaining.seconds).padStart(2, "0")}<small>sec</small></span>
                </div>
              )}
            </div>
      </div>
    </section>
    {events.length > 0 && (
      <LuxuryTimeline
        events={events}
        displayName={displayName}
        onRsvpEvent={rsvpEnabled ? (name) => {
          setRsvp((current) => ({ ...current, eventName: name }));
          setShowRsvp(true);
        } : undefined}
        globalDressCode={invite.dressCode}
      />
    )}
    {invite.galleryUrls?.length ? (
      <section className={styles.gallery}>
        <div className={styles.galleryTitle}>
          <span className={styles.kicker}>GALLERY</span>
          <h3>Captured Moments</h3>
        </div>
        <div className={styles.galleryGrid}>
          {invite.galleryUrls.map((url, i) => (
            <Image key={i} src={url} alt="Invitation gallery" width={600} height={450} unoptimized />
          ))}
        </div>
      </section>
    ) : null}
    {(invite.dressCode || invite.travelInfo || invite.musicUrl) && <section className={styles.guestExtras}>{invite.dressCode && <article><strong>What to wear</strong><p>{invite.dressCode}</p></article>}{invite.travelInfo && <article><strong>Travel & stay</strong><p>{invite.travelInfo}</p></article>}{invite.musicUrl && <article><strong>Set the mood</strong><audio controls src={invite.musicUrl} /></article>}</section>}
    {/* 🎁 Digital Shagun & Gift Registry Section */}
    {(invite.shagunUpi || invite.registryUrl) && (
      <section className={styles.shagunPanel}>
        <div className={styles.shagunBadge}><Gift size={15} /> BLESSINGS &amp; SHAGUN</div>
        <h3>Digital Shagun &amp; Blessings</h3>
        <p className={styles.shagunNote}>Your presence and heartfelt blessings are our greatest gift. For loved ones wishing to send Shagun or blessings digitally:</p>
        
        <div className={styles.shagunContent}>
          {invite.shagunUpi && (
            <div className={styles.upiCard}>
              <div className={styles.qrFrame}>
                <Image
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(`upi://pay?pa=${invite.shagunUpi}&pn=${encodeURIComponent(displayName)}&cu=INR`)}`}
                  alt="UPI QR Code for Shagun"
                  width={160}
                  height={160}
                  unoptimized
                  className={styles.upiQrImage}
                />
                <span className={styles.qrScanText}>Scan with any UPI App</span>
              </div>
              <div className={styles.upiDetails}>
                <span className={styles.upiLabel}>UPI ID:</span>
                <code className={styles.upiCode}>{invite.shagunUpi}</code>
                <div className={styles.upiButtons}>
                  <button
                    type="button"
                    onClick={() => setShowShagunModal(true)}
                    className={styles.payUpiBtn}
                    style={{ cursor: "pointer", border: 0 }}
                  >
                    <Gift size={13} /> Open Digital Shagun Box ✨
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(invite.shagunUpi!);
                      setCopiedUpi(true);
                      setTimeout(() => setCopiedUpi(false), 2000);
                    }}
                    className={styles.copyUpiBtn}
                  >
                    <Copy size={13} /> {copiedUpi ? "UPI ID Copied! ✓" : "Copy UPI ID"}
                  </button>
                  <a
                    href={`upi://pay?pa=${encodeURIComponent(invite.shagunUpi)}&pn=${encodeURIComponent(displayName)}&cu=INR`}
                    className={styles.payUpiBtn}
                  >
                    Pay via GPay / PhonePe / Paytm ↗
                  </a>
                </div>
              </div>
            </div>
          )}

          {sanitizeUrl(invite.registryUrl) && (
            <div className={styles.registryBox}>
              <div>
                <strong>Gift Wishlist &amp; Registry</strong>
                <small>Curated celebration gift registry.</small>
              </div>
              <a href={sanitizeUrl(invite.registryUrl)!} target="_blank" rel="noopener noreferrer" className={styles.registryBtn}>
                Browse Gift Registry <ExternalLink size={14} />
              </a>
            </div>
          )}
        </div>
      </section>
    )}
      </>
    )}

    {/* ✨ Live Wishes & Blessings Wall */}
    <section className={styles.wishesSection}>
      <div className={styles.wishesHeader}>
        <span className={styles.kicker}>GUESTBOOK</span>
        <h3>Warm Wishes &amp; Blessings</h3>
        <p>From beloved family &amp; friends</p>
      </div>

      {wishes.length > 0 ? (
        <div className={styles.wishesGrid}>
          {wishes.map((w) => (
            <article key={w.id} className={styles.wishCard}>
              <div className={styles.wishTop}>
                <strong className={styles.wishAuthor}>{w.name}</strong>
                <Heart size={14} className={styles.wishHeart} />
              </div>
              <p className={styles.wishMessage}>“{w.message}”</p>
              <span className={styles.wishTime}>
                {formatWishDate(w.createdAt)}
              </span>
            </article>
          ))}
        </div>
      ) : (
        <div className={styles.emptyWishes}>
          <p>No wishes yet. Be the first to send your blessings &amp; congratulations!</p>
        </div>
      )}

      {rsvpEnabled && (
        <button
          type="button"
          className={styles.leaveWishBtn}
          onClick={() => {
            setShowRsvp(true);
          }}
        >
          <MessageSquare size={14} /> Leave a Wish &amp; RSVP
        </button>
      )}
    </section>

    {shareUrl && (
      <section className={styles.qrPanel}>
        <Image src={`https://quickchart.io/qr?size=180&text=${encodeURIComponent(shareUrl)}`} alt="QR code for this invitation" width={180} height={180} unoptimized />
        <div>
          <strong>Share this invitation</strong>
          <small>Scan or share this link directly with family & friends.</small>
          <div style={{ display: "flex", gap: "10px", marginTop: "12px", flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(shareUrl);
                setCopiedLink(true);
                setTimeout(() => setCopiedLink(false), 2500);
              }}
            >
              <Share2 size={13} /> {copiedLink ? "Link copied! ✓" : "Copy link"}
            </button>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(`You're warmly invited! View invitation: ${shareUrl}`)}`}
              target="_blank"
              rel="noreferrer"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "7px",
                background: "#25D366",
                color: "#fff",
                padding: "12px 22px",
                borderRadius: "999px",
                fontSize: "13px",
                fontWeight: 500,
                textDecoration: "none"
              }}
            >
              Share on WhatsApp
            </a>
          </div>
        </div>
      </section>
    )}
    {!showCover && !previewMode && (
      <InviteAdBanner
        plan={invite.plan}
        whiteLabel={invite.whiteLabel}
        slug={slug}
        adsAllowed={adsAllowed}
      />
    )}
    <div className={styles.inviteFooter}>
      <div style={{ display: "inline-flex", alignItems: "center", gap: "8px", flexWrap: "wrap", justifyContent: "center" }}>
        <Image src="/images/inviterax-logo.svg" alt="Inviterax" width={85} height={25} style={{ objectFit: "contain", height: "19px", width: "auto" }} />
        <span style={{ color: "#d5cec3" }}>|</span>
        <span style={{ fontSize: "10px", color: "#8c8275", letterSpacing: "0.5px", textTransform: "uppercase" }}>A Product by</span>
        <a href="https://eantrax.com" target="_blank" rel="noreferrer" style={{ display: "inline-flex", alignItems: "center" }}>
          <Image src="/images/eantrax-logo.png" alt="Eantrax" width={70} height={10} style={{ objectFit: "contain", height: "11px", width: "auto" }} />
        </a>
      </div>
      <span>Made with feeling in India</span>
      <span>♥</span>
    </div>
    {rsvpEnabled && showRsvp && (
      <div className={styles.rsvpOverlay} onClick={() => setShowRsvp(false)}>
        <div className={styles.rsvpCard} role="dialog" aria-modal="true" aria-labelledby="rsvp-title" onClick={(e) => e.stopPropagation()}>
          <button className={styles.close} aria-label="Close RSVP" onClick={() => setShowRsvp(false)}>×</button>
          {isCelebrationConcluded ? (
            <div className={styles.sent}>
              <div style={{ background: "rgba(223, 183, 108, 0.15)", color: "#dfb76c" }}>✦</div>
              <h2>Celebration Concluded</h2>
              <p>RSVPs for this celebration are now closed as the event date has passed. Thank you for your heartfelt love and blessings!</p>
              <button onClick={() => setShowRsvp(false)}>Close</button>
            </div>
          ) : sent ? (
            <div className={styles.sent}>
              <div><Check /></div>
              <h2>Thank you for letting us know.</h2>
              <p>Your RSVP has been sent to {displayName}.</p>
              <button onClick={() => setShowRsvp(false)}>Close</button>
            </div>
          ) : (
            <>
              <div className={styles.kicker}>KINDLY RESPOND</div>
              <h2 id="rsvp-title">{copy.respond}</h2>
              <div className={styles.responseChoices}>
                {[["attending", "Yes, attending"], ["maybe", "Maybe"], ["declined", "Can't attend"]].map(([value, label]) => (
                  <button
                    type="button"
                    key={value}
                    className={rsvp.response === value ? styles.responseSelected : ""}
                    onClick={() => setRsvp({ ...rsvp, response: value })}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <form onSubmit={submit}>
                <label>
                  {copy.name}
                  <input
                    required
                    maxLength={80}
                    value={rsvp.name}
                    onChange={(event) => setRsvp({ ...rsvp, name: event.target.value })}
                    placeholder="e.g. Rahul Sharma & Family"
                  />
                </label>
                <label>
                  Number of guests attending
                  <select
                    value={rsvp.guestCount}
                    onChange={(event) => setRsvp({ ...rsvp, guestCount: event.target.value })}
                  >
                    <option value="1">1 guest</option>
                    <option value="2">2 guests</option>
                    <option value="3">3 guests</option>
                    <option value="4">4 guests</option>
                    <option value="5">5+ guests</option>
                  </select>
                </label>
                <label>
                  Warm wishes & message for {displayName} <span className={styles.optionalTag}>(Optional)</span>
                  <textarea
                    maxLength={500}
                    value={rsvp.message}
                    onChange={(event) => setRsvp({ ...rsvp, message: event.target.value })}
                    placeholder="Write your wishes, blessings, or a note for the family here (e.g. Heartiest congratulations! So excited to celebrate with you all!)..."
                    rows={3}
                  />
                  <span className={styles.commentPromptHint}>
                    💡 Share a loving blessing, congratulatory note, or message for the hosts.
                  </span>
                </label>
                {rsvpError && <p className={styles.formError} role="alert">{rsvpError}</p>}
                <button type="submit" disabled={isSubmittingRsvp}>
                  {isSubmittingRsvp ? "Sending RSVP..." : "Confirm & Send RSVP"} <Send size={15} />
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    )}

    {/* Contact Host Modal */}
    {showContactHost && (
      <div className={styles.rsvpOverlay} onClick={() => setShowContactHost(false)}>
        <div className={styles.rsvpCard} role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
          <button className={styles.close} aria-label="Close" onClick={() => setShowContactHost(false)}>×</button>
          <div className={styles.kicker}>{isFamilyEvent ? "FAMILY CONTACT" : "GET IN TOUCH"}</div>
          <h2>{isFamilyEvent ? "Get in touch with the family" : `Get in touch with ${displayName}`}</h2>
          <p style={{ color: "#746f68", fontSize: "14px", lineHeight: "1.6", margin: "10px 0 20px" }}>
            {isFamilyEvent
              ? "Have questions about timings, venue directions, or accommodations? Reach out directly:"
              : "Have questions about the celebration or need directions? Reach out directly:"}
          </p>
          <div style={{ display: "grid", gap: "10px" }}>
            <a
              href={`https://wa.me/${waPhone(invite.contact)}?text=${encodeURIComponent(`Hello ${displayName}! I received your invitation and had a quick question:`)}`}
              target="_blank"
              rel="noreferrer"
              className={styles.contactBtn}
              style={{ background: "#25D366", color: "#fff", textDecoration: "none" }}
            >
              <Share2 size={15} /> Chat on WhatsApp ({formatPhone(invite.contact)})
            </a>
            <a
              href={`tel:${callPhone(invite.contact)}`}
              className={styles.contactBtn}
              style={{ background: "var(--story-bg)", color: "var(--story-fg)", textDecoration: "none" }}
            >
              <PhoneCall size={15} /> {isFamilyEvent ? "Call Family" : "Call Host"} ({formatPhone(invite.contact)})
            </a>
          </div>
        </div>
      </div>
    )}

    {/* Hidden Container for Pristine Card Image Export (Zero Layout Shift, Zero Clipping) */}
    <div style={{ position: "fixed", top: 0, left: 0, width: 0, height: 0, overflow: "hidden", zIndex: -100, pointerEvents: "none" }}>
      <div
        ref={exportCardRef}
        className={styles.printableExportCard}
        data-theme={theme}
      >
        <div
          className={styles.exportStory}
          style={
            invite.coverPhotoUrl
              ? {
                  backgroundImage: `linear-gradient(#263b33dd,#263b33dd),url(${invite.coverPhotoUrl})`,
                  backgroundSize: "cover",
                  backgroundPosition: "center",
                }
              : undefined
          }
        >
          <div className={styles.exportBadge}>
            <Sparkles size={12} /> {copy.save}
          </div>
          <p className={styles.exportKicker}>{copy.invited}</p>
          <p className={styles.exportTogether}>{copy.together}</p>
          <h1 className={styles.exportTitle}>{displayName}</h1>
          <p className={styles.exportCopy}>
            {invite.eventType === "Birthday"
              ? `invite you to celebrate ${invite.age ? `their ${invite.age}th birthday` : "their birthday"}`
              : `joyfully invite you to celebrate their ${invite.eventType.toLowerCase()}`}
          </p>
          <div className={styles.exportDateLine}>
            <span /> {invite.date.split("-").reverse().join(" · ")} <span />
          </div>
          <p className={styles.exportMessage}>{invite.message}</p>
          <div className={styles.exportFooter}>
            <span>THE INVITERAX EXPERIENCE</span>
            <span>01 / 01</span>
          </div>
        </div>

        <div className={styles.exportInfo}>
          <div className={styles.exportInfoTop}>
            <span className={styles.exportKicker}>CELEBRATION DETAILS</span>
            <span className={styles.infoHeart}>♡</span>
          </div>

          <div className={styles.exportDetails}>
            <div className={styles.exportDetailItem}>
              <CalendarDays size={18} />
              <div>
                <small>{copy.date}</small>
                <strong>{dateLabel(invite.date)}</strong>
              </div>
            </div>
            <div className={styles.exportDetailItem}>
              <Heart size={18} />
              <div>
                <small>{copy.time}</small>
                <strong>{timeLabel(invite.time)}</strong>
              </div>
            </div>
            <div className={styles.exportDetailItem}>
              <MapPin size={18} />
              <div>
                <small>{copy.venue}</small>
                <strong>{invite.venue}</strong>
                <small>{invite.address}</small>
              </div>
            </div>
          </div>

          <div className={styles.exportGuestNote}>
            <p>“Kindly treat this as our personal invitation to celebrate with our family.”</p>
            <div className={styles.exportRsvpLine}>
              <span>RSVP & Info: <strong>{formatPhone(invite.contact)}</strong></span>
              {guestName && <small>Guest: <strong>{guestName}</strong></small>}
            </div>
          </div>

          <div className={styles.exportBottomRow}>
            <span>✦ ❖ ✦</span>
            <small>Inviterax · by Eantrax</small>
          </div>
        </div>
      </div>
    </div>

    {/* 10-Second Floating RSVP Hint Banner */}
    {rsvpEnabled && showRsvpHint && !showRsvp && !sent && (
      <motion.aside
        className={styles.rsvpHintBanner}
        initial={{ opacity: 0, y: 50, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 30 }}
        transition={{ type: "spring", stiffness: 400, damping: 25 }}
        role="alert"
        aria-live="polite"
      >
        <div className={styles.hintContent}>
          <span className={styles.hintIcon} aria-hidden="true">💌</span>
          <div className={styles.hintText}>
            <strong>Will you be attending the celebration?</strong>
            <p>Please confirm your attendance (RSVP) so {displayName}&apos;s family can arrange heartfelt hospitality for you!</p>
          </div>
        </div>
        <div className={styles.hintActions}>
          <button
            type="button"
            className={styles.hintConfirmBtn}
            onClick={handleHintConfirm}
          >
            Confirm Attendance (RSVP)
          </button>
          <button
            type="button"
            className={styles.hintDismissBtn}
            onClick={dismissHint}
            aria-label="Dismiss notification"
          >
            ✕
          </button>
        </div>
      </motion.aside>
    )}

    {invite.musicUrl && !showCover && (
      <button
        type="button"
        className={styles.floatingMusicBtn}
        onClick={toggleMusic}
        aria-label={isPlayingMusic ? "Mute music" : "Play music"}
        title={isPlayingMusic ? "Mute celebration music" : "Play celebration music"}
      >
        {isPlayingMusic ? <Volume2 size={15} /> : <VolumeX size={15} />}
        <span>{isPlayingMusic ? "Music on" : "Music off"}</span>
        {isPlayingMusic && (
          <span className={styles.musicBars} aria-hidden="true">
            <i /><i /><i />
          </span>
        )}
      </button>
    )}
    <MobileQuickDock
      enabled={!showCover}
      hasRsvpd={sent}
      mapsUrl={sanitizeUrl(invite.maps) || ""}
      onRsvpClick={rsvpEnabled ? () => {
        setShowRsvp(true);
        setShowRsvpHint(false);
        setHintDismissed(true);
      } : undefined}
      onCalendarClick={addToCalendar}
      hasShagun={Boolean(invite.shagunUpi)}
      onShagunClick={() => setShowShagunModal(true)}
    />

    {invite.shagunUpi && (
      <ShagunModal
        isOpen={showShagunModal}
        onClose={() => setShowShagunModal(false)}
        upiId={invite.shagunUpi}
        displayName={displayName}
        registryUrl={invite.registryUrl}
      />
    )}

    {canExport && (
      <ExportStudioModal
        isOpen={showExportStudio}
        onClose={() => setShowExportStudio(false)}
        invite={invite}
        displayName={displayName}
        slug={slug}
      />
    )}
      {isSubmittingRsvp && (
        <HeartLoader
          variant="fullscreen"
          theme={theme === "royalIndian" || theme === "templeKalyanam" ? "royal" : "gold"}
          messages={[
            "Delivering your blessings to the family...",
            "Confirming celebration attendance...",
            "Sealing with love and warm hospitality...",
          ]}
          subtext="Submitting your RSVP"
        />
      )}
  </main>;
}
