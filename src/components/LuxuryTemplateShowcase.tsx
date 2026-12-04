"use client";

import { useEffect, useRef, useState, type MouseEvent, type WheelEvent } from "react";
import Link from "next/link";
import { motion, useMotionValue, useSpring, type PanInfo } from "framer-motion";
import { ArrowLeft, ArrowRight, ExternalLink, Sparkles } from "lucide-react";
import styles from "./LuxuryTemplateShowcase.module.css";
import WizardLivePreview from "@/components/WizardLivePreview";
import type { Invite } from "@/app/invite/[slug]/InviteClient";
import {
  MARKETPLACE_PRESETS,
  type MarketplaceCategory,
  type TemplatePreset,
} from "@/lib/templatePresets";

/** Parse `"14 · 02 · 2027"` style display dates into `"2027-02-14"` ISO strings. */
function parseSampleDateToIso(sampleDate: string): string {
  const parts = sampleDate.split("·").map((s) => s.trim());
  if (parts.length === 3 && parts[2].length === 4) {
    return `${parts[2]}-${parts[1].padStart(2, "0")}-${parts[0].padStart(2, "0")}`;
  }
  return "2027-02-14";
}

function buildSampleInvite(tmpl: TemplatePreset): Invite {
  const isoDate = parseSampleDateToIso(tmpl.sampleDate);
  return {
    id: `showcase-${tmpl.id}`,
    slug: "demo",
    eventType: "Wedding",
    firstName: tmpl.sampleFirstName,
    secondName: tmpl.sampleSecondName,
    date: isoDate,
    time: tmpl.defaultEvents[0]?.time || "19:00",
    venue: tmpl.sampleVenue,
    address: tmpl.sampleVenue,
    maps: "https://maps.google.com",
    message: tmpl.defaultMessage,
    template: tmpl.name,
    layoutType: tmpl.defaultLayout,
    coverPhotoUrl: "",
    galleryUrls: [],
    events: tmpl.defaultEvents.map((ev) => ({
      name: ev.name,
      date: isoDate,
      time: ev.time,
      venue: tmpl.sampleVenue,
    })),
  };
}

export interface LuxuryTemplateShowcaseProps {
  onSelectTemplate?: (templateName: string, preset?: TemplatePreset) => void;
  onOpenWizard?: () => void;
}

const CATEGORIES: Array<"All" | MarketplaceCategory> = [
  "All",
  "Modern & Trendy",
  "Cultural & Regional",
  "Destination & Glam",
  "Editorial & Minimal",
];

/** Compute shortest circular offset from activeIndex so cards fan symmetrically. */
function getRelativeOffset(index: number, activeIndex: number, total: number): number {
  if (total <= 1) return 0;
  if (total === 2) return index === activeIndex ? 0 : 1;
  let diff = index - activeIndex;
  const half = Math.floor(total / 2);
  if (diff > half) diff -= total;
  if (diff < -half) diff += total;
  return diff;
}

interface FannedCardProps {
  tmpl: TemplatePreset;
  rel: number;
  hasEntered: boolean;
  viewportTier: "mobile" | "tablet" | "desktop";
  onBringToFront: () => void;
  onSwipeNext: () => void;
  onSwipePrev: () => void;
  onSelectTemplate?: (templateName: string, preset?: TemplatePreset) => void;
}

