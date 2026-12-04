"use client";

import React from "react";
import { motion } from "framer-motion";
import { CalendarDays, Gift, Heart, MapPin } from "lucide-react";
import styles from "./ScrapbookPolaroidLayout.module.css";
import CountdownPanel from "@/components/CountdownPanel";
import { sanitizeUrl } from "@/lib/sanitize";
import type { Invite } from "@/app/invite/[slug]/InviteClient";
import type { TemplateEditorProps } from "@/components/editor/types";
import EditableSlot from "@/components/editor/EditableSlot";
import InlineEditableText from "@/components/editor/InlineEditableText";
import { EditableNamesContent } from "./EditableNamesContent";

export interface ScrapbookPolaroidLayoutProps {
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
  "https://images.unsplash.com/photo-1522673607200-164d1b6ce486?auto=format&fit=crop&w=1000&q=80";
const DEFAULT_FILM = [
  "https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=700&q=80",
  "https://images.unsplash.com/photo-1529636798458-92182e662485?auto=format&fit=crop&w=700&q=80",
  "https://images.unsplash.com/photo-1537633552985-df8429e8048b?auto=format&fit=crop&w=700&q=80",
];

export default function ScrapbookPolaroidLayout({
  invite,
  displayName,
  onRsvpClick,
  onCalendarClick,
  onShagunClick,
  dateLabel,
  timeLabel,
  targetDate,
  editor,
}: ScrapbookPolaroidLayoutProps) {
  const safeMaps = sanitizeUrl(invite.maps);
  const filmPhotos =
    invite.galleryUrls && invite.galleryUrls.length > 0 ? invite.galleryUrls : DEFAULT_FILM;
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

  return (
    <div className={styles.shell}>
      <div className={styles.container}>
        <div className={styles.headerNote}>
          <span className={styles.stampBadge}>CAPTURED ON 35MM FILM</span>
          <EditableSlot field="names" label="Names" editor={editor}>
            <h1 className={styles.handwrittenTitle}>
              <EditableNamesContent
                editor={editor}
                eventType={invite.eventType}
                fallback={displayName}
              />
            </h1>
          </EditableSlot>
          <div className={styles.subLine}>
            <EditableSlot
              field="datetime"
              label="Date & Time"
              editor={editor}
              style={editor ? { display: "inline-block" } : undefined}
            >
              <span>{dateLabel(invite.date)}</span>
            </EditableSlot>
            {" · "}
            <EditableSlot
              field="venue"
              label="Venue"
              editor={editor}
              style={editor ? { display: "inline-block" } : undefined}
            >
              <span>{invite.venue || "Celebration Venue"}</span>
            </EditableSlot>
          </div>
        </div>

        <div className={styles.polaroidStage}>
          <EditableSlot field="photos" label="Photos" editor={editor}>
            <motion.div
              className={styles.polaroidFrame}
              initial={{ opacity: 0, rotate: -6, y: 20 }}
              animate={{ opacity: 1, rotate: -2.5, y: 0 }}
              whileHover={{ rotate: 0, scale: 1.03 }}
              transition={{ type: "spring", stiffness: 200, damping: 18 }}
            >
              <div className={styles.maskingTape} />
              <div
                className={styles.polaroidPhoto}
                style={{ backgroundImage: `url(${invite.coverPhotoUrl || DEFAULT_COVER})` }}
              />
              <div className={styles.polaroidCaption}>Forever starts {dateLabel(invite.date)}</div>
            </motion.div>
          </EditableSlot>

          <motion.div
            className={styles.noteCard}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.15 }}
          >
            <h2>You&apos;re Invited!</h2>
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
                  "From coffee dates to forever—flip through our favorite snapshots and come make new memories with us."
                )}
              </p>
            </EditableSlot>
            <div className={styles.btnRow}>
              {onRsvpClick && (
                <button type="button" className={styles.retroBtn} onClick={onRsvpClick}>
                  <Heart size={13} /> RSVP Now
                </button>
              )}
              <button type="button" className={styles.retroOutline} onClick={onCalendarClick}>
                <CalendarDays size={13} /> Save Date
              </button>
              {safeMaps && (
                <a href={safeMaps} target="_blank" rel="noopener noreferrer" className={styles.retroOutline}>
                  <MapPin size={13} /> Map
                </a>
              )}
              {onShagunClick && (
                <button type="button" className={styles.retroOutline} onClick={onShagunClick}>
                  <Gift size={13} /> Shagun
                </button>
              )}
            </div>
          </motion.div>
        </div>

        {/* 35mm Film Strip */}
        <div className={styles.filmStrip}>
          {filmPhotos.map((url, idx) => (
            <motion.div
              key={`${url}-${idx}`}
              className={styles.filmFrame}
              initial={{ opacity: 0, rotate: idx % 2 === 0 ? -3 : 3 }}
              whileInView={{ opacity: 1, rotate: idx % 2 === 0 ? -1.5 : 1.5 }}
              whileHover={{ rotate: 0, scale: 1.04 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ type: "spring", stiffness: 220, damping: 18 }}
            >
              <div className={styles.filmImg} style={{ backgroundImage: `url(${url})` }} />
              <div className={styles.filmCap}>Roll #0{idx + 1}</div>
            </motion.div>
          ))}
        </div>

        <EditableSlot field="events" label="Events" editor={editor}>
          <div className={styles.eventsGrid}>
            {events.map((ev, idx) => (
              <motion.div
                key={`${ev.name}-${idx}`}
                className={styles.eventTicket}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ delay: idx * 0.08 }}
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
