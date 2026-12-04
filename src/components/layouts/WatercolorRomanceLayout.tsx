"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { CalendarDays, Gift, Heart, MapPin, MessageCircle } from "lucide-react";
import styles from "./WatercolorRomanceLayout.module.css";
import { sanitizeUrl } from "@/lib/sanitize";
import type { Invite } from "@/app/invite/[slug]/InviteClient";
import type { TemplateEditorProps } from "@/components/editor/types";
import EditableSlot from "@/components/editor/EditableSlot";
import InlineEditableText from "@/components/editor/InlineEditableText";
import { EditableNamesContent } from "./EditableNamesContent";

export interface WatercolorRomanceLayoutProps {
  invite: Invite;
  displayName: string;
  onRsvpClick?: () => void;
  onCalendarClick: () => void;
  onShagunClick?: () => void;
  dateLabel: (dateStr: string) => string;
  timeLabel: (timeStr: string) => string;
  targetDate: string;
  editor?: TemplateEditorProps;
}

const DEFAULT_HERO =
  "https://images.unsplash.com/photo-1583939003579-730e3918a45a?auto=format&fit=crop&w=1200&q=80";
const DEFAULT_BANNER =
  "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1400&q=80";
const DEFAULT_GALLERY = [
  "https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1522673607200-164d1b6ce486?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1529636798458-92182e662485?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1537633552985-df8429e8048b?auto=format&fit=crop&w=800&q=80",
];

function computeRemaining(target: string) {
  const diff = Math.max(0, new Date(target).getTime() - Date.now());
  return {
    days: Math.floor(diff / 86400000),
    hours: Math.floor((diff / 3600000) % 24),
    minutes: Math.floor((diff / 60000) % 60),
    seconds: Math.floor((diff / 1000) % 60),
  };
}

