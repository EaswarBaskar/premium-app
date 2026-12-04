"use client";

import React from "react";
import { motion } from "framer-motion";
import { CalendarDays, Gift, Heart, MapPin, Sparkles } from "lucide-react";
import styles from "./AuroraGlassLayout.module.css";
import CountdownPanel from "@/components/CountdownPanel";
import { sanitizeUrl } from "@/lib/sanitize";
import type { Invite } from "@/app/invite/[slug]/InviteClient";
import type { TemplateEditorProps } from "@/components/editor/types";
import EditableSlot from "@/components/editor/EditableSlot";
import InlineEditableText from "@/components/editor/InlineEditableText";
import { EditableNamesContent } from "./EditableNamesContent";

export interface AuroraGlassLayoutProps {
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
  editor,
}: AuroraGlassLayoutProps) {
  const safeMaps = sanitizeUrl(invite.maps);
  const events =
    invite.events && invite.events.length > 0
      ? invite.events
      : [
          {
            name: invite.eventType ? `${invite.eventType} Celebration` : "Main Celebration",
            date: invite.date,
            time: invite.time || "19:30",
            venue: invite.venue,
          },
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
            <EditableSlot field="names" label="Names" editor={editor}>
              <h1 className={styles.heroTitle}>
                <EditableNamesContent
                  editor={editor}
                  eventType={invite.eventType}
                  fallback={displayName}
                />
              </h1>
            </EditableSlot>
            <EditableSlot field="message" label="Message" editor={editor}>
              <p className={styles.heroCopy}>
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
                  "Beneath a canopy of stars and soft twilight, join us as we promise forever to one another."
                )}
              </p>
            </EditableSlot>
            <div className={styles.heroCopy} style={{ fontWeight: 600, color: "#ffffff" }}>
              <EditableSlot
                field="datetime"
                label="Date & Time"
                editor={editor}
                style={editor ? { display: "inline-block" } : undefined}
              >
                <span>{dateLabel(invite.date)} · {timeLabel(invite.time)}</span>
              </EditableSlot>
              <br />
              <EditableSlot
                field="venue"
                label="Venue"
                editor={editor}
                style={editor ? { display: "inline-block", marginTop: "6px" } : undefined}
              >
                <span>{invite.venue || "Celebration Venue"}</span>
              </EditableSlot>
            </div>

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

          <EditableSlot field="photos" label="Photos" editor={editor}>
            <motion.div
              className={styles.heroPhoto}
              style={{ backgroundImage: `url(${invite.coverPhotoUrl || DEFAULT_COVER})` }}
              whileHover={{ scale: 1.02 }}
              transition={{ type: "spring", stiffness: 220, damping: 20 }}
            />
          </EditableSlot>
        </motion.section>

        <EditableSlot field="events" label="Events" editor={editor}>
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
        </EditableSlot>

        {targetDate && (
          <div className={styles.countdownWrap}>
            <CountdownPanel targetDate={targetDate} title={`Counting Down to ${displayName}`} venue={invite.venue} />
          </div>
        )}
      </div>
    </div>
  );
}
