"use client";

import React from "react";
import { motion } from "framer-motion";
import { CalendarDays, Gift, Heart, MapPin } from "lucide-react";
import styles from "./FloatingBotanicalsLayout.module.css";
import CountdownPanel from "@/components/CountdownPanel";
import { sanitizeUrl } from "@/lib/sanitize";
import type { Invite } from "@/app/invite/[slug]/InviteClient";
import type { TemplateEditorProps } from "@/components/editor/types";
import EditableSlot from "@/components/editor/EditableSlot";
import InlineEditableText from "@/components/editor/InlineEditableText";
import { EditableNamesContent } from "./EditableNamesContent";

export interface FloatingBotanicalsLayoutProps {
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
  "https://images.unsplash.com/photo-1529636798458-92182e662485?auto=format&fit=crop&w=1000&q=80";

export default function FloatingBotanicalsLayout({
  invite,
  displayName,
  onRsvpClick,
  onCalendarClick,
  onShagunClick,
  dateLabel,
  timeLabel,
  targetDate,
  editor,
}: FloatingBotanicalsLayoutProps) {
  const safeMaps = sanitizeUrl(invite.maps);
  const events =
    invite.events && invite.events.length > 0
      ? invite.events
      : [
          {
            name: invite.eventType ? `${invite.eventType} Celebration` : "Main Celebration",
            date: invite.date,
            time: invite.time || "17:30",
            venue: invite.venue,
          },
        ];

  return (
    <div className={styles.shell}>
      <motion.div
        className={styles.floatingLeaf}
        style={{ top: 60, left: "8%" }}
        animate={{ y: [0, -16, 0], rotate: [0, 8, 0] }}
        transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
      >
        🌿
      </motion.div>
      <motion.div
        className={styles.floatingLeaf}
        style={{ top: 240, right: "9%" }}
        animate={{ y: [0, 18, 0], rotate: [0, -10, 0] }}
        transition={{ duration: 8.5, repeat: Infinity, ease: "easeInOut" }}
      >
        ❦
      </motion.div>

      <div className={styles.container}>
        <span className={styles.kicker}>ROOTED IN LOVE &amp; NATURE</span>
        <EditableSlot field="names" label="Names" editor={editor}>
          <motion.h1
            className={styles.title}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
          >
            <EditableNamesContent
              editor={editor}
              eventType={invite.eventType}
              fallback={displayName}
            />
          </motion.h1>
        </EditableSlot>
        <div className={styles.subtitle}>
          <EditableSlot
            field="datetime"
            label="Date & Time"
            editor={editor}
            style={editor ? { display: "inline-block" } : undefined}
          >
            <span>{dateLabel(invite.date)} · {timeLabel(invite.time)}</span>
          </EditableSlot>
          {" · "}
          <EditableSlot
            field="venue"
            label="Venue"
            editor={editor}
            style={editor ? { display: "inline-block" } : undefined}
          >
            <span>{invite.venue || "Garden Courtyard"}</span>
          </EditableSlot>
        </div>

        <EditableSlot field="photos" label="Photos" editor={editor}>
          <motion.div
            className={styles.archPortal}
            style={{ backgroundImage: `url(${invite.coverPhotoUrl || DEFAULT_COVER})` }}
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
          />
        </EditableSlot>

        <EditableSlot field="message" label="Message" editor={editor}>
          <p className={styles.messageBox}>
            {editor?.activeField === "message" ? (
              <InlineEditableText
                multiline
                value={editor.values.message}
                onChange={(v) => editor.onUpdateField("message", v)}
                placeholder="Add your welcome note..."
                autoFocus
              />
            ) : (
              <>
                &ldquo;
                {invite.message ||
                  "Surrounded by warm sandstone, olive branches, and our dearest friends, we invite you to witness our union."}
                &rdquo;
              </>
            )}
          </p>
        </EditableSlot>

        <div className={styles.actions}>
          {onRsvpClick && (
            <motion.button
              type="button"
              className={styles.terracottaBtn}
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              onClick={onRsvpClick}
            >
              <Heart size={14} /> Confirm Attendance
            </motion.button>
          )}
          <button type="button" className={styles.sageOutlineBtn} onClick={onCalendarClick}>
            <CalendarDays size={14} /> Save Date
          </button>
          {safeMaps && (
            <a href={safeMaps} target="_blank" rel="noopener noreferrer" className={styles.sageOutlineBtn}>
              <MapPin size={14} /> Venue Map
            </a>
          )}
          {onShagunClick && (
            <button type="button" className={styles.sageOutlineBtn} onClick={onShagunClick}>
              <Gift size={14} /> Send Shagun
            </button>
          )}
        </div>

        <EditableSlot field="events" label="Events" editor={editor}>
          <div className={styles.archEventsGrid}>
            {events.map((ev, idx) => (
              <motion.div
                key={`${ev.name}-${idx}`}
                className={styles.archCard}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.55, delay: idx * 0.1 }}
                whileHover={{ y: -5 }}
              >
                <h3>{ev.name}</h3>
                <p>
                  {dateLabel(ev.date || invite.date)}
                  <br />
                  {timeLabel(ev.time)} · {ev.venue || invite.venue}
                </p>
              </motion.div>
            ))}
          </div>
        </EditableSlot>

        {targetDate && (
          <CountdownPanel targetDate={targetDate} title={`Counting Down to ${displayName}`} venue={invite.venue} />
        )}
      </div>
    </div>
  );
}