export default function WatercolorRomanceLayout({
  invite,
  displayName,
  onRsvpClick,
  onCalendarClick,
  onShagunClick,
  dateLabel,
  timeLabel,
  targetDate,
  editor,
}: WatercolorRomanceLayoutProps) {
  const [countdown, setCountdown] = useState(() => computeRemaining(targetDate));

  useEffect(() => {
    const id = setInterval(() => setCountdown(computeRemaining(targetDate)), 1000);
    return () => clearInterval(id);
  }, [targetDate]);

  const heroPhoto = invite.coverPhotoUrl || DEFAULT_HERO;
  const photos =
    invite.galleryUrls && invite.galleryUrls.length > 0 ? invite.galleryUrls : DEFAULT_GALLERY;

  const events =
    invite.events && invite.events.length > 0
      ? invite.events
      : [
          {
            name: invite.eventType ? `${invite.eventType} Celebration` : "Main Celebration",
            date: invite.date,
            time: invite.time || "17:00",
            venue: invite.venue,
          },
        ];

  const stories = [
    {
      title: "How We First Met",
      date: "Chapter One",
      copy: "A chance conversation over coffee turned into hours of effortless laughter and an instant spark.",
      photo: photos[0] || heroPhoto,
    },
    {
      title: "Our First Date",
      date: "Chapter Two",
      copy: "Long evening walks, endless stories, and realizing that home is not a place—it is a person.",
      photo: photos[1] || heroPhoto,
    },
    {
      title: "She Said Yes!",
      date: "The Proposal",
      copy: "Under golden twilight skies, one heartfelt question began the most beautiful chapter of our lives.",
      photo: photos[2] || heroPhoto,
    },
  ];

  const safeMaps = sanitizeUrl(invite.maps);
  const waHref = invite.contact
    ? `https://wa.me/${invite.contact.replace(/\D/g, "")}?text=${encodeURIComponent(
        `Hi! Confirming our RSVP for ${displayName}'s celebration!`
      )}`
    : undefined;

  return (
    <div className={styles.shell}>
      {/* Top Minimal Nav */}
      <nav className={styles.topNav}>
        <div className={styles.navGroup}>
          <a href="#couple" className={styles.navLink}>Couple</a>
          <a href="#story" className={styles.navLink}>Our Story</a>
        </div>
        <div className={styles.navMonogram}>{displayName}</div>
        <div className={styles.navGroup}>
          <a href="#events" className={styles.navLink}>When &amp; Where</a>
          <a href="#moments" className={styles.navLink}>Moments</a>
        </div>
      </nav>

      {/* Brush-Masked Hero */}
      <section className={styles.heroSection}>
        <EditableSlot field="photos" label="Photos" editor={editor}>
          <motion.div
            className={styles.brushFrame}
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
          >
            <motion.div
              className={styles.watercolorAura}
              animate={{ scale: [1, 1.05, 1], rotate: [0, 2, 0] }}
              transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
            />
            <div
              className={styles.heroImageMask}
              style={{ backgroundImage: `url(${heroPhoto})` }}
            />
          </motion.div>
        </EditableSlot>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.15 }}
        >
          <div className={styles.flourishRow}>
            <span className={styles.flourishLine} />
            <span>We Are Getting Married</span>
            <span className={styles.flourishLine} />
          </div>
          <EditableSlot field="names" label="Names" editor={editor}>
            <h1 className={styles.heroScriptTitle}>
              <EditableNamesContent
                editor={editor}
                eventType={invite.eventType}
                fallback={displayName}
              />
            </h1>
          </EditableSlot>
          <p className={styles.heroSubtitle}>
            {dateLabel(invite.date)} · {invite.venue || "Venue to be announced"}
          </p>

          <div className={styles.countdownGrid}>
            {[
              { label: "Days", val: countdown.days },
              { label: "Hours", val: countdown.hours },
              { label: "Minutes", val: countdown.minutes },
              { label: "Seconds", val: countdown.seconds },
            ].map((item) => (
              <div key={item.label} className={styles.countBox}>
                <div className={styles.countNum}>{String(item.val).padStart(2, "0")}</div>
                <div className={styles.countLabel}>{item.label}</div>
              </div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* Bride & Groom Portraits */}
      <section id="couple" className={styles.coupleSection}>
        <motion.div
          className={styles.personCard}
          initial={{ opacity: 0, x: -24 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6 }}
        >
          <div className={styles.portraitWrap}>
            <div className={styles.portraitSplatter} />
            <div
              className={styles.portraitCircle}
              style={{ backgroundImage: `url(${photos[0] || heroPhoto})` }}
            />
          </div>
          <div className={styles.personRole}>The Groom</div>
          <h3 className={styles.personName}>{invite.firstName || "Nikhil"}</h3>
          <p className={styles.personBio}>
            Ready to begin a lifetime of adventures, quiet mornings, and endless laughter.
          </p>
        </motion.div>

        <div className={styles.centerHeartDivider}>
          <span className={styles.verticalLine} />
          <Heart size={18} fill="#e6bebe" color="#cfa2a2" />
          <span className={styles.verticalLine} />
        </div>

        <motion.div
          className={styles.personCard}
          initial={{ opacity: 0, x: 24 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6 }}
        >
          <div className={styles.portraitWrap}>
            <div className={styles.portraitSplatter} />
            <div
              className={styles.portraitCircle}
              style={{ backgroundImage: `url(${photos[1] || heroPhoto})` }}
            />
          </div>
          <div className={styles.personRole}>The Bride</div>
          <h3 className={styles.personName}>{invite.secondName || "Ruchi"}</h3>
          <p className={styles.personBio}>
            Stepping into forever with grace, warmth, and a heart full of gratitude.
          </p>
        </motion.div>
      </section>

      {/* Full-Width Candid Banner */}
      <motion.div
        className={styles.bannerWrap}
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.7 }}
      >
        <div
          className={styles.bannerPhoto}
          style={{ backgroundImage: `url(${photos[2] || DEFAULT_BANNER})` }}
        />
      </motion.div>

      {/* Zigzag Love Story Timeline */}
      <section id="story" className={styles.storySection}>
        <div className={styles.sectionHeader}>
          <span className={styles.sectionScript}>Our Journey</span>
          <h2 className={styles.sectionTitle}>Our Sweet Love Story</h2>
        </div>

        {stories.map((st, idx) => (
          <motion.div
            key={st.title}
            className={`${styles.storyRow} ${idx % 2 === 1 ? styles.storyRowReverse : ""}`}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.55, delay: idx * 0.08 }}
          >
            <div className={styles.storyPhotoWrap}>
              <div className={styles.storySplatter} />
              <div
                className={styles.storyCircle}
                style={{ backgroundImage: `url(${st.photo})` }}
              />
            </div>
            <div className={styles.storyText}>
              <h4>{st.title}</h4>
              <span className={styles.storyDate}>{st.date}</span>
              <p>{st.copy}</p>
            </div>
          </motion.div>
        ))}
      </section>

      {/* RSVP Callout */}
      <section className={styles.rsvpCallout}>
        <div className={styles.sectionHeader} style={{ marginBottom: 12 }}>
          <span className={styles.sectionScript}>Join Us</span>
          <h2 className={styles.sectionTitle}>RSVP On WhatsApp &amp; Online</h2>
        </div>
        <EditableSlot field="message" label="Message" editor={editor}>
          <p style={{ maxWidth: 520, margin: "0 auto", fontSize: 14, color: "#6f6060", lineHeight: 1.7 }}>
            {editor?.activeField === "message" ? (
              <InlineEditableText
                multiline
                value={editor.values.message}
                onChange={(v) => editor.onUpdateField("message", v)}
                placeholder="Add your welcome note..."
                autoFocus
              />
            ) : (
              invite.message ||
              "Your presence is the greatest gift. Kindly confirm your attendance so we can welcome you warmly."
            )}
          </p>
        </EditableSlot>
        <div className={styles.rsvpButtons}>
          {onRsvpClick && (
            <motion.button
              type="button"
              className={styles.blushBtn}
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.97 }}
              onClick={onRsvpClick}
            >
              <Heart size={15} /> Confirm RSVP Now
            </motion.button>
          )}
          {waHref && (
            <motion.a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.outlineBtn}
              whileHover={{ scale: 1.03 }}
            >
              <MessageCircle size={15} /> RSVP via WhatsApp
            </motion.a>
          )}
          <button type="button" className={styles.outlineBtn} onClick={onCalendarClick}>
            <CalendarDays size={15} /> Save Date
          </button>
          {onShagunClick && (
            <button type="button" className={styles.outlineBtn} onClick={onShagunClick}>
              <Gift size={15} /> Send Shagun
            </button>
          )}
        </div>
      </section>

      {/* Quick Info Strip */}
      <div className={styles.infoStrip}>
        <div className={styles.infoGrid}>
          <EditableSlot
            field="datetime"
            label="Date & Time"
            editor={editor}
            style={
              editor
                ? {
                    gridColumn: "span 2",
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "12px",
                  }
                : undefined
            }
          >
            <>
              <div className={styles.infoItem}>
                <strong>Date</strong>
                <span>{dateLabel(invite.date)}</span>
              </div>
              <div className={styles.infoItem}>
                <strong>Time</strong>
                <span>{timeLabel(invite.time)}</span>
              </div>
            </>
          </EditableSlot>
          <EditableSlot field="venue" label="Venue" editor={editor}>
            <div className={styles.infoItem}>
              <strong>Venue</strong>
              <span>{invite.venue || "Celebration Venue"}</span>
            </div>
          </EditableSlot>
          <div className={styles.infoItem}>
            <strong>Dress Code</strong>
            <span>{invite.dressCode || "Pastel & Festive"}</span>
          </div>
        </div>
      </div>

      {/* Bento When & Where Grid */}
      <section id="events" className={styles.eventsSection}>
        <div className={styles.sectionHeader}>
          <span className={styles.sectionScript}>Festivities</span>
          <h2 className={styles.sectionTitle}>When &amp; Where</h2>
        </div>

        <EditableSlot field="events" label="Events" editor={editor}>
          <div className={styles.bentoGrid}>
            {events.map((ev, idx) => (
              <React.Fragment key={`${ev.name}-${idx}`}>
                <motion.div
                  className={styles.bentoPhotoCard}
                  style={{ backgroundImage: `url(${photos[idx % photos.length] || heroPhoto})` }}
                  whileHover={{ y: -4 }}
                  transition={{ type: "spring", stiffness: 260, damping: 20 }}
                >
                  <div className={styles.bentoPhotoOverlay} />
                  <div className={styles.bentoPhotoLabel}>
                    <span>{ev.name}</span>
                    <small>{timeLabel(ev.time)}</small>
                  </div>
                </motion.div>

                <div className={styles.bentoInfoCard}>
                  <h4>{ev.name}</h4>
                  <p>
                    {dateLabel(ev.date || invite.date)} · {timeLabel(ev.time)}
                    <br />
                    {ev.venue || invite.venue}
                  </p>
                  {safeMaps && (
                    <a href={safeMaps} target="_blank" rel="noopener noreferrer" className={styles.mapLink}>
                      <MapPin size={12} /> View Map
                    </a>
                  )}
                </div>
              </React.Fragment>
            ))}
          </div>
        </EditableSlot>
      </section>

      {/* Captured Moments Gallery with Quote Tiles */}
      <section id="moments" className={styles.gallerySection}>
        <div className={styles.sectionHeader}>
          <span className={styles.sectionScript}>Sweet Memories</span>
          <h2 className={styles.sectionTitle}>Our Captured Moments</h2>
        </div>

        <div className={styles.masonryGrid}>
          <div className={styles.quoteTile}>
            <p>&ldquo;Two souls with but a single thought, two hearts that beat as one.&rdquo;</p>
            <span>Forever Begins</span>
          </div>

          {photos.map((url, idx) => (
            <motion.div
              key={`${url}-${idx}`}
              className={styles.galleryTile}
              style={{ backgroundImage: `url(${url})` }}
              whileHover={{ scale: 1.025 }}
              transition={{ duration: 0.25 }}
            />
          ))}

          <div className={styles.quoteTile}>
            <p>&ldquo;Every love story is beautiful, but ours is my favourite.&rdquo;</p>
            <span>{displayName}</span>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className={styles.footer}>
        <div className={styles.footerMonogram}>{displayName}</div>
        <div className={styles.footerSub}>
          {dateLabel(invite.date)} · {invite.venue || "With Love & Blessings"}
        </div>
      </footer>
    </div>
  );
}
