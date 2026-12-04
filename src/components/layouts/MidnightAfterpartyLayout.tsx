"use client";

import React from "react";
import { motion } from "framer-motion";
import { CalendarDays, Gift, Heart, MapPin } from "lucide-react";
import styles from "./MidnightAfterpartyLayout.module.css";
import CountdownPanel from "@/components/CountdownPanel";
import { sanitizeUrl } from "@/lib/sanitize";
import type { Invite } from "@/app/invite/[slug]/InviteClient";
import type { TemplateEditorProps } from "@/components/editor/types";
import EditableSlot from "@/components/editor/EditableSlot";
import InlineEditableText from "@/components/editor/InlineEditableText";
import { EditableNamesContent } from "./EditableNamesContent";

export interface MidnightAfterpartyLayoutProps {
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
  editor,
}: MidnightAfterpartyLayoutProps) {
  const safeMaps = sanitizeUrl(invite.maps);
  const events =
    invite.events && invite.events.length > 0
      ? invite.events
      : [
          {
            name: invite.eventType ? `${invite.eventType} Celebration` : "Main Celebration",
            date: invite.date,
            time: invite.time || "21:00",
            venue: invite.venue,
          },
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
            <EditableSlot field="names" label="Names" editor={editor}>
              <h1 className={styles.noirTitle}>
                <EditableNamesContent
                  editor={editor}
                  eventType={invite.eventType}
                  fallback={displayName}
                />
              </h1>
            </EditableSlot>
            <EditableSlot field="message" label="Message" editor={editor}>
              <p className={styles.noirCopy}>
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
                  "Dress in your finest black-tie glam and raise a glass with us as we celebrate love until the early hours."
                )}
              </p>
            </EditableSlot>
            <div className={styles.noirCopy} style={{ color: "#e8c87d", fontWeight: 600 }}>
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
                <span>{invite.venue || "Grand Ballroom"}</span>
              </EditableSlot>
            </div>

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

          <EditableSlot field="photos" label="Photos" editor={editor}>
            <motion.div
              className={styles.heroFrame}
              style={{ backgroundImage: `url(${invite.coverPhotoUrl || DEFAULT_COVER})` }}
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8 }}
            />
          </EditableSlot>
        </div>

        <EditableSlot field="events" label="Events" editor={editor}>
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
        </EditableSlot>

        {targetDate && (
          <CountdownPanel targetDate={targetDate} title={`Countdown to ${displayName}`} venue={invite.venue} />
        )}
      </div>
    </div>
  );
}
