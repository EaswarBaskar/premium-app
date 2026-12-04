"use client";

import React from "react";
import { motion } from "framer-motion";
import { CalendarDays, Gift, Heart, MapPin, Sparkles } from "lucide-react";
import styles from "./AuroraGlassLayout.module.css";
import CountdownPanel from "@/components/CountdownPanel";
import { sanitizeUrl } from "@/lib/sanitize";
import type { Invite } from "@/app/invite/[slug]/InviteClient";

export interface AuroraGlassLayoutProps {
  invite: Invite;
  displayName: string;
  onRsvpClick?: () => void;
  onCalendarClick: () => void;
  onShagunClick?: () => void;
  dateLabel: (dateStr: string) => string;
  timeLabel: (timeStr: string) => string;
  targetDate: string;
}

const DEFAULT_COVER =
  "https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=1200&q=80";

export default function AuroraGlassLayout({
  invite,
  displayName,
  onRsvpClick,
  onCalendarClick,
  onShagunClick,
  dateLabel,
  timeLabel,
  targetDate,
}: AuroraGlassLayoutProps) {
  const safeMaps = sanitizeUrl(invite.maps);
  const events =
    invite.events && invite.events.length > 0
      ? invite.events
      : [
          { name: "Twilight Cocktails", date: invite.date, time: "18:00", venue: invite.venue },
          { name: "Starlight Ceremony", date: invite.date, time: invite.time || "19:30", venue: invite.venue },
          { name: "Aurora Banquet", date: invite.date, time: "21:00", venue: invite.venue },
        ];

  return (
    <div className={styles.shell}>
      <motion.div
        className={styles.auroraOrb1}
        animate={{ x: [0, 40, 0], y: [0, 30, 0] }}
        transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className={styles.auroraOrb2}
        animate={{ x: [0, -40, 0], y: [0, -35, 0] }}
        transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
      />

      <div className={styles.container}>
        <motion.section
          className={styles.glassHero}
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75 }}
        >
          <div>
            <span className={styles.kicker}>
              <Sparkles size={12} style={{ verticalAlign: "middle", marginRight: 6 }} />
              UNDER THE AURORA SKY
            </span>
            <h1 className={styles.heroTitle}>{displayName}</h1>
            <p className={styles.heroCopy}>
              {invite.message ||
                "Beneath a canopy of stars and soft twilight, join us as we promise forever to one another."}
            </p>
            <p className={styles.heroCopy} style={{ fontWeight: 600, color: "#ffffff" }}>
              {dateLabel(invite.date)} · {timeLabel(invite.time)}
              <br />
              {invite.venue || "Celebration Venue"}
            </p>

            <div className={styles.actions}>
              {onRsvpClick && (
                <motion.button
                  type="button"
                  className={styles.glassPrimaryBtn}
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={onRsvpClick}
                >
                  <Heart size={14} /> Confirm RSVP
                </motion.button>
              )}
              <button type="button" className={styles.glassBtn} onClick={onCalendarClick}>
                <CalendarDays size={14} /> Save Date
              </button>
              {safeMaps && (
                <a href={safeMaps} target="_blank" rel="noopener noreferrer" className={styles.glassBtn}>
                  <MapPin size={14} /> Directions
                </a>
              )}
              {onShagunClick && (
                <button type="button" className={styles.glassBtn} onClick={onShagunClick}>
                  <Gift size={14} /> Shagun
                </button>
              )}
            </div>
          </div>

          <motion.div
            className={styles.heroPhoto}
            style={{ backgroundImage: `url(${invite.coverPhotoUrl || DEFAULT_COVER})` }}
            whileHover={{ scale: 1.02 }}
            transition={{ type: "spring", stiffness: 220, damping: 20 }}
          />
        </motion.section>

        <div className={styles.eventsGrid}>
          {events.map((ev, idx) => (
            <motion.div
              key={`${ev.name}-${idx}`}
              className={styles.glassCard}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5, delay: idx * 0.09 }}
              whileHover={{ y: -4, borderColor: "rgba(243, 184, 216, 0.5)" }}
            >
              <h3>{ev.name}</h3>
              <p>
                {dateLabel(ev.date || invite.date)} · {timeLabel(ev.time)}
                <br />
                {ev.venue || invite.venue}
              </p>
            </motion.div>
          ))}
        </div>

        {targetDate && (
          <div className={styles.countdownWrap}>
            <CountdownPanel targetDate={targetDate} title={`Counting Down to ${displayName}`} venue={invite.venue} />
          </div>
        )}
      </div>
    </div>
  );
}