function FannedCard({
  tmpl,
  rel,
  hasEntered,
  viewportTier,
  onBringToFront,
  onSwipeNext,
  onSwipePrev,
  onSelectTemplate,
}: FannedCardProps) {
  const isCenter = rel === 0;
  const absRel = Math.abs(rel);
  const isVisible = absRel <= 2;

  // 3D magnetic tilt for active card
  const rawTiltX = useMotionValue(0);
  const rawTiltY = useMotionValue(0);
  const tiltX = useSpring(rawTiltX, { stiffness: 220, damping: 24 });
  const tiltY = useSpring(rawTiltY, { stiffness: 220, damping: 24 });

  const themeClass =
    (styles as Record<string, string>)[tmpl.showcaseStyleKey] || styles.themeRoyalKalyanam;
  const previewSlug = `demo?theme=${encodeURIComponent(tmpl.themeKey)}&layout=${encodeURIComponent(tmpl.defaultLayout)}&demo=true`;

  // Horizontal spread adapts cleanly so outer cards stay framed without edge clipping
  const primarySpread = viewportTier === "mobile" ? 46 : viewportTier === "tablet" ? 135 : 175;
  const secondarySpread = viewportTier === "mobile" ? 78 : viewportTier === "tablet" ? 225 : 300;
  const isCompact = viewportTier === "mobile";

  let targetX = 0;
  let targetY = 0;
  let targetRotate = 0;
  let targetScale = 1;
  let targetOpacity = 1;
  let zIndex = 40;

  if (!hasEntered) {
    // Stacked neatly before scroll-triggered Deal & Fan
    targetX = 0;
    targetY = absRel * 6;
    targetRotate = 0;
    targetScale = 0.92 - absRel * 0.02;
    targetOpacity = absRel <= 2 ? 1 : 0;
    zIndex = 40 - absRel * 5;
  } else if (isCenter) {
    targetX = 0;
    targetY = -10;
    targetRotate = 0;
    targetScale = 1;
    targetOpacity = 1;
    zIndex = 40;
  } else if (absRel === 1) {
    targetX = rel * primarySpread;
    targetY = 20;
    targetRotate = rel * (isCompact ? 5 : 6.5);
    targetScale = 0.91;
    targetOpacity = 0.94;
    zIndex = 30;
  } else if (absRel === 2) {
    targetX = rel * secondarySpread;
    targetY = 40;
    targetRotate = rel * (isCompact ? 8 : 11);
    targetScale = 0.83;
    targetOpacity = 0.78;
    zIndex = 20;
  } else {
    targetX = 0;
    targetY = 54;
    targetRotate = 0;
    targetScale = 0.76;
    targetOpacity = 0;
    zIndex = 10;
  }

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;

    e.currentTarget.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - rect.top}px`);

    if (isCenter) {
      rawTiltY.set((px - 0.5) * 9);
      rawTiltX.set((0.5 - py) * 9);
    }
  };

  const handleMouseLeave = () => {
    rawTiltX.set(0);
    rawTiltY.set(0);
  };

  const handleDragEnd = (_event: globalThis.MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (!isCenter) return;
    if (info.offset.x < -55 || info.velocity.x < -400) {
      onSwipeNext();
    } else if (info.offset.x > 55 || info.velocity.x > 400) {
      onSwipePrev();
    }
  };

  return (
    <motion.div
      className={`${styles.deckCardSlot} ${isCenter ? styles.deckCardActive : ""}`}
      style={{
        zIndex,
        rotateX: isCenter ? tiltX : 0,
        rotateY: isCenter ? tiltY : 0,
        pointerEvents: isVisible ? "auto" : "none",
      }}
      initial={{ x: 0, y: 24, rotate: 0, scale: 0.9, opacity: 0 }}
      animate={{
        x: targetX,
        y: targetY,
        rotate: targetRotate,
        scale: targetScale,
        opacity: targetOpacity,
      }}
      whileHover={
        !isCenter && isVisible
          ? {
              x: rel * (absRel === 1 ? primarySpread + 24 : secondarySpread + 18),
              y: targetY - 12,
              rotate: rel * (absRel === 1 ? 4.5 : 9.5),
              scale: targetScale + 0.03,
            }
          : undefined
      }
      transition={{
        type: "spring",
        stiffness: 200,
        damping: 22,
        mass: 0.85,
      }}
      drag={isCenter ? "x" : false}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.35}
      onDragEnd={handleDragEnd}
      onClick={() => {
        if (!isCenter) onBringToFront();
      }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      <div className={`${styles.luxuryCard} ${themeClass}`}>
        {/* Specular Gold Foil Reflection */}
        <div className={styles.foilSheen} aria-hidden="true" />

        {/* Top Luxury Badge */}
        <div className={styles.topBadge}>{tmpl.badge}</div>

        {tmpl.defaultLayout !== "classic" && isVisible ? (
          <>
            <div className={styles.cardLiveViewport}>
              <WizardLivePreview invite={buildSampleInvite(tmpl)} mode="card" />
            </div>
            <div className={styles.cardLiveCaption}>
              <span className={styles.cardLiveName}>{tmpl.name}</span>
              <span className={styles.cardLiveLayoutTag}>{tmpl.subtitle}</span>
            </div>
          </>
        ) : (
          <>
            {/* Inner Foil Stamped Border & Corner Flourishes */}
            <div className={styles.innerBorder} aria-hidden="true">
              <span className={`${styles.cornerFlourish} ${styles.tl}`}>{tmpl.crestIcon}</span>
              <span className={`${styles.cornerFlourish} ${styles.tr}`}>{tmpl.crestIcon}</span>
              <span className={`${styles.cornerFlourish} ${styles.bl}`}>{tmpl.crestIcon}</span>
              <span className={`${styles.cornerFlourish} ${styles.br}`}>{tmpl.crestIcon}</span>
            </div>

            {/* Card Centerpiece Content */}
            <div className={styles.cardContent}>
              <div className={styles.cardCrest}>
                <div className={styles.crestIcon} aria-hidden="true">
                  {tmpl.crestIcon}
                </div>
                <span className={styles.cardKicker}>{tmpl.kicker}</span>
                <p className={styles.cardEyebrow}>{tmpl.eyebrow}</p>
              </div>

              <div className={styles.cardNamesBox}>
                <h3 className={styles.cardNames}>
                  {tmpl.sampleFirstName} <i className={styles.cardAmpersand}>&amp;</i> {tmpl.sampleSecondName}
                </h3>
                <p className={styles.cardTagline}>“{tmpl.tagline}”</p>
              </div>

              <div className={styles.cardFooterDetails}>
                <div className={styles.cardDivider} aria-hidden="true">
                  <span /> {tmpl.crestIcon} <span />
                </div>
                <strong className={styles.cardDate}>{tmpl.sampleDate}</strong>
                <span className={styles.cardVenue}>{tmpl.sampleVenue}</span>
              </div>
            </div>
          </>
        )}

        {/* Hover Overlay with Live Actions (Active Card) */}
        {isCenter && (
          <div className={styles.hoverActionOverlay}>
            <Link
              href={`/invite/${previewSlug}`}
              target="_blank"
              className={styles.previewActionBtn}
              aria-label={`Live Guest Preview of ${tmpl.name}`}
              onClick={(e) => e.stopPropagation()}
            >
              <ExternalLink size={14} aria-hidden="true" /> Live Guest Preview ↗
            </Link>
            {onSelectTemplate && (
              <button
                type="button"
                className={styles.useTemplateBtn}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectTemplate(tmpl.name, tmpl);
                }}
              >
                Select this stationery
              </button>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
}

export default function LuxuryTemplateShowcase({
  onSelectTemplate,
  onOpenWizard,
}: LuxuryTemplateShowcaseProps) {
  const [activeCategory, setActiveCategory] = useState<"All" | MarketplaceCategory>("All");
  const [activeIndex, setActiveIndex] = useState(0);
  const [hasEntered, setHasEntered] = useState(false);
  const [viewportTier, setViewportTier] = useState<"mobile" | "tablet" | "desktop">("desktop");
  const lastWheelSwapRef = useRef<number>(0);

  useEffect(() => {
    const updateViewport = () => {
      if (window.innerWidth < 640) setViewportTier("mobile");
      else if (window.innerWidth < 1024) setViewportTier("tablet");
      else setViewportTier("desktop");
    };
    updateViewport();
    window.addEventListener("resize", updateViewport);
    return () => window.removeEventListener("resize", updateViewport);
  }, []);

  const visiblePresets =
    activeCategory === "All"
      ? MARKETPLACE_PRESETS
      : MARKETPLACE_PRESETS.filter((preset) => preset.category === activeCategory);

  const safeActiveIndex = activeIndex < visiblePresets.length ? activeIndex : 0;
  const activePreset = visiblePresets[safeActiveIndex];
  const activePreviewSlug = activePreset
    ? `demo?theme=${encodeURIComponent(activePreset.themeKey)}&layout=${encodeURIComponent(activePreset.defaultLayout)}&demo=true`
    : "demo";

  const handleCategoryChange = (category: "All" | MarketplaceCategory) => {
    setActiveCategory(category);
    setActiveIndex(0);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % visiblePresets.length);
  };

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + visiblePresets.length) % visiblePresets.length);
  };

  // Support two-finger trackpad / horizontal mouse wheel scrolling
  const handleDeckWheel = (e: WheelEvent<HTMLDivElement>) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 16) return;
    const now = Date.now();
    if (now - lastWheelSwapRef.current < 360) return;
    lastWheelSwapRef.current = now;

    if (e.deltaX > 0) {
      handleNext();
    } else {
      handlePrev();
    }
  };

  return (
    <section className={styles.showcaseSection} id="templates" aria-label="Curated Luxury Stationery Designs">
      {/* Section Header */}
      <div className={styles.sectionHeader}>
        <div>
          <div className={styles.kicker}>
            <Sparkles size={13} aria-hidden="true" />
            <span>THE TRAXVA COUTURE COLLECTION</span>
          </div>
          <h2>
            Exquisite stationery,<br />
            <em>crafted with feeling.</em>
          </h2>
        </div>
        <button
          type="button"
          className={styles.headerAction}
          onClick={() => (onOpenWizard ? onOpenWizard() : onSelectTemplate?.("Palace Wedding"))}
          style={{ background: "none", border: 0, cursor: "pointer", font: "inherit", padding: 0 }}
        >
          Explore all stationery designs <ArrowRight size={15} aria-hidden="true" />
        </button>
      </div>

      {/* Marketplace Category Filter Pills */}
      <div className={styles.filterBar} role="tablist" aria-label="Filter stationery by collection">
        {CATEGORIES.map((category) => (
          <button
            key={category}
            type="button"
            role="tab"
            aria-selected={activeCategory === category}
            className={`${styles.filterPill} ${activeCategory === category ? styles.filterPillActive : ""}`}
            onClick={() => handleCategoryChange(category)}
          >
            {category}
          </button>
        ))}
      </div>

      {/* Tactile Fanned Deck Stage */}
      <motion.div
        className={styles.deckStage}
        viewport={{ once: true, amount: 0.2 }}
        onViewportEnter={() => setHasEntered(true)}
        onWheel={handleDeckWheel}
      >
        {visiblePresets.map((tmpl, idx) => (
          <FannedCard
            key={`${activeCategory}-${tmpl.id}`}
            tmpl={tmpl}
            rel={getRelativeOffset(idx, safeActiveIndex, visiblePresets.length)}
            hasEntered={hasEntered}
            viewportTier={viewportTier}
            onBringToFront={() => setActiveIndex(idx)}
            onSwipeNext={handleNext}
            onSwipePrev={handlePrev}
            onSelectTemplate={onSelectTemplate}
          />
        ))}
      </motion.div>

      {/* Deck Navigation, Quick-Jump Pills & Active Card Metadata */}
      {activePreset && (
        <div className={styles.deckFooter}>
          <div className={styles.deckNavRow}>
            <button
              type="button"
              className={styles.deckNavBtn}
              onClick={handlePrev}
              aria-label="Previous stationery design"
            >
              <ArrowLeft size={16} aria-hidden="true" />
            </button>
            <span className={styles.deckCounter}>
              {String(safeActiveIndex + 1).padStart(2, "0")} / {String(visiblePresets.length).padStart(2, "0")}
            </span>
            <button
              type="button"
              className={styles.deckNavBtn}
              onClick={handleNext}
              aria-label="Next stationery design"
            >
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>

          {/* Quick-jump template style selector */}
          <div className={styles.deckDots}>
            {visiblePresets.map((tmpl, idx) => (
              <button
                key={tmpl.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`${styles.deckDotBtn} ${idx === safeActiveIndex ? styles.deckDotBtnActive : ""}`}
              >
                {tmpl.name}
              </button>
            ))}
          </div>

          {/* Active Card Metadata & Direct Actions */}
          <div className={styles.deckActiveMeta}>
            <div>
              <h4 className={styles.metaTitle}>{activePreset.name}</h4>
              <span className={styles.metaCategory}>{activePreset.subtitle}</span>
              <div className={styles.featureChips} style={{ marginTop: 8 }}>
                {activePreset.chips.map((chip) => (
                  <span key={chip} className={styles.featureChip}>
                    {chip}
                  </span>
                ))}
              </div>
            </div>

            <div className={styles.deckQuickActions}>
              <Link
                href={`/invite/${activePreviewSlug}`}
                target="_blank"
                className={styles.deckPreviewLink}
              >
                <ExternalLink size={13} aria-hidden="true" /> Live Guest Preview
              </Link>
              {onSelectTemplate && (
                <button
                  type="button"
                  className={styles.deckSelectBtn}
                  onClick={() => onSelectTemplate(activePreset.name, activePreset)}
                >
                  Select this stationery
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
