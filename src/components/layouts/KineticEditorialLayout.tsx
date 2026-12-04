"use client";

import React from "react";
import { motion } from "framer-motion";
import { CalendarDays, Gift, Heart, MapPin } from "lucide-react";
import styles from "./KineticEditorialLayout.module.css";
import CountdownPanel from "@/components/CountdownPanel";
import { sanitizeUrl } from "@/lib/sanitize";
import type { Invite } from "@/app/invite/[slug]/InviteClient";
import type { TemplateEditorProps } from "@/components/editor/types";
import EditableSlot from "@/components/editor/EditableSlot";
import InlineEditableText from "@/components/editor/InlineEditableText";
import { EditableNamesContent } from "./EditableNamesContent";

export interface KineticEditorialLayoutProps {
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

const DEFAULT_COVER =
  "https://images.unsplash.com/photo-1519225421980-715cb0215aed?auto=format&fit=crop&w=1200&q=80";

export default function KineticEditorialLayout({
  invite,
  displayName,
  onRsvpClick,
  onCalendarClick,
  onShagunClick,
  dateLabel,
  timeLabel,
  targetDate,
  editor,
}: KineticEditorialLayoutProps) {
  const safeMaps = sanitizeUrl(invite.maps);
  const events =
    invite.events && invite.events.length > 0
      ? invite.events
      : [
          {
            name: invite.eventType ? `${invite.eventType} Celebration` : "Main Celebration",
            date: invite.date,
            time: invite.time || "19:00",
            venue: invite.venue,
          },
        ];

  const marqueeText = `${displayName.toUpperCase()} · ${dateLabel(invite.date).toUpperCase()} · ${(
    invite.venue || "SAVE THE DATE"
  ).toUpperCase()} · `;

  return (
    <div className={styles.shell}>
      {/* Infinite Kinetic Marquee */}
      <div className={styles.marqueeBar}>
        <motion.div
          className={styles.marqueeTrack}
          animate={{ x: ["0%", "-50%"] }}
          transition={{ duration: 18, repeat: Infinity, ease: "linear" }}
        >
          <span>{marqueeText}</span>
          <span>{marqueeText}</span>
          <span>{marqueeText}</span>
          <span>{marqueeText}</span>
        </motion.div>
      </div>

      {/* Hero */}
      <section className={styles.hero}>
        <div className={styles.heroTopRow}>
          <EditableSlot field="datetime" label="Date & Time" editor={editor}>
            <span className={styles.issueTag}>SAVE THE DATE · {dateLabel(invite.date)}</span>
          </EditableSlot>
          <motion.div
            className={styles.rotatingStamp}
            animate={{ rotate: 360 }}
            transition={{ duration: 14, repeat: Infinity, ease: "linear" }}
          >
            VOWS &amp; PARTY
          </motion.div>
        </div>

        <EditableSlot field="names" label="Names" editor={editor}>
          <motion.h1
            className={styles.kineticTitle}
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          >
            <EditableNamesContent
              editor={editor}
              eventType={invite.eventType}
              fallback={
                <>
                  {invite.firstName || "Arjun"}{" "}
                  <span className={styles.accentItalic}>&amp;</span>{" "}
                  {invite.secondName || "Naina"}
                </>
              }
            />
          </motion.h1>
        </EditableSlot>

        <div className={styles.heroGrid}>
          <EditableSlot field="photos" label="Photos" editor={editor}>
            <motion.div
              className={styles.heroPhoto}
              style={{ backgroundImage: `url(${invite.coverPhotoUrl || DEFAULT_COVER})` }}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.75, delay: 0.1 }}
            />
          </EditableSlot>

          <motion.div
            className={styles.heroMetaCard}
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.65, delay: 0.2 }}
          >
            <EditableSlot field="message" label="Message" editor={editor}>
              <p>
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
                  "Two souls, one bold chapter. Join us for an unforgettable evening of vows, music, and celebration."
                )}
              </p>
            </EditableSlot>
            <EditableSlot field="venue" label="Venue" editor={editor}>
              <p style={{ fontWeight: 700, marginBottom: 16 }}>
                {invite.venue || "Celebration Venue"} · {timeLabel(invite.time)}
              </p>
            </EditableSlot>
            <div className={styles.ctaRow}>
              {onRsvpClick && (
                <motion.button
                  type="button"
                  className={styles.primaryBtn}
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={onRsvpClick}
                >
                  <Heart size={14} /> RSVP Now
                </motion.button>
              )}
              <button type="button" className={styles.secondaryBtn} onClick={onCalendarClick}>
                <CalendarDays size={14} /> Calendar
              </button>
              {safeMaps && (
                <a href={safeMaps} target="_blank" rel="noopener noreferrer" className={styles.secondaryBtn}>
                  <MapPin size={14} /> Map
                </a>
              )}
              {onShagunClick && (
                <button type="button" className={styles.secondaryBtn} onClick={onShagunClick}>
                  <Gift size={14} /> Shagun
                </button>
              )}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Schedule */}
      <section className={styles.scheduleSection}>
        <span className={styles.sectionEyebrow}>THE LINEUP</span>
        <h2 className={styles.sectionTitle}>Order of Festivities</h2>

        <EditableSlot field="events" label="Events" editor={editor}>
          <>
            {events.map((ev, idx) => (
              <motion.div
                key={`${ev.name}-${idx}`}
                className={styles.eventRow}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.45, delay: idx * 0.08 }}
              >
                <div className={styles.eventIndex}>0{idx + 1}</div>
                <div>
                  <h3 className={styles.eventTitle}>{ev.name}</h3>
                  <div className={styles.eventSub}>
                    {dateLabel(ev.date || invite.date)} · {ev.venue || invite.venue}
                  </div>
                </div>
                <div className={styles.eventTimePill}>{timeLabel(ev.time)}</div>
              </motion.div>
            ))}
          </>
        </EditableSlot>
      </section>

      {targetDate && (
        <section className={styles.countdownSection}>
          <CountdownPanel targetDate={targetDate} title={`Countdown to ${displayName}`} venue={invite.venue} />
        </section>
      )}
    </div>
  );
}
