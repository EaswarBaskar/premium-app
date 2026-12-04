"use client";

import React from "react";
import { motion } from "framer-motion";
import { CalendarDays, Gift, Heart, MapPin } from "lucide-react";
import styles from "./MidnightAfterpartyLayout.module.css";
import CountdownPanel from "@/components/CountdownPanel";
import { sanitizeUrl } from "@/lib/sanitize";
import type { Invite } from "@/app/invite/[slug]/InviteClient";

export interface MidnightAfterpartyLayoutProps {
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
  "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1200&q=80";

export default function MidnightAfterpartyLayout({
  invite,
  displayName,
  onRsvpClick,
  onCalendarClick,
  onShagunClick,
  dateLabel,
  timeLabel,
  targetDate,
}: MidnightAfterpartyLayoutProps) {
  const safeMaps = sanitizeUrl(invite.maps);
  const events =
    invite.events && invite.events.length > 0
      ? invite.events
      : [
          { name: "Velvet Red Carpet", date: invite.date, time: "19:30", venue: invite.venue },
          { name: "Midnight Vows & Toast", date: invite.date, time: invite.time || "21:00", venue: invite.venue },
          { name: "DJ Afterparty", date: invite.date, time: "22:30", venue: invite.venue },
        ];

  return (
    <div className={styles.shell}>
      <motion.div
        className={styles.spotlightSweep}
        animate={{ opacity: [0.6, 1, 0.6], scale: [1, 1.08, 1] }}
        transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
      />

      <div className={styles.container}>
        <div className={styles.topBar}>
          <span>BLACK TIE · COCKTAILS &amp; VOWS</span>
          <div className={styles.eqBars} aria-hidden="true">
            {[10, 16, 8, 14, 11].map((h, i) => (
              <motion.span
                key={i}
                className={styles.eqBar}
                animate={{ height: [4, h, 6, h - 2, 4] }}
                transition={{ duration: 1.2 + i * 0.15, repeat: Infinity, ease: "easeInOut" }}
              />
            ))}
          </div>
        </div>

        <div className={styles.heroSplit}>
          <motion.div
            initial={{ opacity: 0, x: -22 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7 }}
          >
            <h1 className={styles.noirTitle}>{displayName}</h1>
            <p className={styles.noirCopy}>
              {invite.message ||
                "Dress in your finest black-tie glam and raise a glass with us as we celebrate love until the early hours."}
            </p>
            <p className={styles.noirCopy} style={{ color: "#e8c87d", fontWeight: 600 }}>
              {dateLabel(invite.date)} · {timeLabel(invite.time)}
              <br />
              {invite.venue || "Grand Ballroom"}
            </p>

            <div className={styles.ctaGroup}>
              {onRsvpClick && (
                <motion.button
                  type="button"
                  className={styles.goldBtn}
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={onRsvpClick}
                >
                  <Heart size={14} /> RSVP Guestlist
                </motion.button>
              )}
              <button type="button" className={styles.noirOutlineBtn} onClick={onCalendarClick}>
                <CalendarDays size={14} /> Save Date
              </button>
              {safeMaps && (
                <a href={safeMaps} target="_blank" rel="noopener noreferrer" className={styles.noirOutlineBtn}>
                  <MapPin size={14} /> Venue
                </a>
              )}
              {onShagunClick && (
                <button type="button" className={styles.noirOutlineBtn} onClick={onShagunClick}>
                  <Gift size={14} /> Shagun
                </button>
              )}
            </div>
          </motion.div>

          <motion.div
            className={styles.heroFrame}
            style={{ backgroundImage: `url(${invite.coverPhotoUrl || DEFAULT_COVER})` }}
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8 }}
          />
        </div>

        <div className={styles.itineraryGrid}>
          {events.map((ev, idx) => (
            <motion.div
              key={`${ev.name}-${idx}`}
              className={styles.noirCard}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5, delay: idx * 0.08 }}
              whileHover={{ y: -4, borderColor: "rgba(232, 200, 125, 0.55)" }}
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
          <CountdownPanel targetDate={targetDate} title={`Countdown to ${displayName}`} venue={invite.venue} />
        )}
      </div>
    </div>
  );
}
