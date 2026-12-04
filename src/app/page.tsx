"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  LockKeyhole,
  Bell,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  ClipboardList,
  ExternalLink,
  Eye,
  Gift,
  Pause,
  Volume2,
  Heart,
  Link2,
  Menu,
  MessageCircle,
  Play,
  Plus,
  Sparkles,
  Share2,
  Trash2,
  Users,
  X,
} from "lucide-react";
import styles from "./page.module.css";
import { createSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/browser";
import BrandLogo from "@/components/BrandLogo";
import LuxuryTemplateShowcase from "@/components/LuxuryTemplateShowcase";
import HeartLoader from "@/components/HeartLoader";
import WizardLivePreview from "@/components/WizardLivePreview";
import EditableSlot from "@/components/editor/EditableSlot";
import InlineEditableText from "@/components/editor/InlineEditableText";
import EditorTopBar from "@/components/editor/EditorTopBar";
import FieldPopover from "@/components/editor/FieldPopover";
import PublishModal from "@/components/editor/PublishModal";
import { getNextGuidedField, isFieldFilled } from "@/components/editor/capabilities";
import type { EditableField, TemplateEditorProps } from "@/components/editor/types";
import PhotoFrameAdjuster, { getFrameShapeForLayout } from "@/components/PhotoFrameAdjuster";
import { compressImageForUpload } from "@/lib/compress-image";
import {
  BIRTHDAY_TEMPLATES,
  MARKETPLACE_PRESETS,
  getTemplatePreset,
  resolveThemeKey,
  type CulturalSubPreset,
} from "@/lib/templatePresets";

// Dynamic import of ThreeCelebrationScene to prevent heavy Three.js from blocking initial load
const ThreeCelebrationScene = dynamic(() => import("@/components/ThreeCelebrationScene"), {
  ssr: false,
  loading: () => <div className={styles.scenePlaceholder} aria-hidden="true" />,
});

const InviteClient = dynamic(() => import("./invite/[slug]/InviteClient"), {
  ssr: false,
  loading: () => (
    <HeartLoader
      variant="fullscreen"
      theme="gold"
      size="sm"
      messages={["Preparing your live preview..."]}
    />
  ),
});

type EventType = "Wedding" | "Engagement" | "Birthday" | "Reception" | "Baby Shower" | "Other";
type FormData = {
  eventType: EventType;
  firstName: string;
  secondName: string;
  date: string;
  time: string;
  venue: string;
  address: string;
  maps: string;
  message: string;
  contact: string;
  age: string;
  template: string;
  coverPhotoUrl: string;
  galleryUrls: string[];
  events: { name: string; date: string; time: string; venue: string; address: string; maps?: string }[];
  dressCode: string;
  travelInfo: string;
  musicUrl: string;
  shagunUpi: string;
  registryUrl: string;
  layoutType?: string;
};

export const ARCHITECTURE_LAYOUTS = [
  { id: "classic", title: "Classic Stationery", icon: "💌", desc: "Refined foil-stamped card with envelope & seal" },
  { id: "cinematic", title: "Cinematic Microsite", icon: "🎬", desc: "Full storybook website, hero photo & bridal squad" },
  { id: "cartoon", title: "Cartoon & Caricature", icon: "🎨", desc: "Floral rickshaw, animated avatars & Jaimala garland mini-game" },
  { id: "royalScroll", title: "Rajwadi Farman", icon: "📜", desc: "Ancient royal proclamation with carved gold rollers & shlokas" },
  { id: "magazine", title: "Haute Magazine", icon: "✨", desc: "Vogue / Vanity Fair high-fashion editorial spread" },
  { id: "watercolor", title: "Watercolor Romance", icon: "❀", desc: "Brush-masked photos, pastel splatters, love story & bento events" },
  { id: "kinetic", title: "Kinetic Editorial", icon: "⚡", desc: "Scrolling marquee ribbons, kinetic typography & rotating seal" },
  { id: "glassmorphic", title: "Aurora Glass", icon: "◈", desc: "Drifting aurora mesh gradients & frosted glassmorphic cards" },
  { id: "polaroid", title: "Scrapbook Polaroid", icon: "📸", desc: "Tilted Polaroids, masking tape & 35mm film-strip gallery" },
  { id: "botanical3d", title: "Floating Botanicals", icon: "🌿", desc: "Terracotta & sage arches with floating botanical animations" },
  { id: "neonoir", title: "Midnight Afterparty", icon: "🥂", desc: "Obsidian noir, liquid gold, spotlight sweep & equalizer bars" },
];

export const CURATED_MUSIC = [
  { id: "shehnai", title: "Royal Shehnai & Sitar", tag: "Indian Traditional", url: "/audio/shehnai-celebration.wav" },
  { id: "strings", title: "Romantic Strings & Cello", tag: "Warm & Emotional", url: "/audio/romantic-strings.wav" },
  { id: "piano", title: "Serene Piano & Harp", tag: "Quiet Luxury", url: "/audio/serene-piano.wav" },
  { id: "none", title: "No Background Music", tag: "Muted", url: "" },
];

const NOW_TS = Date.now();
const MIN_DATE_STR = new Date(NOW_TS - 30 * 86400000).toISOString().split("T")[0];
const MAX_DATE_STR = new Date(NOW_TS + 5 * 365 * 86400000).toISOString().split("T")[0];

const eventTypes: { name: EventType; icon: string; copy: string }[] = [
  { name: "Wedding", icon: "✦", copy: "For the beginning of forever" },
  { name: "Engagement", icon: "♡", copy: "A beautiful promise" },
  { name: "Birthday", icon: "✺", copy: "Make their day unforgettable" },
  { name: "Reception", icon: "❋", copy: "Celebrate together" },
  { name: "Baby Shower", icon: "☼", copy: "A little love is on the way" },
  { name: "Other", icon: "✧", copy: "Your moment, your way" },
];

const initialForm: FormData = {
  eventType: "Wedding",
  firstName: "",
  secondName: "",
  date: "",
  time: "",
  venue: "",
  address: "",
  maps: "",
  message: "",
  contact: "",
  age: "",
  template: "Elegant Gold",
  coverPhotoUrl: "",
  galleryUrls: [],
  events: [],
  dressCode: "",
  travelInfo: "",
  musicUrl: "/audio/shehnai-celebration.wav",
  shagunUpi: "",
  registryUrl: "",
  layoutType: "classic",
};

const landingPreviewSample: FormData = {
  eventType: "Wedding",
  firstName: "Aarav",
  secondName: "Meera",
  date: "2026-11-28",
  time: "19:00",
  venue: "The Royal Palace, Udaipur",
  address: "Palace Road, Udaipur",
  maps: "https://maps.google.com",
  message: "Together with our families, we joyfully invite you to celebrate our union.",
  contact: "",
  age: "",
  template: "Elegant Gold",
  coverPhotoUrl: "",
  galleryUrls: [],
  events: [],
  dressCode: "",
  travelInfo: "",
  musicUrl: "/audio/shehnai-celebration.wav",
  shagunUpi: "",
  registryUrl: "",
  layoutType: "classic",
};

function prettyDate(value: string) {
  if (!value) return "Select Celebration Date";
  const parsed = new Date(`${value}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return "Select Celebration Date";
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric" }).format(parsed);
}

function timeLabel(value: string) {
  if (!value) return "Select Time";
  const parsed = new Date(`2026-01-01T${value}`);
  if (Number.isNaN(parsed.getTime())) return "Select Time";
  return new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit" }).format(parsed);
}

function invitationSlug(firstName: string, secondName: string) {
  const clean = (value: string) => value.trim().replace(/[^a-zA-Z0-9]+/g, "").toUpperCase();
  return `${clean(firstName)}${clean(secondName)}` || "INVITATION";
}

const templateDescriptions: Record<string, string> = {
  "Elegant Gold": "Warm, timeless & golden",
  "Royal Indian": "Rich, regal & unforgettable",
  "Modern Ivory": "Quiet, minimal & refined",
  "Garden Floral": "Fresh, botanical & romantic",
  "Tamil Heritage": "Kolam, ivory & temple gold",
  "Temple Kalyanam": "Deep maroon & festive gold",
  "Fun & Bright": "Joyful, energetic & vivid",
  "Midnight Luxe": "Dark, sleek & mysterious",
  "Minimal Joy": "Soft, modern & understated",
  ...Object.fromEntries(MARKETPLACE_PRESETS.map((p) => [p.name, p.description])),
};

function InvitationMock({
  form,
  compact = false,
  editor,
}: {
  form: FormData;
  compact?: boolean;
  editor?: TemplateEditorProps;
}) {
  const resolvedTheme = resolveThemeKey(form.template || "Elegant Gold");
  const normalizedTheme = resolvedTheme.toLowerCase();
  const presetMatch = getTemplatePreset(form.template);
  const ornament =
    presetMatch?.crestIcon ||
    ({
      royalindian: "❖",
      modernivory: "·",
      gardenfloral: "❀",
      templekalyanam: "🪔",
      islamicnikah: "☪",
      christianwedding: "✝",
      destinationgoa: "☀",
      bollywoodluxury: "★",
      funbright: "★",
      midnightluxe: "✧",
      minimaljoy: "✦",
    } as Record<string, string>)[normalizedTheme] || "✦";

  const displayValues = editor?.values ?? form;
  const hasFirstName = Boolean(displayValues.firstName.trim());
  const hasSecondName = Boolean(displayValues.secondName.trim());
  const hasNames = hasFirstName || hasSecondName;
  const isEditingNames = editor?.activeField === "names";

  return (
    <div className={`${styles.invitationMock} ${compact ? styles.compact : ""}`} data-theme={normalizedTheme}>
      <div className={styles.mockGlow} />
      <div className={styles.mockTopline}>TRAXVA · YOUR MOMENT, BEAUTIFULLY TOLD</div>
      <div className={styles.mockOrnament} aria-hidden="true">{ornament}</div>
      <p className={styles.mockEyebrow}>You&apos;re invited</p>
      <p className={styles.mockTogether}>Together with their families</p>
      <EditableSlot field="names" label="Names" editor={editor}>
        <h3 style={{ opacity: hasNames || isEditingNames ? 1 : 0.65 }}>
          {isEditingNames ? (
            displayValues.eventType === "Birthday" ? (
              <span
                style={{
                  display: "inline-flex",
                  flexWrap: "wrap",
                  alignItems: "baseline",
                  justifyContent: "center",
                  gap: "8px",
                }}
              >
                <InlineEditableText
                  value={editor.values.firstName}
                  placeholder="Celebrant's Name"
                  onChange={(val) => editor.onUpdateField("firstName", val)}
                  autoFocus
                  style={{ width: "auto", minWidth: "140px", textAlign: "center" }}
                />
                <InlineEditableText
                  value={editor.values.age ?? ""}
                  placeholder="Age (opt.)"
                  onChange={(val) => editor.onUpdateField("age", val)}
                  style={{ width: "88px", fontSize: "0.45em", textAlign: "center" }}
                />
              </span>
            ) : (
              <span
                style={{
                  display: "inline-flex",
                  flexWrap: "wrap",
                  alignItems: "baseline",
                  justifyContent: "center",
                  gap: "6px",
                }}
              >
                <InlineEditableText
                  value={editor.values.firstName}
                  placeholder="First Name"
                  onChange={(val) => editor.onUpdateField("firstName", val)}
                  autoFocus
                  style={{ width: "auto", minWidth: "96px", maxWidth: "140px", textAlign: "center" }}
                />
                <i>&amp;</i>
                <InlineEditableText
                  value={editor.values.secondName}
                  placeholder="Partner Name"
                  onChange={(val) => editor.onUpdateField("secondName", val)}
                  style={{ width: "auto", minWidth: "96px", maxWidth: "140px", textAlign: "center" }}
                />
              </span>
            )
          ) : displayValues.eventType === "Birthday" ? (
            <>
              {displayValues.firstName.trim() || "Celebrant's Name"}
              {editor && displayValues.age?.trim() ? `, ${displayValues.age.trim()}` : ""}
            </>
          ) : (
            <>
              {displayValues.firstName.trim() || "First Name"} <i>&amp;</i>{" "}
              {displayValues.secondName.trim() || "Partner Name"}
            </>
          )}
        </h3>
      </EditableSlot>
      <p className={styles.mockCopy}>
        {displayValues.eventType === "Wedding"
          ? "joyfully invite you to celebrate their wedding"
          : `invite you to celebrate their ${displayValues.eventType.toLowerCase()}`}
      </p>
      <div className={styles.mockDivider} aria-hidden="true">
        <span>{ornament}</span>
      </div>
      <EditableSlot field="datetime" label="Date & Time" editor={editor}>
        <strong
          style={{
            opacity: displayValues.date ? 1 : 0.65,
            ...(editor
              ? {
                  fontFamily: "var(--mock-font)",
                  fontSize: "17px",
                  fontWeight: 500,
                  color: "var(--mock-color)",
                  display: "block",
                }
              : {}),
          }}
        >
          {prettyDate(displayValues.date)}
        </strong>
      </EditableSlot>
      <EditableSlot
        field="venue"
        label="Venue"
        editor={editor}
        style={editor ? { marginTop: "8px" } : undefined}
      >
        <span
          style={{
            opacity: displayValues.venue || displayValues.time ? 1 : 0.65,
            ...(editor
              ? {
                  fontSize: "9px",
                  color: "var(--mock-muted)",
                  display: "block",
                }
              : {}),
          }}
        >
          {timeLabel(displayValues.time)} · {displayValues.venue.trim() || "Venue / Destination"}
        </span>
      </EditableSlot>
      {!compact && (
        <div className={styles.mockActions} style={{ pointerEvents: "none" }}>
          <button type="button">Get directions</button>
          <button type="button">RSVP</button>
        </div>
      )}
    </div>
  );
}

function getInitialPendingData(): { form?: FormData; template?: string; step?: number } | null {
  if (typeof window === "undefined") return null;
  try {
    const saved = localStorage.getItem("invite7-pending-invitation");
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
}

const POPOVER_FIELDS = new Set<EditableField>(["datetime", "venue", "events", "photos"]);

function mapFormKeyToEditableField(key: string): EditableField | null {
  switch (key) {
    case "firstName":
    case "secondName":
    case "age":
      return "names";
    case "date":
    case "time":
      return "datetime";
    case "venue":
    case "address":
    case "maps":
      return "venue";
    case "message":
      return "message";
    case "events":
      return "events";
    case "coverPhotoUrl":
    case "galleryUrls":
      return "photos";
    default:
      return null;
  }
}

export default function Home() {
  const router = useRouter();
  const [showWizard, setShowWizard] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<FormData>(initialForm);
  const [template, setTemplate] = useState("Elegant Gold");
  const plan = "starter";
  const [published, setPublished] = useState(false);
  const publishedRef = useRef(false);
  const [publishedSlug, setPublishedSlug] = useState("");
  const [copied, setCopied] = useState(false);
  const [publishError, setPublishError] = useState("");
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [adjusterTarget, setAdjusterTarget] = useState<{
    imageSrc: string;
    slot: "cover" | "gallery";
    galleryIndex?: number;
    revokeOnClose?: boolean;
  } | null>(null);
  const [showFullPreview, setShowFullPreview] = useState(false);
  const [editorViewMode, setEditorViewMode] = useState<"canvas" | "form">("canvas");
  const [activeField, setActiveField] = useState<EditableField | null>(null);
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const [completedFields, setCompletedFields] = useState<Set<EditableField>>(() => new Set());
  const [showPublishModal, setShowPublishModal] = useState(false);
  const canvasStageRef = useRef<HTMLDivElement | null>(null);
  const [previewPlaying, setPreviewPlaying] = useState<string | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);

  const daysUntilEvent = useMemo(() => {
    if (!form.date) return null;
    const eventDay = new Date(`${form.date}T00:00:00`);
    if (Number.isNaN(eventDay.getTime())) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return Math.ceil((eventDay.getTime() - today.getTime()) / 86400000);
  }, [form.date]);
  const isMoreThanThreeDaysAway = daysUntilEvent !== null && daysUntilEvent > 3;

  const isClassicArchitecture =
    (form.layoutType || "classic").toLowerCase().replace(/[^a-z]/g, "") === "classic";

  const livePreviewInvite = useMemo(
    () => ({
      slug: "live-preview",
      eventType: form.eventType,
      firstName: form.firstName.trim() || "First Name",
      secondName: form.eventType === "Birthday" ? "" : form.secondName.trim() || "Partner Name",
      age: form.age,
      date: form.date || "2026-11-28",
      time: form.time || "19:00",
      venue: form.venue.trim() || "Venue / Destination",
      address: form.address.trim(),
      maps: form.maps.trim(),
      message:
        form.message.trim() ||
        "Together with our families, we joyfully invite you to celebrate with us.",
      contact: form.contact.trim(),
      template: form.template || template || "Elegant Gold",
      plan,
      coverPhotoUrl: form.coverPhotoUrl,
      galleryUrls: form.galleryUrls,
      events: form.events,
      dressCode: form.dressCode,
      travelInfo: form.travelInfo,
      musicUrl: form.musicUrl,
      shagunUpi: form.shagunUpi,
      registryUrl: form.registryUrl,
      layoutType: form.layoutType || "classic",
    }),
    [form, template, plan]
  );

  useEffect(() => {
    if (!showWizard && !showFullPreview) return;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
    };
  }, [showWizard, showFullPreview]);

  function togglePreviewAudio(url: string) {
    if (!url) {
      if (previewAudioRef.current) previewAudioRef.current.pause();
      setPreviewPlaying(null);
      return;
    }
    if (previewAudioRef.current && previewPlaying === url) {
      previewAudioRef.current.pause();
      setPreviewPlaying(null);
      return;
    }
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
    }
    const audio = new Audio(url);
    previewAudioRef.current = audio;
    audio.play().then(() => setPreviewPlaying(url)).catch(() => {});
    audio.onended = () => setPreviewPlaying(null);
  }

  function resetWizardForNewInvitation() {
    publishedRef.current = false;
    setPublished(false);
    setPublishedSlug("");
    setStep(1);
    setPublishError("");
    setForm(initialForm);
    setTemplate("Elegant Gold");
    setCopied(false);
    setShowFullPreview(false);
    setEditorViewMode("canvas");
    setActiveField(null);
    setAnchorEl(null);
    setCompletedFields(new Set());
    setShowPublishModal(false);
    try {
      localStorage.removeItem("invite7-pending-invitation");
    } catch {}
  }

  function openWizard() {
    if (publishedRef.current || published) {
      resetWizardForNewInvitation();
    }
    setShowWizard(true);
  }

  function closeWizard() {
    const wasPublished = publishedRef.current || published;
    setShowWizard(false);
    setActiveField(null);
    setAnchorEl(null);
    setShowPublishModal(false);
    if (wasPublished) {
      resetWizardForNewInvitation();
    } else {
      try {
        localStorage.removeItem("invite7-pending-invitation");
      } catch {}
    }
  }

  function handleBackToTemplates() {
    try {
      localStorage.setItem("invite7-pending-invitation", JSON.stringify({ form, template, step }));
    } catch {}
    setShowWizard(false);
    setActiveField(null);
    setAnchorEl(null);
    setShowPublishModal(false);
    const templatesSection = document.getElementById("templates");
    templatesSection?.scrollIntoView({ behavior: "smooth" });
  }

  const handleSelectEditorField = useCallback(
    (field: EditableField, nextAnchorEl?: HTMLElement | null) => {
      if (activeField && activeField !== field && isFieldFilled(activeField, form)) {
        setCompletedFields((prev) => {
          if (prev.has(activeField)) return prev;
          const next = new Set(prev);
          next.add(activeField);
          return next;
        });
      }
      setActiveField(field);
      setAnchorEl(nextAnchorEl ?? null);
    },
    [activeField, form]
  );

  const handleEditorUpdateField = useCallback(
    (key: string, value: unknown) => {
      setPublishError("");
      const nextForm = { ...form, [key]: value };
      setForm(nextForm);
      const mappedField = mapFormKeyToEditableField(key);
      if (mappedField) {
        const filled = isFieldFilled(mappedField, nextForm);
        setCompletedFields((prev) => {
          const has = prev.has(mappedField);
          if (filled === has) return prev;
          const next = new Set(prev);
          if (filled) {
            next.add(mappedField);
          } else {
            next.delete(mappedField);
          }
          return next;
        });
      }
    },
    [form]
  );

  const handleSelectTopBarStep = useCallback((field: EditableField) => {
    setActiveField(field);
    const slotEl = canvasStageRef.current?.querySelector<HTMLElement>(`[data-field="${field}"]`) ?? null;
    slotEl?.scrollIntoView({ behavior: "smooth", block: "center" });
    setAnchorEl(POPOVER_FIELDS.has(field) ? slotEl : null);
  }, []);

  const guidedField = useMemo(
    () => getNextGuidedField(form.layoutType, form, completedFields),
    [form, completedFields]
  );

  const editorProps: TemplateEditorProps = useMemo(
    () => ({
      activeField,
      guidedField,
      values: form,
      onSelectField: handleSelectEditorField,
      onUpdateField: handleEditorUpdateField,
    }),
    [activeField, guidedField, form, handleSelectEditorField, handleEditorUpdateField]
  );

  const escapeGuardRef = useRef({
    activeField,
    showPublishModal,
    showFullPreview,
  });

  useEffect(() => {
    escapeGuardRef.current = { activeField, showPublishModal, showFullPreview };
  }, [activeField, showPublishModal, showFullPreview]);

  useEffect(() => {
    publishedRef.current = published;
  }, [published]);

  useEffect(() => {
    if (!showWizard || published) return;
    try {
      localStorage.setItem("invite7-pending-invitation", JSON.stringify({ form, template, step }));
    } catch {}
  }, [showWizard, published, form, template, step]);

  useEffect(() => {
    const pending = getInitialPendingData();
    if (pending) {
      queueMicrotask(() => {
        if (pending.form) setForm(pending.form);
        if (pending.template) setTemplate(pending.template);
        setShowWizard(true);
        setStep(typeof pending.step === "number" ? pending.step : 4);
      });
    } else if (typeof window !== "undefined" && (window.location.hash === "#wizard" || window.location.search.includes("create=true"))) {
      queueMicrotask(() => setShowWizard(true));
    }
    if (isSupabaseConfigured) {
      createSupabaseBrowserClient()
        .auth.getUser()
        .then(({ data }) => {
          setIsLoggedIn(Boolean(data.user));
        })
        .catch(() => setIsLoggedIn(false));
    }

    // Scroll listener for sticky adaptive navbar
    const handleScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });

    // Keyboard navigation (Escape to close active overlay or wizard)
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        const {
          activeField: curField,
          showPublishModal: curPublish,
          showFullPreview: curPreview,
        } = escapeGuardRef.current;
        if (curPreview) {
          setShowFullPreview(false);
          return;
        }
        if (curPublish) {
          setShowPublishModal(false);
          return;
        }
        if (curField) {
          setActiveField(null);
          setAnchorEl(null);
          return;
        }
        closeWizard();
        setMobileMenu(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    // Scroll reveal observer for fluid animations
    const revealCallback: IntersectionObserverCallback = (entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add(styles.revealed);
          observer.unobserve(entry.target);
        }
      });
    };

    const observer = new IntersectionObserver(revealCallback, {
      threshold: 0.08,
      rootMargin: "0px 0px -30px 0px",
    });

    const elements = document.querySelectorAll(`.${styles.scrollReveal}`);
    elements.forEach((el) => observer.observe(el));

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("keydown", handleKeyDown);
      observer.disconnect();
    };
  }, []);

  function mapPresetEvents(
    presetEvents: Array<{ name: string; time: string }>,
    current: FormData
  ) {
    return presetEvents.map((ev) => ({
      name: ev.name,
      date: current.date,
      time: ev.time,
      venue: current.venue,
      address: current.address,
      maps: "",
    }));
  }

  function selectTemplate(newTemplate: string, applyPresetDefaults = false) {
    setTemplate(newTemplate);
    const preset = getTemplatePreset(newTemplate);
    setForm((current) => {
      const next: FormData = { ...current, template: newTemplate };
      if (applyPresetDefaults && preset) {
        next.layoutType = preset.defaultLayout;
      }
      return next;
    });
  }

  function applySubPreset(sub: CulturalSubPreset) {
    if (
      (form.events.length > 0 || form.message.trim().length > 0) &&
      !window.confirm(
        `Replace your current events and invitation note with the "${sub.label}" sample rituals?`
      )
    ) {
      return;
    }
    setForm((current) => ({
      ...current,
      message: sub.defaultMessage,
      events: mapPresetEvents(sub.defaultEvents, current),
    }));
  }

  function addEvent() {
    setPublishError("");
    setForm((current) => {
      if (current.events.length >= 10) return current;
      return {
        ...current,
        events: [
          ...current.events,
          { name: "", date: "", time: "", venue: "", address: "", maps: "" },
        ],
      };
    });
  }

  function updateEvent(
    index: number,
    key: "name" | "date" | "time" | "venue" | "address" | "maps",
    value: string
  ) {
    setPublishError("");
    setForm((current) => ({
      ...current,
      events: current.events.map((ev, i) =>
        i === index ? { ...ev, [key]: value } : ev
      ),
    }));
  }

  function removeEvent(index: number) {
    setPublishError("");
    setForm((current) => ({
      ...current,
      events: current.events.filter((_, i) => i !== index),
    }));
  }

  const update = (key: keyof FormData, value: string) => {
    setPublishError("");
    setForm((current) => ({ ...current, [key]: value }));
  };

  function validateStep(currentStep: number): boolean {
    if (currentStep === 1) {
      if (!form.eventType) {
        setPublishError("Please choose what you are celebrating to continue.");
        return false;
      }
      setPublishError("");
      return true;
    }
    if (currentStep === 2) {
      if (!form.firstName.trim()) {
        setPublishError(
          form.eventType === "Birthday"
            ? "Please enter the celebrant's name."
            : "Please enter the first name."
        );
        return false;
      }
      if (form.eventType !== "Birthday" && !form.secondName.trim()) {
        setPublishError("Please enter the second name or partner's name.");
        return false;
      }
      if (!form.date) {
        setPublishError("Please select the celebration date.");
        return false;
      }
      const parsed = new Date(form.date);
      const minDate = new Date(Date.now() - 90 * 86400000);
      const maxDate = new Date(Date.now() + 5 * 365 * 86400000);
      if (isNaN(parsed.getTime()) || parsed < minDate || parsed > maxDate) {
        setPublishError("Celebration date must be within the next 5 years.");
        return false;
      }
      if (!form.time) {
        setPublishError("Please choose an event start time.");
        return false;
      }
      if (!form.venue.trim()) {
        setPublishError("Please enter the venue name.");
        return false;
      }
      if (form.contact && form.contact.replace(/\D/g, "").length !== 10) {
        setPublishError("Host WhatsApp number must be a valid 10-digit mobile number.");
        return false;
      }
      if (
        form.shagunUpi &&
        !/^[a-zA-Z0-9.\-_]{2,64}@[a-zA-Z0-9]{2,64}$/.test(form.shagunUpi.trim())
      ) {
        setPublishError(
          "UPI ID format is invalid (e.g. host@okhdfcbank or 9876543210@paytm)."
        );
        return false;
      }
      for (let i = 0; i < form.events.length; i += 1) {
        const ev = form.events[i];
        if (!ev.name.trim() || !ev.date || !ev.time || !ev.venue.trim()) {
          setPublishError(
            `Please complete the name, date, time, and venue for Event #${i + 1} (or remove it).`
          );
          return false;
        }
      }
      setPublishError("");
      return true;
    }
    setPublishError("");
    return true;
  }

  async function uploadPhoto(file: File, slot: "cover" | "gallery" = "cover", galleryIndex?: number) {
    setIsUploadingPhoto(true);
    try {
      const compressedFile = await compressImageForUpload(file);
      const body = new FormData();
      body.append("file", compressedFile);
      const response = await fetch("/api/uploads", { method: "POST", body });
      const result = await response.json();
      if (!response.ok) {
        setPublishError(result.error || "Could not upload the photo.");
        return;
      }
      setForm((current) => {
        if (slot === "cover") {
          return {
            ...current,
            coverPhotoUrl: result.url,
          };
        }
        const nextGallery = [...current.galleryUrls];
        if (typeof galleryIndex === "number" && galleryIndex >= 0 && galleryIndex < nextGallery.length) {
          nextGallery[galleryIndex] = result.url;
        } else {
          nextGallery.push(result.url);
        }
        return {
          ...current,
          galleryUrls: nextGallery,
        };
      });
    } catch {
      setPublishError("Could not upload the photo.");
    } finally {
      setIsUploadingPhoto(false);
    }
  }

  function openPhotoAdjusterFromFile(file: File, slot: "cover" | "gallery", galleryIndex?: number) {
    const objectUrl = URL.createObjectURL(file);
    setAdjusterTarget({ imageSrc: objectUrl, slot, galleryIndex, revokeOnClose: true });
  }

  function closePhotoAdjuster() {
    if (adjusterTarget?.revokeOnClose) {
      URL.revokeObjectURL(adjusterTarget.imageSrc);
    }
    setAdjusterTarget(null);
  }

  const templates =
    form.eventType === "Birthday"
      ? BIRTHDAY_TEMPLATES.map((t) => t.name)
      : ["Elegant Gold", ...MARKETPLACE_PRESETS.map((p) => p.name)];

  const activePreset = getTemplatePreset(template);

  const generatedSlug = useMemo(
    () => invitationSlug(form.firstName, form.secondName),
    [form.firstName, form.secondName]
  );
  const slug = publishedSlug || generatedSlug;
  const activeSlug = slug;
  const shareUrl =
    typeof window === "undefined"
      ? `https://traxva.in/invite/${activeSlug}`
      : `${window.location.origin}/invite/${activeSlug}`;

  const title = useMemo(
    () =>
      form.eventType === "Birthday"
        ? `${form.firstName}'s birthday`
        : `${form.firstName} & ${form.secondName}'s ${form.eventType.toLowerCase()}`,
    [form]
  );

  async function publish() {
    if (
      !form.firstName.trim() ||
      !form.date ||
      !form.time ||
      !form.venue.trim() ||
      (form.eventType !== "Birthday" && !form.secondName.trim())
    ) {
      setPublishError("Please complete the required name, date, time and venue fields before publishing.");
      return;
    }
    setIsPublishing(true);
    try {
      const response = await fetch("/api/invitations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          secondName: form.eventType === "Birthday" ? "" : form.secondName,
          template,
          layoutType: form.layoutType || "classic",
          plan,
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        if (response.status === 401) {
          try {
            localStorage.setItem("invite7-pending-invitation", JSON.stringify({ form, template, step }));
          } catch {}
          setPublishError("Please sign in before publishing your invitation.");
          router.push("/login?next=/");
          return;
        }
        setPublishError(result.error || "Could not publish the invitation.");
        return;
      }
      setPublishError("");
      setShowPublishModal(false);
      setPublishedSlug(result.slug);
      setPublished(true);
      try {
        localStorage.setItem("invite7-active-invitation-slug", result.slug);
        localStorage.removeItem("invite7-pending-invitation");
      } catch {}
    } catch {
      setPublishError("An unexpected error occurred while publishing.");
    } finally {
      setIsPublishing(false);
    }
  }

  function copyLink() {
    navigator.clipboard?.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <main className={styles.siteShell}>
      {publishError && (
        <p role="alert" className={styles.inlineError}>
          {publishError}
        </p>
      )}

      {/* Sticky Adaptive Navbar */}
      <header className={`${styles.navbar} ${scrolled ? styles.navbarScrolled : ""}`}>
        <BrandLogo href="#top" variant="nav" />

        {/* Mobile Scrim */}
        <div
          className={`${styles.navScrim} ${mobileMenu ? styles.scrimVisible : ""}`}
          onClick={() => setMobileMenu(false)}
          aria-hidden="true"
        />

        <nav className={`${styles.navLinks} ${mobileMenu ? styles.navOpen : ""}`} aria-label="Main Navigation">
          <a href="#how-it-works" onClick={() => setMobileMenu(false)}>
            How it works
          </a>
          <a href="#templates" onClick={() => setMobileMenu(false)}>
            Templates
          </a>
          <a href="#pricing" onClick={() => setMobileMenu(false)}>
            Pricing
          </a>
          <a href="#faq" onClick={() => setMobileMenu(false)}>
            FAQ
          </a>
          <a href="#contact" onClick={() => setMobileMenu(false)}>
            Contact
          </a>

          <div className={styles.mobileNavActions}>
            <button
              type="button"
              className={styles.mobileLoginBtn}
              onClick={() => {
                setMobileMenu(false);
                router.push(isLoggedIn ? "/dashboard" : "/login?next=/");
              }}
            >
              {isLoggedIn ? "Host Dashboard" : "Log in"}
            </button>
            <button
              type="button"
              className={styles.mobileCtaBtn}
              onClick={() => {
                setMobileMenu(false);
                openWizard();
              }}
            >
              Create invitation <ArrowRight size={15} />
            </button>
          </div>
        </nav>

        <div className={styles.navActions}>
          <button
            type="button"
            className={styles.login}
            onClick={() => router.push(isLoggedIn ? "/dashboard" : "/login?next=/")}
          >
            {isLoggedIn ? "Dashboard" : "Log in"}
          </button>
          <button type="button" className={styles.smallCta} onClick={openWizard}>
            Create invitation <ArrowRight size={15} />
          </button>
        </div>

        <button
          type="button"
          className={styles.menuButton}
          onClick={() => setMobileMenu(!mobileMenu)}
          aria-label={mobileMenu ? "Close menu" : "Open menu"}
          aria-expanded={mobileMenu}
        >
          {mobileMenu ? <X size={22} /> : <Menu size={22} />}
        </button>
      </header>

      {/* Hero Section */}
      <section className={styles.hero} id="top">
        <ThreeCelebrationScene variant="hero" speed={1.1} />
        <div className={styles.heroCopy}>
          <div className={styles.kicker}>
            <Sparkles size={14} className={styles.kickerSparkle} aria-hidden="true" /> DIGITAL INVITATIONS, ELEVATED
          </div>
          <h1>Your special day deserves <em>more</em> than a message.</h1>
          <p>
            Create an exquisite digital invitation in minutes. Share one beautiful link with everyone who matters.
          </p>
          <div className={styles.heroButtons}>
            <button type="button" className={styles.primaryCta} onClick={openWizard}>
              Create your invitation <ArrowRight size={17} />
            </button>
            <a className={styles.watchLink} href="#templates">
              <span aria-hidden="true">
                <Play size={13} fill="currentColor" />
              </span>{" "}
              See the experience
            </a>
          </div>
          <div className={styles.trust}>
            <div className={styles.avatarStack} aria-hidden="true">
              <span className={styles.avatarPill} style={{ background: "#783b2e" }}>11+</span>
              <span className={styles.avatarPill} style={{ background: "#35483d" }}>RSVP</span>
              <span className={styles.avatarPill} style={{ background: "#b4945b" }}>UPI</span>
              <span className={styles.avatarPill} style={{ background: "#263238" }}>3D</span>
            </div>
            <div className={styles.trustInfo}>
              <div className={styles.ratingStars}>
                ✦ <strong>Free to start · Ready in minutes</strong>
              </div>
              <small>11+ bespoke layouts, live RSVP tracking &amp; zero-fee Shagun UPI</small>
            </div>
          </div>
        </div>
        <div className={styles.heroVisual}>
          <div className={styles.visualNote}>
            <span aria-hidden="true">✦</span>
            <p>
              Designed for<br />
              <strong>your story</strong>
            </p>
          </div>
          <InvitationMock form={landingPreviewSample} />
          <div className={styles.visualBadge}>
            <Heart size={15} fill="currentColor" aria-hidden="true" /> Made with feeling
          </div>
        </div>
      </section>

      {/* Continuous Infinite Editorial Marquee */}
      <section className={styles.eyebrowStrip} aria-label="Celebration themes">
        <div className={styles.marqueeTrack}>
          <span>WEDDINGS</span>
          <i aria-hidden="true">✦</i>
          <span>ENGAGEMENTS</span>
          <i aria-hidden="true">✦</i>
          <span>BIRTHDAYS</span>
          <i aria-hidden="true">✦</i>
          <span>RECEPTIONS</span>
          <i aria-hidden="true">✦</i>
          <span>BABY SHOWERS</span>
          <i aria-hidden="true">✦</i>
          <span>REAL-TIME RSVP</span>
          <i aria-hidden="true">✦</i>
          <span>WHATSAPP SHARING</span>
          <i aria-hidden="true">✦</i>
          <span>INTERACTIVE MAPS</span>
          <i aria-hidden="true">✦</i>
          <span>EVERYTHING WORTH CELEBRATING</span>
          <i aria-hidden="true">✦</i>
          <span>WEDDINGS</span>
          <i aria-hidden="true">✦</i>
          <span>ENGAGEMENTS</span>
          <i aria-hidden="true">✦</i>
          <span>BIRTHDAYS</span>
          <i aria-hidden="true">✦</i>
          <span>RECEPTIONS</span>
          <i aria-hidden="true">✦</i>
          <span>BABY SHOWERS</span>
          <i aria-hidden="true">✦</i>
          <span>REAL-TIME RSVP</span>
          <i aria-hidden="true">✦</i>
          <span>WHATSAPP SHARING</span>
          <i aria-hidden="true">✦</i>
          <span>INTERACTIVE MAPS</span>
          <i aria-hidden="true">✦</i>
          <span>EVERYTHING WORTH CELEBRATING</span>
          <i aria-hidden="true">✦</i>
        </div>
      </section>

      {/* How it works */}
      <section className={styles.section} id="how-it-works">
        <div className={`${styles.sectionHeading} ${styles.scrollReveal}`}>
          <div>
            <div className={styles.kicker}>FROM IDEA TO INVITED</div>
            <h2>
              Make an entrance<br />
              <em>before they arrive.</em>
            </h2>
          </div>
          <p>All the warmth of a beautifully printed invitation, with the ease of a link you can send anywhere.</p>
        </div>
        <div className={styles.steps}>
          <div className={`${styles.step} ${styles.scrollReveal} ${styles.delay1}`}>
            <span>01</span>
            <div className={styles.stepIcon} aria-hidden="true">✧</div>
            <h3>Choose your moment</h3>
            <p>Wedding, engagement, birthday or something wonderfully yours.</p>
          </div>
          <div className={`${styles.step} ${styles.scrollReveal} ${styles.delay2}`}>
            <span>02</span>
            <div className={styles.stepIcon} aria-hidden="true">✎</div>
            <h3>Make it personal</h3>
            <p>Add your names, details, photos and the feeling you want to share.</p>
          </div>
          <div className={`${styles.step} ${styles.scrollReveal} ${styles.delay3}`}>
            <span>03</span>
            <div className={styles.stepIcon} aria-hidden="true">↗</div>
            <h3>Send the feeling</h3>
            <p>Get one beautiful link. Share it with everyone, everywhere.</p>
          </div>
        </div>
      </section>

      {/* Stationery Showcase */}
      <LuxuryTemplateShowcase
        onSelectTemplate={(name) => {
          selectTemplate(name, true);
          openWizard();
        }}
        onOpenWizard={openWizard}
      />

      {/* Smart Guest List Creation */}
      <section className={styles.guestSection} id="guest-list">
        <div className={`${styles.guestIntro} ${styles.scrollReveal}`}>
          <h2>Smart Guest List Creation</h2>
          <p>Ditch the chaos of Excel and paper lists. Keep all guest contacts organized with real time updates.</p>
        </div>
        <div className={styles.guestLayout}>
          <div className={`${styles.guestVisual} ${styles.scrollReveal} ${styles.delay1}`}>
            <div className={styles.guestBoard}>
              <div className={styles.guestBoardTop}>
                <span>
                  <Users size={14} /> Guest list
                </span>
                <strong>3,562 Guests</strong>
              </div>
              <div className={styles.guestBoardGrid}>
                <div className={styles.guestStat}>
                  <small>Mehndi</small>
                  <b>260</b>
                </div>
                <div className={styles.guestStat}>
                  <small>Reception</small>
                  <b>865</b>
                </div>
                <div className={styles.guestStat}>
                  <small>Haldi</small>
                  <b>307</b>
                </div>
                <div className={`${styles.guestStat} ${styles.guestStatWarm}`}>
                  <small>Baraat</small>
                  <b>346</b>
                </div>
              </div>
            </div>
            <div className={`${styles.guestFloat} ${styles.guestFloatGroup}`}>
              <span>Smart Grouping</span>
              <small>Close Friends</small>
              <small>Family</small>
              <small>Office Friends</small>
              <small>Neighbors</small>
            </div>
            <div className={`${styles.guestFloat} ${styles.guestFloatImport}`}>
              <span>Import Contacts</span>
              <small>Android / iOS / CSV</small>
              <div className={styles.guestProgress}>
                <i />
              </div>
            </div>
            <div className={`${styles.guestFloat} ${styles.guestFloatEvent}`}>
              <span>Easy contact event mapping</span>
              <small>Guests matched to each event</small>
              <div className={styles.guestPeople}>● ● ● ●</div>
            </div>
          </div>
          <div className={`${styles.guestFeatures} ${styles.scrollReveal} ${styles.delay2}`}>
            <div>
              <Users size={28} />
              <div>
                <h3>Collaborative Contact Import</h3>
                <p>
                  Both families can import and manage their contacts together without the hassle of removing duplicates
                  or incomplete information.
                </p>
              </div>
            </div>
            <div>
              <Sparkles size={28} />
              <div>
                <h3>Smart Grouping</h3>
                <p>TRAXVA automatically organizes guests into relevant groups like &quot;Delhi Friends&quot; or &quot;Work Colleagues&quot;.</p>
              </div>
            </div>
            <div>
              <CalendarDays size={28} />
              <div>
                <h3>Event-Wise Distribution</h3>
                <p>Easily assign guest groups to different wedding events and send targeted reminders to guests.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Guest Management */}
      <section className={styles.manageSection}>
        <div className={`${styles.manageIntro} ${styles.scrollReveal}`}>
          <h2>Instant Guest Management</h2>
          <p>No more endless phone calls and manual reminders. Save countless hours and let TRAXVA do the manual work for you.</p>
        </div>
        <div className={styles.manageLayout}>
          <div className={`${styles.phoneVisual} ${styles.scrollReveal} ${styles.delay1}`}>
            <div className={styles.phone}>
              <div className={styles.phoneNotch} />
              <div className={styles.phoneHeader}>
                ✦ traxva <small>online</small>
              </div>
              <div className={styles.phoneMessage}>
                You are invited!! <i />
              </div>
              <div className={styles.phoneLines}>
                <span />
                <span />
                <span />
                <span />
              </div>
              <div className={styles.phoneRsvp}>
                <small>RSVP</small>
                <button type="button">Yes</button>
                <button type="button">Maybe</button>
                <button type="button">No</button>
              </div>
            </div>
            <div className={styles.insightCard}>
              <strong>Quick Insights!</strong>
              <div>
                <span>
                  Accepted<br />
                  <b>12</b>
                </span>
                <span>
                  Tentative<br />
                  <b>08</b>
                </span>
                <span>
                  Pending<br />
                  <b>12</b>
                </span>
                <span>
                  Not attending<br />
                  <b>03</b>
                </span>
              </div>
            </div>
            <div className={styles.manageFloat}>
              <ClipboardList size={14} /> Collect +1 Details<br />
              <ClipboardList size={14} /> Send Reminders<br />
              <ClipboardList size={14} /> RSVP Data
            </div>
          </div>
          <div className={`${styles.manageFeatures} ${styles.scrollReveal} ${styles.delay2}`}>
            <div>
              <MessageCircle size={28} />
              <div>
                <h3>WhatsApp Integrated</h3>
                <p>Automated WhatsApp RSVP reminders that guests can&apos;t miss.</p>
              </div>
            </div>
            <div>
              <Sparkles size={28} />
              <div>
                <h3>One Click Data Collection</h3>
                <p>Secure collection of guest details — from addresses to hotel check-in requirements.</p>
              </div>
            </div>
            <div>
              <Bell size={28} />
              <div>
                <h3>TRAXVA Host Reminders</h3>
                <p>Real-time RSVP tracking and reminders for offline collections.</p>
              </div>
            </div>
            <div>
              <ClipboardList size={28} />
              <div>
                <h3>Automated Guest Portal</h3>
                <p>Self-service portal for guests to update their information anytime.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Editorial Quote */}
      <section className={`${styles.quoteSection} ${styles.scrollReveal}`}>
        <div className={styles.quoteMark} aria-hidden="true">“</div>
        <blockquote>
          The best invitations don&apos;t just share the details.<br />
          <em>They set the feeling.</em>
        </blockquote>
        <div className={styles.quoteByline}>
          <span aria-hidden="true">✦</span> EVERY LITTLE DETAIL, CONSIDERED
        </div>
      </section>

      {/* Platform Highlights */}
      <section className={`${styles.testimonialsSection} ${styles.scrollReveal}`} aria-label="Platform Highlights">
        <div className={styles.centerHeading}>
          <div className={styles.kicker}>
            <Sparkles size={14} aria-hidden="true" /> CRAFTED FOR REAL CELEBRATIONS
          </div>
          <h2>Every detail, <em>thoughtfully built.</em></h2>
          <p>Designed for Indian &amp; global celebrations with interactive stationery, live RSVPs, and direct gifting.</p>
        </div>

        <div className={styles.testimonialsGrid}>
          <div className={styles.testimonialCard}>
            <div className={styles.testimonialStars} aria-hidden="true">✦ ✦ ✦</div>
            <p>
              Open with an animated wax-seal envelope, pair with curated Shehnai, Strings, or Piano audio, and choose
              from 11+ architectural layouts from Classic Stationery to Rajwadi Farman.
            </p>
            <div className={styles.testimonialAuthor}>
              <div className={styles.authorAvatar} aria-hidden="true">01</div>
              <div>
                <strong>11+ Bespoke Layouts</strong>
                <span>Stationery, Editorial &amp; Cultural Themes</span>
              </div>
            </div>
          </div>

          <div className={styles.testimonialCard}>
            <div className={styles.testimonialStars} aria-hidden="true">✦ ✦ ✦</div>
            <p>
              Accept digital Shagun directly to your UPI ID or link your gift registry right inside the invitation —
              direct bank-to-bank with zero platform commission.
            </p>
            <div className={styles.testimonialAuthor}>
              <div className={styles.authorAvatar} aria-hidden="true">02</div>
              <div>
                <strong>Direct Shagun UPI</strong>
                <span>Zero Platform Fee · Instant Transfer</span>
              </div>
            </div>
          </div>

          <div className={styles.testimonialCard}>
            <div className={styles.testimonialStars} aria-hidden="true">✦ ✦ ✦</div>
            <p>
              Track guest responses, party sizes, and meal preferences in real time from your Host Dashboard, with
              one-click CSV export and WhatsApp message sharing.
            </p>
            <div className={styles.testimonialAuthor}>
              <div className={styles.authorAvatar} aria-hidden="true">03</div>
              <div>
                <strong>Live RSVP &amp; Host Board</strong>
                <span>Real-Time Counts &amp; Guest Management</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section className={`${styles.section} ${styles.pricingSection}`} id="pricing">
        <div className={`${styles.centerHeading} ${styles.scrollReveal}`}>
          <div className={styles.kicker}>SIMPLE, THOUGHTFUL PRICING</div>
          <h2>Good things, made <em>easy.</em></h2>
          <p>Start free today. Premium paid plans coming soon!</p>
        </div>
        <div className={styles.pricingGrid}>
          <div className={`${styles.priceCard} ${styles.activePlanCard} ${styles.scrollReveal} ${styles.delay1}`}>
            <span className={styles.priceLabel}>STARTER</span>
            <h3>Free</h3>
            <p>For trying something lovely</p>
            <strong>
              ₹0 <small>forever</small>
            </strong>
            <ul>
              <li>
                <Check size={14} /> 1 invitation
              </li>
              <li>
                <Check size={14} /> Basic templates
              </li>
              <li>
                <Check size={14} /> 3-day validity
              </li>
            </ul>
            <button type="button" onClick={openWizard}>
              Start creating <ArrowRight size={15} />
            </button>
          </div>
          <div className={`${styles.priceCard} ${styles.comingSoonCard} ${styles.scrollReveal} ${styles.delay2}`}>
            <div className={styles.comingSoonTag}>COMING SOON</div>
            <span className={styles.priceLabel}>SIGNATURE</span>
            <h3>Beautifully yours</h3>
            <p>For moments worth keeping</p>
            <strong>
              ₹199 <small>one time</small>
            </strong>
            <ul>
              <li>
                <Check size={14} /> Premium templates
              </li>
              <li>
                <Check size={14} /> 7-day validity
              </li>
              <li>
                <Check size={14} /> No watermark
              </li>
            </ul>
            <button type="button" disabled className={styles.comingSoonButton}>
              Coming soon
            </button>
          </div>
          <div className={`${styles.priceCard} ${styles.comingSoonCard} ${styles.scrollReveal} ${styles.delay3}`}>
            <div className={styles.comingSoonTag}>COMING SOON</div>
            <span className={styles.priceLabel}>KEEPSAKE</span>
            <h3>Every detail</h3>
            <p>For celebrations in full bloom</p>
            <strong>
              ₹399 <small>one time</small>
            </strong>
            <ul>
              <li>
                <Check size={14} /> 30-day validity
              </li>
              <li>
                <Check size={14} /> RSVP &amp; countdown
              </li>
              <li>
                <Check size={14} /> Advanced customization
              </li>
            </ul>
            <button type="button" disabled className={styles.comingSoonButton}>
              Coming soon
            </button>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className={`${styles.faqSection} ${styles.scrollReveal}`} id="faq">
        <div>
          <div className={styles.kicker}>A LITTLE CLARITY</div>
          <h2>
            Questions,<br />
            <em>answered.</em>
          </h2>
        </div>
        <div className={styles.faqList}>
          <details open>
            <summary>
              How quickly can I create an invitation? <span>+</span>
            </summary>
            <p>In just a few minutes. Pick a style, add your details, preview it live, and share your one-of-a-kind link.</p>
          </details>
          <details>
            <summary>
              Can guests RSVP from the invitation? <span>+</span>
            </summary>
            <p>Yes. RSVP is built into our platform so you can collect names, guest counts and messages in one place.</p>
          </details>
          <details>
            <summary>
              Can I edit after sharing? <span>+</span>
            </summary>
            <p>Absolutely. Your invitation stays yours. Make changes any time and the link updates instantly.</p>
          </details>
        </div>
      </section>

      {/* Comprehensive Footer */}
      <footer className={`${styles.footer} ${styles.scrollReveal}`} id="contact">
        <div className={styles.footerGrid}>
          <div className={styles.footerBrandCol}>
            <BrandLogo href="#top" variant="footer" />
            <p>For all the meaningful moments worth gathering for.</p>
            <div className={styles.footerSocial}>
              <a
                href={`https://wa.me/${(process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP || "").replace(/\D/g, "")}?text=${encodeURIComponent("Hi TRAXVA team, I need help with my digital invitation.")}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Connect via WhatsApp Support"
              >
                <MessageCircle size={18} />
              </a>
              <span aria-hidden="true">
                <Sparkles size={18} />
              </span>
              <span aria-hidden="true">
                <Heart size={18} />
              </span>
            </div>
          </div>

          <div className={styles.footerCol}>
            <h4>Experience</h4>
            <ul>
              <li>
                <a href="#how-it-works">How it works</a>
              </li>
              <li>
                <a href="#templates">Stationery Collection</a>
              </li>
              <li>
                <a href="#pricing">Thoughtful Pricing</a>
              </li>
              <li>
                <a href="#faq">Frequently Asked</a>
              </li>
            </ul>
          </div>

          <div className={styles.footerCol}>
            <h4>Host Tools</h4>
            <ul>
              <li>
                <button
                  type="button"
                  onClick={openWizard}
                  className={styles.footerTextBtn}
                >
                  Create Invitation
                </button>
              </li>
              <li>
                <Link href={isLoggedIn ? "/dashboard" : "/login?next=/dashboard"}>
                  {isLoggedIn ? "Host Dashboard" : "Host Login"}
                </Link>
              </li>
              <li>
                <a href={`mailto:${process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "support@traxva.in"}`}>
                  {process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "support@traxva.in"}
                </a>
              </li>
            </ul>
          </div>

          <div className={styles.footerCol}>
            <h4>Legal &amp; Trust</h4>
            <ul>
              <li>
                <Link href="/privacy">Privacy Policy</Link>
              </li>
              <li>
                <Link href="/terms">Terms of Service</Link>
              </li>
              <li>
                <Link href="/refunds">Refund Policy</Link>
              </li>
              <li>
                <Link href="/contact">Contact Us</Link>
              </li>
              <li>
                <span>256-Bit SSL Encrypted</span>
              </li>
              <li>
                <span>Direct Bank UPI (Zero Fee)</span>
              </li>
            </ul>
          </div>
        </div>

        <div className={styles.footerBottom}>
          <small>© 2026 TRAXVA · A Product by Eantrax · Made in India, with feeling.</small>
          <span>Crafted for timeless celebrations.</span>
        </div>
      </footer>

      {/* Creation Wizard Overlay */}
      {showWizard && (
        <div
          className={styles.overlay}
          role="dialog"
          aria-modal="true"
          aria-labelledby={!published && editorViewMode === "form" ? "wizard-modal-title" : undefined}
          aria-label={!published && editorViewMode === "canvas" ? "Invitation Canvas Editor" : undefined}
        >
          {!published && editorViewMode === "canvas" ? (
            <div
              data-lenis-prevent="true"
              style={{
                width: "100%",
                height: "100%",
                overflowY: "auto",
                background: "#f4f1ea",
                display: "flex",
                flexDirection: "column",
              }}
            >
              <EditorTopBar
                layoutType={form.layoutType}
                activeField={activeField}
                guidedField={guidedField}
                completedFields={completedFields}
                viewMode={editorViewMode}
                onBackToTemplates={handleBackToTemplates}
                onSelectStep={handleSelectTopBarStep}
                onToggleViewMode={() => {
                  setActiveField(null);
                  setAnchorEl(null);
                  setEditorViewMode("form");
                }}
                onPublishClick={() => setShowPublishModal(true)}
              />

              <div
                ref={canvasStageRef}
                onClick={() => {
                  setActiveField(null);
                  setAnchorEl(null);
                }}
                style={{
                  flex: "1 1 auto",
                  width: "100%",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  padding: isClassicArchitecture ? "32px 16px 64px" : "0",
                }}
              >
                {isClassicArchitecture ? (
                  <div style={{ width: "min(460px, 100%)", margin: "auto" }}>
                    <InvitationMock form={form} editor={editorProps} />
                  </div>
                ) : (
                  <div style={{ width: "100%" }}>
                    <WizardLivePreview
                      invite={livePreviewInvite}
                      mode="canvas"
                      editor={editorProps}
                      onOpenFullPreview={() => setShowFullPreview(true)}
                    />
                  </div>
                )}
              </div>

              <FieldPopover
                activeField={activeField}
                anchorEl={anchorEl}
                values={form}
                onUpdateField={handleEditorUpdateField}
                onClose={() => {
                  setActiveField(null);
                  setAnchorEl(null);
                }}
                onUploadPhoto={(file, target) => uploadPhoto(file, target)}
                uploadingPhoto={isUploadingPhoto}
              />

              <PublishModal
                open={showPublishModal}
                form={form}
                publishing={isPublishing}
                publishError={publishError}
                curatedMusic={CURATED_MUSIC}
                onUpdateField={(key, val) => handleEditorUpdateField(key, val)}
                onClose={() => setShowPublishModal(false)}
                onPublish={publish}
              />
            </div>
          ) : (
          <div className={styles.wizard} data-lenis-prevent="true">
            <button
              type="button"
              className={styles.closeWizard}
              onClick={closeWizard}
              aria-label="Close creation wizard"
            >
              <X size={20} />
            </button>
            {published ? (
              <div className={styles.publishSuccess}>
                <div className={styles.successIcon}>
                  <Check size={24} />
                </div>
                <div className={styles.kicker}>YOUR INVITATION IS READY</div>
                <h2>Send the <em>feeling.</em></h2>
                <p>Your beautiful invitation is live. Share the link directly with your guests, or manage responses from your dashboard.</p>

                {/* Direct Sharing Links */}
                <div className={styles.shareBox}>
                  <Link2 size={16} />
                  <span>{shareUrl}</span>
                  <button type="button" onClick={copyLink}>
                    {copied ? <Check size={15} /> : <Copy size={15} />}
                    {copied ? "Copied" : "Copy"}
                  </button>
                </div>

                <div className={styles.shareButtons}>
                  {form.contact ? (
                    <a
                      href={`https://wa.me/${
                        form.contact.replace(/\D/g, "").length === 10
                          ? `91${form.contact.replace(/\D/g, "")}`
                          : form.contact.replace(/\D/g, "")
                      }?text=${encodeURIComponent(`Here is your live invitation link: ${shareUrl}`)}`}
                      target="_blank"
                      rel="noreferrer"
                      style={{
                        background: "#25D366",
                        color: "#fff",
                        textDecoration: "none",
                        fontWeight: 600,
                      }}
                    >
                      <MessageCircle size={16} /> Send to my WhatsApp (
                      {form.contact.replace(/\D/g, "").length === 10
                        ? `+91 ${form.contact.replace(/\D/g, "")}`
                        : form.contact}
                      )
                    </a>
                  ) : null}
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(
                      `You’re invited! 💍 ${title}. View the invitation: ${shareUrl}`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <Share2 size={16} /> Share with Guests
                  </a>
                  <Link href={`/invite/${slug}`} target="_blank">
                    <ExternalLink size={16} /> View live invitation
                  </Link>
                </div>

                {/* Validity / Expiry Notice */}
                {isMoreThanThreeDaysAway ? (
                  <div className={styles.expiryWarningCard} role="note">
                    <div className={styles.dashboardCardLeft}>
                      <AlertTriangle size={20} color="#a13f35" style={{ flexShrink: 0 }} />
                      <div>
                        <strong>
                          Event is {daysUntilEvent} days away — free link expires in 3 days
                        </strong>
                        <p>
                          Your free link will stop working before your event and does not include RSVP collection. Unlock validity until your event + live RSVPs for ₹99.
                        </p>
                      </div>
                    </div>
                    <a
                      href={`https://wa.me/${(process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP || "").replace(/\D/g, "")}?text=${encodeURIComponent(
                        `Hi TRAXVA team! I want to activate full validity + RSVPs (₹99) for my invitation "${title}" (slug: ${slug}, event date: ${form.date}). Link: ${shareUrl}`
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      className={styles.upgradePayBtn}
                    >
                      Unlock RSVPs &amp; Validity · ₹99 <ArrowRight size={14} />
                    </a>
                  </div>
                ) : (
                  <div className={styles.expiryWarningCard} role="note" style={{ background: "#faf7f2", borderColor: "var(--line)" }}>
                    <div className={styles.dashboardCardLeft}>
                      <Clock size={18} color="#a7553f" style={{ flexShrink: 0 }} />
                      <div>
                        <strong>Free link active for 3 days (view-only)</strong>
                        <p>
                          Copy your link before refreshing. Want guests to submit RSVPs &amp; wishes? Upgrade for ₹99.
                        </p>
                      </div>
                    </div>
                    <a
                      href={`https://wa.me/${(process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP || "").replace(/\D/g, "")}?text=${encodeURIComponent(
                        `Hi TRAXVA team! I want to unlock RSVP collection (₹99) for my invitation "${title}" (slug: ${slug}, event date: ${form.date}). Link: ${shareUrl}`
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      className={styles.upgradePayBtn}
                    >
                      Unlock RSVPs · ₹99 <ArrowRight size={14} />
                    </a>
                  </div>
                )}

                {/* Host Dashboard Option */}
                {isLoggedIn ? (
                  <div className={styles.dashboardCard}>
                    <div className={styles.dashboardCardLeft}>
                      <BarChart3 size={20} color="#a7553f" />
                      <div>
                        <strong>Your Host Dashboard is ready</strong>
                        <p>Track RSVPs, manage guest list, and send automated WhatsApp reminders.</p>
                      </div>
                    </div>
                    <Link href={`/dashboard?slug=${slug}`} className={styles.dashboardLinkBtn}>
                      Open Host Dashboard <ArrowRight size={14} />
                    </Link>
                  </div>
                ) : (
                  <div className={styles.dashboardCard}>
                    <div className={styles.dashboardCardLeft}>
                      <LockKeyhole size={20} color="#a7553f" />
                      <div>
                        <strong>Want to track RSVPs &amp; Guest List?</strong>
                        <p>Sign in to your free host dashboard to monitor attendance and RSVPs in real time.</p>
                      </div>
                    </div>
                    <Link
                      href={`/login?next=${encodeURIComponent(`/dashboard?slug=${slug}`)}`}
                      className={styles.dashboardLinkBtn}
                    >
                      Sign in for Dashboard <ArrowRight size={14} />
                    </Link>
                  </div>
                )}

                <div style={{ display: "flex", gap: "12px", justifyContent: "center", flexWrap: "wrap", marginTop: "24px" }}>
                  <button
                    type="button"
                    className={styles.primaryCta}
                    onClick={resetWizardForNewInvitation}
                  >
                    + Create Another Invitation
                  </button>
                  <button
                    type="button"
                    className={styles.secondaryCta}
                    onClick={closeWizard}
                  >
                    Back to TRAXVA
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className={styles.wizardHeader}>
                  <div>
                    <div className={styles.kicker}>CREATE YOUR INVITATION</div>
                    <h2 id="wizard-modal-title">
                      Let&apos;s make it <em>yours.</em>
                    </h2>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
                    <button
                      type="button"
                      onClick={() => setEditorViewMode("canvas")}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                        padding: "7px 14px",
                        borderRadius: "9999px",
                        border: "1px solid #d5cec2",
                        background: "#ffffff",
                        color: "#171615",
                        fontSize: "12px",
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      Canvas View
                    </button>
                    <div className={styles.progressSteps} aria-label={`Step ${step} of 4`}>
                      {[1, 2, 3, 4].map((number) => (
                        <span key={number} className={step >= number ? styles.currentStep : ""}>
                          {number}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className={styles.wizardBody}>
                  <div className={styles.formColumn}>
                    {step === 1 && (
                      <>
                        <h3>What are we celebrating?</h3>
                        <p className={styles.formHint}>Choose the feeling that fits your moment.</p>
                        <div className={styles.eventGrid}>
                          {eventTypes.map((event) => (
                            <button
                              type="button"
                              key={event.name}
                              className={`${styles.eventChoice} ${
                                form.eventType === event.name ? styles.selectedChoice : ""
                              }`}
                              onClick={() => update("eventType", event.name)}
                            >
                              <span>{event.icon}</span>
                              <strong>{event.name}</strong>
                              <small>{event.copy}</small>
                              {form.eventType === event.name && <Check size={15} />}
                            </button>
                          ))}
                        </div>
                      </>
                    )}

                    {step === 2 && (
                      <>
                        <h3>Tell us about your moment</h3>
                        <p className={styles.formHint}>These details bring your invitation to life.</p>
                        <div className={styles.formGrid}>
                          <label htmlFor="wizard-firstName">
                            {form.eventType === "Birthday" ? "Celebrant name *" : "First name *"}
                            <input
                              id="wizard-firstName"
                              name="firstName"
                              autoComplete="given-name"
                              maxLength={80}
                              required
                              value={form.firstName}
                              onChange={(e) => update("firstName", e.target.value)}
                              placeholder={form.eventType === "Birthday" ? "e.g. Aarav" : "e.g. Rahul"}
                            />
                          </label>

                          <label htmlFor="wizard-secondName">
                            {form.eventType === "Birthday" ? "Age" : "Second name *"}
                            <input
                              id="wizard-secondName"
                              name="secondName"
                              autoComplete="family-name"
                              maxLength={80}
                              required={form.eventType !== "Birthday"}
                              value={form.eventType === "Birthday" ? form.age : form.secondName}
                              onChange={(e) =>
                                update(form.eventType === "Birthday" ? "age" : "secondName", e.target.value)
                              }
                              placeholder={form.eventType === "Birthday" ? "e.g. 25th" : "e.g. Ananya"}
                            />
                          </label>

                          <label htmlFor="wizard-date">
                            Date *
                            <input
                              id="wizard-date"
                              name="date"
                              type="date"
                              required
                              min={MIN_DATE_STR}
                              max={MAX_DATE_STR}
                              value={form.date}
                              onChange={(e) => update("date", e.target.value)}
                            />
                          </label>

                          <label htmlFor="wizard-time">
                            Time *
                            <input
                              id="wizard-time"
                              name="time"
                              type="time"
                              required
                              value={form.time}
                              onChange={(e) => update("time", e.target.value)}
                            />
                          </label>

                          {isMoreThanThreeDaysAway && (
                            <div className={`${styles.dateValidityHint} ${styles.fullField}`} role="note">
                              <AlertTriangle size={15} color="#a13f35" style={{ flexShrink: 0 }} />
                              <span>
                                Your event is in <strong>{daysUntilEvent} days</strong>. Free links stay active for <strong>3 days</strong> — you can publish a 3-day preview now and unlock validity until your event for <strong>₹99</strong>.
                              </span>
                            </div>
                          )}

                          <label htmlFor="wizard-venue" className={styles.fullField}>
                            Venue name *
                            <input
                              id="wizard-venue"
                              name="venue"
                              autoComplete="organization"
                              maxLength={150}
                              required
                              value={form.venue}
                              onChange={(e) => update("venue", e.target.value)}
                              placeholder="e.g. The Taj Palace, Mumbai"
                            />
                          </label>

                          <label htmlFor="wizard-address" className={styles.fullField}>
                            Address
                            <input
                              id="wizard-address"
                              name="address"
                              autoComplete="street-address"
                              maxLength={250}
                              value={form.address}
                              onChange={(e) => update("address", e.target.value)}
                              placeholder="e.g. Apollo Bunder, Colaba, Mumbai"
                            />
                          </label>

                          <label htmlFor="wizard-contact" className={styles.fullField}>
                            Host WhatsApp / Phone <span>(10-digit mobile number)</span>
                            <input
                              id="wizard-contact"
                              name="contact"
                              type="tel"
                              autoComplete="tel"
                              inputMode="numeric"
                              pattern="[0-9]{10}"
                              maxLength={10}
                              value={form.contact}
                              onChange={(e) =>
                                update("contact", e.target.value.replace(/\D/g, "").slice(0, 10))
                              }
                              placeholder="9876543210"
                            />
                          </label>

                          <label htmlFor="wizard-maps" className={styles.fullField}>
                            Google Maps link <span>(optional)</span>
                            <input
                              id="wizard-maps"
                              name="maps"
                              maxLength={300}
                              value={form.maps}
                              onChange={(e) => update("maps", e.target.value)}
                              placeholder="https://maps.app.goo.gl/..."
                            />
                          </label>

                          <label htmlFor="wizard-photo" className={styles.fullField}>
                            Cover photo <span>(optional)</span>
                            <input
                              id="wizard-photo"
                              name="photo"
                              type="file"
                              accept="image/jpeg,image/png,image/webp,image/gif"
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) uploadPhoto(f);
                              }}
                            />
                          </label>

                          <label htmlFor="wizard-message" className={styles.fullField}>
                            A note for your guests
                            <textarea
                              id="wizard-message"
                              name="message"
                              maxLength={1500}
                              value={form.message}
                              onChange={(e) => update("message", e.target.value)}
                              placeholder="We would love to celebrate this special day with you..."
                            />
                          </label>

                          <div className={styles.eventsBox}>
                            <div className={styles.eventsHeader}>
                              <div>
                                <strong>Celebration Events &amp; Schedule (Optional)</strong>
                                <small>Add each ceremony (e.g. Haldi, Muhurtham, Reception) with its own date, time &amp; place.</small>
                              </div>
                              <button
                                type="button"
                                className={styles.addEventBtn}
                                onClick={addEvent}
                                disabled={form.events.length >= 10}
                              >
                                <Plus size={14} /> Add Event
                              </button>
                            </div>

                            {form.events.length === 0 ? (
                              <p className={styles.eventsEmptyHint}>
                                No extra events added yet. Click &ldquo;Add Event&rdquo; if your celebration has multiple ceremonies.
                              </p>
                            ) : (
                              <div className={styles.eventsList}>
                                {form.events.map((ev, index) => (
                                  <div key={index} className={styles.eventItemCard}>
                                    <div className={styles.eventItemTop}>
                                      <span>Event #{index + 1}</span>
                                      <button
                                        type="button"
                                        className={styles.removeEventBtn}
                                        onClick={() => removeEvent(index)}
                                        aria-label={`Remove Event #${index + 1}`}
                                      >
                                        <Trash2 size={13} /> Remove
                                      </button>
                                    </div>
                                    <div className={styles.eventItemGrid}>
                                      <label className={styles.fullField}>
                                        Event name *
                                        <input
                                          maxLength={80}
                                          value={ev.name}
                                          onChange={(e) => updateEvent(index, "name", e.target.value)}
                                          placeholder="e.g. Haldi, Shubha Muhurtham, Reception"
                                        />
                                      </label>
                                      <label>
                                        Date *
                                        <input
                                          type="date"
                                          min={MIN_DATE_STR}
                                          max={MAX_DATE_STR}
                                          value={ev.date}
                                          onChange={(e) => updateEvent(index, "date", e.target.value)}
                                        />
                                      </label>
                                      <label>
                                        Time *
                                        <input
                                          type="time"
                                          value={ev.time}
                                          onChange={(e) => updateEvent(index, "time", e.target.value)}
                                        />
                                      </label>
                                      <label className={styles.fullField}>
                                        Venue / Place *
                                        <input
                                          maxLength={150}
                                          value={ev.venue}
                                          onChange={(e) => updateEvent(index, "venue", e.target.value)}
                                          placeholder="e.g. Shanthi Mahal"
                                        />
                                      </label>
                                      <label className={styles.fullField}>
                                        Address / City <span>(optional)</span>
                                        <input
                                          maxLength={200}
                                          value={ev.address}
                                          onChange={(e) => updateEvent(index, "address", e.target.value)}
                                          placeholder="e.g. Anna Nagar, Chennai"
                                        />
                                      </label>
                                      <label className={styles.fullField}>
                                        Google Maps link <span>(optional)</span>
                                        <input
                                          maxLength={300}
                                          value={ev.maps || ""}
                                          onChange={(e) => updateEvent(index, "maps", e.target.value)}
                                          placeholder="https://maps.app.goo.gl/..."
                                        />
                                      </label>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>

                          <div className={styles.shagunBox}>
                            <div className={styles.shagunHeader}>
                              <Gift size={16} /> <strong>Digital Shagun &amp; Gift Registry (Optional)</strong>
                            </div>
                            <label htmlFor="wizard-shagunUpi" className={styles.fullField}>
                              UPI ID for Digital Shagun <span>(GPay / PhonePe / Paytm / BHIM)</span>
                              <input
                                id="wizard-shagunUpi"
                                name="shagunUpi"
                                maxLength={80}
                                placeholder="e.g. host@okhdfcbank or 9876543210@paytm"
                                value={form.shagunUpi}
                                onChange={(e) => update("shagunUpi", e.target.value.trim())}
                              />
                            </label>
                            <label htmlFor="wizard-registryUrl" className={styles.fullField}>
                              Gift Registry Link <span>(Amazon Wishlist, etc.)</span>
                              <input
                                id="wizard-registryUrl"
                                name="registryUrl"
                                maxLength={300}
                                placeholder="https://www.amazon.in/... or wishlist link"
                                value={form.registryUrl}
                                onChange={(e) => update("registryUrl", e.target.value.trim())}
                              />
                            </label>
                          </div>
                        </div>
                      </>
                    )}

                    {step === 3 && (
                      <>
                        <h3>Choose your invitation architecture</h3>
                        <p className={styles.formHint}>Select how your guests experience your celebration story.</p>
                        <div className={styles.designList} style={{ marginBottom: "26px" }}>
                          {ARCHITECTURE_LAYOUTS.map((arch) => (
                            <button
                              key={arch.id}
                              type="button"
                              className={`${styles.designChoice} ${
                                (form.layoutType || "classic") === arch.id ? styles.selectedChoice : ""
                              }`}
                              onClick={() => update("layoutType", arch.id)}
                            >
                              <span
                                style={{
                                  fontSize: "22px",
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  width: "42px",
                                  height: "42px",
                                  borderRadius: "10px",
                                  background: "#fbf5ea",
                                }}
                              >
                                {arch.icon}
                              </span>
                              <div>
                                <strong>{arch.title}</strong>
                                <small>{arch.desc}</small>
                              </div>
                              {(form.layoutType || "classic") === arch.id && <Check size={16} />}
                            </button>
                          ))}
                        </div>

                        <h3>Choose stationery foil theme</h3>
                        <p className={styles.formHint}>A little visual soul for your big moment.</p>
                        <div className={styles.designList}>
                          {templates.map((name, index) => {
                            const normKey = resolveThemeKey(name).toLowerCase();
                            const swatchClass =
                              (styles as Record<string, string>)[`swatch_${normKey}`] ||
                              (styles as Record<string, string>)[`swatch${index}`];
                            return (
                              <button
                                key={name}
                                type="button"
                                className={`${styles.designChoice} ${template === name ? styles.selectedChoice : ""}`}
                                onClick={() => selectTemplate(name, true)}
                              >
                                <span className={`${styles.designSwatch} ${swatchClass}`} />
                                <div>
                                  <strong>{name}</strong>
                                  <small>{templateDescriptions[name] || "Warm, timeless & golden"}</small>
                                </div>
                                {template === name && <Check size={16} />}
                              </button>
                            );
                          })}
                        </div>

                        {activePreset?.subPresets && activePreset.subPresets.length > 0 && (
                          <div style={{ marginTop: "16px", padding: "14px 16px", borderRadius: "12px", background: "#fbf6ed", border: "1px solid #e7dcc6" }}>
                            <strong style={{ display: "block", fontSize: "13px", color: "#3a0d12", marginBottom: "4px" }}>
                              Regional Ritual Preset ({activePreset.name})
                            </strong>
                            <small style={{ display: "block", fontSize: "12px", color: "#6d655b", marginBottom: "10px" }}>
                              Optional: pre-fill traditional events &amp; invitation wording
                            </small>
                            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                              {activePreset.subPresets.map((sub) => (
                                <button
                                  key={sub.id}
                                  type="button"
                                  onClick={() => applySubPreset(sub)}
                                  style={{
                                    padding: "7px 12px",
                                    borderRadius: "999px",
                                    border: "1px solid #b8861b",
                                    background: "#fff",
                                    color: "#3a0d12",
                                    fontSize: "12px",
                                    fontWeight: 600,
                                    cursor: "pointer",
                                  }}
                                >
                                  {sub.label} · {sub.description}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        <div className={styles.musicBox}>
                          <div className={styles.musicHeader}>
                            <Volume2 size={16} /> <strong>Curated Background Music</strong>
                            <small>Plays when guests break the wax seal</small>
                          </div>
                          <div className={styles.musicList}>
                            {CURATED_MUSIC.map((track) => {
                              const isSelected = form.musicUrl === track.url;
                              const isPlaying = previewPlaying === track.url;
                              return (
                                <div
                                  key={track.id}
                                  className={`${styles.musicItem} ${
                                    isSelected ? styles.selectedMusicItem : ""
                                  }`}
                                  onClick={() => update("musicUrl", track.url)}
                                  role="button"
                                  tabIndex={0}
                                >
                                  <button
                                    type="button"
                                    className={styles.musicPlayBtn}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      togglePreviewAudio(track.url);
                                    }}
                                    aria-label={isPlaying ? "Pause preview" : "Play preview"}
                                  >
                                    {isPlaying ? <Pause size={14} /> : <Play size={14} />}
                                  </button>
                                  <div className={styles.musicInfo}>
                                    <strong>{track.title}</strong>
                                    <span>{track.tag}</span>
                                  </div>
                                  {isSelected && <Check size={16} className={styles.musicCheck} />}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </>
                    )}

                    {step === 4 && (
                      <div className={styles.reviewSummaryWrap}>
                        <h3>One last look</h3>
                        <p className={styles.formHint}>Review your celebration details before publishing your live link.</p>

                        <div className={styles.reviewCard}>
                          <div className={styles.reviewRow}>
                            <span className={styles.reviewLabel}>Honoring</span>
                            <strong className={styles.reviewValue}>
                              {form.eventType === "Birthday"
                                ? form.firstName || "Celebrant"
                                : form.firstName && form.secondName
                                  ? `${form.firstName} & ${form.secondName}`
                                  : form.firstName || form.secondName || "Celebrants"}
                            </strong>
                          </div>

                          <div className={styles.reviewRow}>
                            <span className={styles.reviewLabel}>Celebration</span>
                            <span className={styles.reviewValue}>
                              {form.eventType} · {template} Foil
                            </span>
                          </div>

                          <div className={styles.reviewRow}>
                            <span className={styles.reviewLabel}>Date &amp; Time</span>
                            <span className={styles.reviewValue}>
                              {prettyDate(form.date)} {form.time ? `· ${timeLabel(form.time)}` : ""}
                            </span>
                          </div>

                          <div className={styles.reviewRow}>
                            <span className={styles.reviewLabel}>Venue</span>
                            <span className={styles.reviewValue}>
                              {form.venue.trim() || "Venue not set"}
                              {form.address && (
                                <small className={styles.reviewSubAddress}>{form.address}</small>
                              )}
                            </span>
                          </div>

                          <div className={styles.reviewRow}>
                            <span className={styles.reviewLabel}>Experience</span>
                            <span className={styles.reviewValue}>
                              {ARCHITECTURE_LAYOUTS.find((a) => a.id === (form.layoutType || "classic"))?.title || "Classic Stationery"} · {CURATED_MUSIC.find((m) => m.url === form.musicUrl)?.title || "Soundtrack"}
                            </span>
                          </div>

                          {form.contact && (
                            <div className={styles.reviewRow}>
                              <span className={styles.reviewLabel}>Contact</span>
                              <span className={styles.reviewValue}>{form.contact}</span>
                            </div>
                          )}

                          {form.shagunUpi && (
                            <div className={styles.reviewRow}>
                              <span className={styles.reviewLabel}>Digital Shagun</span>
                              <span className={styles.reviewValue}>UPI ({form.shagunUpi})</span>
                            </div>
                          )}
                        </div>

                        {/* Dedicated Cover & Gallery Photo Box in Form Column */}
                        <div className={styles.reviewPhotoBox}>
                          <div className={styles.reviewPhotoHeader}>
                            <div>
                              <strong>Celebration Cover Photo</strong>
                              <small>
                                {form.coverPhotoUrl
                                  ? "Personalized photo attached · Adjust crop inside frame"
                                  : "Add a couple or venue photo and position it inside the template frame"}
                              </small>
                            </div>
                            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                              {form.coverPhotoUrl && (
                                <button
                                  type="button"
                                  className={styles.reviewUploadBtn}
                                  onClick={() =>
                                    setAdjusterTarget({
                                      imageSrc: form.coverPhotoUrl,
                                      slot: "cover",
                                      revokeOnClose: false,
                                    })
                                  }
                                >
                                  Adjust in Frame
                                </button>
                              )}
                              <label className={styles.reviewUploadBtn}>
                                {isUploadingPhoto ? "Uploading..." : form.coverPhotoUrl ? "Change Photo" : "+ Add Photo"}
                                <input
                                  type="file"
                                  accept="image/*"
                                  style={{ display: "none" }}
                                  onChange={(e) => {
                                    const f = e.target.files?.[0];
                                    if (f) openPhotoAdjusterFromFile(f, "cover");
                                    e.target.value = "";
                                  }}
                                />
                              </label>
                            </div>
                          </div>
                          {form.coverPhotoUrl && (
                            <div className={styles.reviewPhotoThumb}>
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={form.coverPhotoUrl} alt="Cover preview" />
                              <span>Backdrop photo attached ✓</span>
                            </div>
                          )}

                          {/* Gallery Slots for multi-photo templates (Watercolor, Polaroid, etc.) */}
                          <div
                            style={{
                              marginTop: "14px",
                              paddingTop: "14px",
                              borderTop: "1px dashed rgba(180, 148, 91, 0.35)",
                            }}
                          >
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", marginBottom: "10px" }}>
                              <div>
                                <strong style={{ fontSize: "13px", display: "block" }}>
                                  Story &amp; Gallery Photos ({form.galleryUrls.length}/4)
                                </strong>
                                <small style={{ fontSize: "11px", color: "#76695b" }}>
                                  {(form.layoutType || "").toLowerCase() === "watercolor"
                                    ? "Used for Bride/Groom portraits, Love Story & Moments gallery"
                                    : (form.layoutType || "").toLowerCase() === "polaroid"
                                    ? "Used for the 35mm film-strip Polaroid roll"
                                    : "Optional extra photos for gallery & story sections"}
                                </small>
                              </div>
                              {form.galleryUrls.length < 4 && (
                                <label className={styles.reviewUploadBtn}>
                                  + Add Gallery Photo
                                  <input
                                    type="file"
                                    accept="image/*"
                                    style={{ display: "none" }}
                                    onChange={(e) => {
                                      const f = e.target.files?.[0];
                                      if (f) openPhotoAdjusterFromFile(f, "gallery");
                                      e.target.value = "";
                                    }}
                                  />
                                </label>
                              )}
                            </div>

                            {form.galleryUrls.length > 0 && (
                              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(110px, 1fr))", gap: "10px" }}>
                                {form.galleryUrls.map((url, idx) => (
                                  <div
                                    key={`${url}-${idx}`}
                                    style={{
                                      border: "1px solid rgba(180, 148, 91, 0.35)",
                                      borderRadius: "10px",
                                      padding: "6px",
                                      background: "#fff",
                                      display: "flex",
                                      flexDirection: "column",
                                      gap: "6px",
                                    }}
                                  >
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img
                                      src={url}
                                      alt={`Gallery ${idx + 1}`}
                                      style={{ width: "100%", height: "72px", objectFit: "cover", borderRadius: "6px" }}
                                    />
                                    <div style={{ display: "flex", justifyContent: "space-between", gap: "4px" }}>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setAdjusterTarget({
                                            imageSrc: url,
                                            slot: "gallery",
                                            galleryIndex: idx,
                                            revokeOnClose: false,
                                          })
                                        }
                                        style={{
                                          flex: 1,
                                          fontSize: "10px",
                                          padding: "4px",
                                          borderRadius: "6px",
                                          border: "1px solid #d7cbb8",
                                          background: "#faf6ee",
                                          cursor: "pointer",
                                        }}
                                      >
                                        Adjust
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setForm((cur) => ({
                                            ...cur,
                                            galleryUrls: cur.galleryUrls.filter((_, i) => i !== idx),
                                          }))
                                        }
                                        style={{
                                          fontSize: "10px",
                                          padding: "4px 6px",
                                          borderRadius: "6px",
                                          border: "1px solid #e6c6c1",
                                          background: "#fff5f4",
                                          color: "#a84438",
                                          cursor: "pointer",
                                        }}
                                      >
                                        ✕
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Quick Navigation Adjustments */}
                        <div className={styles.reviewQuickNav}>
                          <span>Need to modify anything?</span>
                          <div className={styles.reviewQuickBtns}>
                            <button type="button" onClick={() => setStep(2)}>
                              ✏️ Edit Details (Step 2)
                            </button>
                            <button type="button" onClick={() => setStep(3)}>
                              🎨 Change Theme &amp; Music (Step 3)
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className={styles.previewColumn}>
                    <div className={styles.previewLabel}>
                      <span>LIVE PREVIEW</span>
                      {step >= 3 && (
                        <button
                          type="button"
                          onClick={() => setShowFullPreview(true)}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "5px",
                            background: "rgba(180, 148, 91, 0.14)",
                            border: "1px solid rgba(180, 148, 91, 0.45)",
                            color: "var(--ink)",
                            borderRadius: "999px",
                            padding: "4px 10px",
                            fontSize: "11px",
                            fontWeight: 600,
                            cursor: "pointer",
                          }}
                        >
                          <Eye size={12} /> Full Interactive Preview
                        </button>
                      )}
                    </div>
                    {isClassicArchitecture ? (
                      <InvitationMock form={form} compact={true} />
                    ) : (
                      <WizardLivePreview
                        invite={livePreviewInvite}
                        onOpenFullPreview={() => setShowFullPreview(true)}
                      />
                    )}
                    {step >= 3 && (
                      <button
                        type="button"
                        onClick={() => setShowFullPreview(true)}
                        style={{
                          marginTop: isClassicArchitecture ? "-18px" : "0",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "6px",
                          background: "transparent",
                          border: "none",
                          color: "var(--terracotta)",
                          fontSize: "12px",
                          fontWeight: 600,
                          cursor: "pointer",
                          textDecoration: "underline",
                          textUnderlineOffset: "3px",
                        }}
                      >
                        <Sparkles size={12} /> Experience {ARCHITECTURE_LAYOUTS.find((a) => a.id === (form.layoutType || "classic"))?.title || "Classic Stationery"} live
                      </button>
                    )}
                  </div>
                </div>

                <div className={styles.wizardFooter}>
                  {step > 1 ? (
                    <button type="button" className={styles.backButton} onClick={() => setStep(step - 1)}>
                      <ChevronLeft size={16} /> Back
                    </button>
                  ) : (
                    <span />
                  )}
                  {publishError && (
                    <p role="alert" style={{ color: "#c2593f", fontSize: "12px", margin: "0 12px", fontWeight: 500 }}>
                      {publishError}
                    </p>
                  )}
                  <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap", justifyContent: "flex-end" }}>
                    {step >= 3 && (
                      <button
                        type="button"
                        onClick={() => setShowFullPreview(true)}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "6px",
                          background: "transparent",
                          border: "1px solid var(--line)",
                          color: "var(--ink)",
                          padding: "11px 16px",
                          fontSize: "12px",
                          fontWeight: 600,
                          cursor: "pointer",
                        }}
                      >
                        <Eye size={15} /> Live Preview
                      </button>
                    )}
                    {step < 4 ? (
                      <button
                        type="button"
                        className={styles.nextButton}
                        onClick={() => {
                          if (validateStep(step)) {
                            setStep(step + 1);
                          }
                        }}
                      >
                        Continue <ChevronRight size={16} />
                      </button>
                    ) : (
                      <button
                        type="button"
                        className={styles.publishButton}
                        onClick={publish}
                        disabled={isPublishing}
                      >
                        {isPublishing ? "Publishing celebration..." : "Publish invitation"}{" "}
                        <ArrowRight size={16} />
                      </button>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
          )}
        </div>
      )}

      {showFullPreview && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Full Live Invitation Preview"
          data-lenis-prevent="true"
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 200,
            background: "#faf7f0",
            overflowY: "auto",
            overscrollBehavior: "contain",
          }}
        >
          <Suspense fallback={null}>
            <InviteClient
              slug="live-preview"
              previewMode={true}
              onClosePreview={() => setShowFullPreview(false)}
              invite={livePreviewInvite}
            />
          </Suspense>
        </div>
      )}

      {isPublishing && (
        <HeartLoader
          variant="fullscreen"
          theme="gold"
          messages={[
            "Binding celebration memories...",
            "Forging your bespoke invitation link...",
            "Sealing stationery with golden foil...",
            "Your celebration is almost live...",
          ]}
          subtext="Crafting your bespoke invitation"
        />
      )}
      {adjusterTarget && (
        <PhotoFrameAdjuster
          imageSrc={adjusterTarget.imageSrc}
          frameShape={getFrameShapeForLayout(form.layoutType, adjusterTarget.slot)}
          title={
            adjusterTarget.slot === "cover"
              ? "Adjust Cover Photo in Template Frame"
              : `Adjust Gallery Photo #${(adjusterTarget.galleryIndex ?? form.galleryUrls.length) + 1}`
          }
          isSaving={isUploadingPhoto}
          onCancel={closePhotoAdjuster}
          onApply={async (croppedFile) => {
            const { slot, galleryIndex } = adjusterTarget;
            closePhotoAdjuster();
            await uploadPhoto(croppedFile, slot, galleryIndex);
          }}
        />
      )}
      {isUploadingPhoto && (
        <HeartLoader
          variant="fullscreen"
          theme="gold"
          size="sm"
          messages={["Uploading celebration photo...", "Polishing image resolution..."]}
          subtext="Please wait a moment"
        />
      )}
    </main>
  );
}
