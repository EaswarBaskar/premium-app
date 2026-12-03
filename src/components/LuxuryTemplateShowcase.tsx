"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ExternalLink, Sparkles } from "lucide-react";
import styles from "./LuxuryTemplateShowcase.module.css";
import {
  MARKETPLACE_PRESETS,
  type MarketplaceCategory,
  type TemplatePreset,
} from "@/lib/templatePresets";

export interface LuxuryTemplateShowcaseProps {
  onSelectTemplate?: (templateName: string, preset?: TemplatePreset) => void;
  onOpenWizard?: () => void;
}

const CATEGORIES: Array<"All" | MarketplaceCategory> = [
  "All",
  "Cultural & Regional",
  "Destination & Glam",
  "Editorial & Minimal",
];

export default function LuxuryTemplateShowcase({
  onSelectTemplate,
  onOpenWizard,
}: LuxuryTemplateShowcaseProps) {
  const [activeCategory, setActiveCategory] = useState<"All" | MarketplaceCategory>("All");

  const visiblePresets =
    activeCategory === "All"
      ? MARKETPLACE_PRESETS
      : MARKETPLACE_PRESETS.filter((preset) => preset.category === activeCategory);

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
            onClick={() => setActiveCategory(category)}
          >
            {category}
          </button>
        ))}
      </div>

      {/* Luxury Cards Grid */}
      <div className={styles.cardGrid}>
        {visiblePresets.map((tmpl) => {
          const themeClass = (styles as Record<string, string>)[tmpl.showcaseStyleKey] || styles.themeRoyalKalyanam;
          const previewSlug = `demo?theme=${encodeURIComponent(tmpl.themeKey)}&layout=${encodeURIComponent(tmpl.defaultLayout)}&demo=true`;

          return (
            <div key={tmpl.id} className={styles.stationeryWrapper}>
              <div className={`${styles.luxuryCard} ${themeClass}`}>
                {/* Inner Foil Stamped Border & Corner Flourishes */}
                <div className={styles.innerBorder} aria-hidden="true">
                  <span className={`${styles.cornerFlourish} ${styles.tl}`}>{tmpl.crestIcon}</span>
                  <span className={`${styles.cornerFlourish} ${styles.tr}`}>{tmpl.crestIcon}</span>
                  <span className={`${styles.cornerFlourish} ${styles.bl}`}>{tmpl.crestIcon}</span>
                  <span className={`${styles.cornerFlourish} ${styles.br}`}>{tmpl.crestIcon}</span>
                </div>

                {/* Top Luxury Badge */}
                <div className={styles.topBadge}>{tmpl.badge}</div>

                {/* Card Centerpiece Content */}
                <div className={styles.cardContent}>
                  {/* Crest */}
                  <div className={styles.cardCrest}>
                    <div className={styles.crestIcon} aria-hidden="true">
                      {tmpl.crestIcon}
                    </div>
                    <span className={styles.cardKicker}>{tmpl.kicker}</span>
                    <p className={styles.cardEyebrow}>{tmpl.eyebrow}</p>
                  </div>

                  {/* Foil Stamped Couple Names */}
                  <div className={styles.cardNamesBox}>
                    <h3 className={styles.cardNames}>
                      {tmpl.sampleFirstName} <i className={styles.cardAmpersand}>&amp;</i> {tmpl.sampleSecondName}
                    </h3>
                    <p className={styles.cardTagline}>“{tmpl.tagline}”</p>
                  </div>

                  {/* Footer Details */}
                  <div className={styles.cardFooterDetails}>
                    <div className={styles.cardDivider} aria-hidden="true">
                      <span /> {tmpl.crestIcon} <span />
                    </div>
                    <strong className={styles.cardDate}>{tmpl.sampleDate}</strong>
                    <span className={styles.cardVenue}>{tmpl.sampleVenue}</span>
                  </div>
                </div>

                {/* Hover Overlay with Live Actions */}
                <div className={styles.hoverActionOverlay}>
                  <Link
                    href={`/invite/${previewSlug}`}
                    target="_blank"
                    className={styles.previewActionBtn}
                    aria-label={`Live Guest Preview of ${tmpl.name}`}
                  >
                    <ExternalLink size={14} aria-hidden="true" /> Live Guest Preview ↗
                  </Link>
                  {onSelectTemplate && (
                    <button
                      type="button"
                      className={styles.useTemplateBtn}
                      onClick={() => onSelectTemplate(tmpl.name, tmpl)}
                    >
                      Select this stationery
                    </button>
                  )}
                </div>
              </div>

              {/* Typography metadata below card */}
              <div className={styles.cardMeta}>
                <div>
                  <h4 className={styles.metaTitle}>{tmpl.name}</h4>
                  <span className={styles.metaCategory}>{tmpl.subtitle}</span>
                </div>
                <div className={styles.featureChips}>
                  {tmpl.chips.map((chip) => (
                    <span key={chip} className={styles.featureChip}>
                      {chip}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
