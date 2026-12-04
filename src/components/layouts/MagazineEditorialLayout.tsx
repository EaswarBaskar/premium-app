"use client";

import React from "react";
import {
  CalendarDays,
  Heart,
  MapPin,
  Gift,
} from "lucide-react";
import styles from "./MagazineEditorialLayout.module.css";
import LuxuryTimeline from "@/components/LuxuryTimeline";
import CountdownPanel from "@/components/CountdownPanel";
import { sanitizeUrl } from "@/lib/sanitize";
import { Invite } from "@/app/invite/[slug]/InviteClient";
import { resolveThemeKey } from "@/lib/templatePresets";
import type { TemplateEditorProps } from "@/components/editor/types";
import EditableSlot from "@/components/editor/EditableSlot";
import InlineEditableText from "@/components/editor/InlineEditableText";
import { EditableNamesContent } from "./EditableNamesContent";

export interface MagazineEditorialLayoutProps {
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

export default function MagazineEditorialLayout({
  invite,
  displayName,
  onRsvpClick,
  onCalendarClick,
  onShagunClick,
  dateLabel,
  timeLabel,
  targetDate,
  editor,
}: MagazineEditorialLayoutProps) {
  const themeKey = resolveThemeKey(invite.template);
  const isChristian = themeKey === "christianWedding";
  const isModernIvory = themeKey === "modernIvory";

  const coverBg = invite.coverPhotoUrl
    ? { backgroundImage: `url(${invite.coverPhotoUrl})` }
    : isChristian
      ? { backgroundImage: "linear-gradient(135deg, #2d3e34 0%, #15211a 100%)" }
      : isModernIvory
        ? { backgroundImage: "linear-gradient(135deg, #f3ede2 0%, #dfd4c3 100%)" }
        : { backgroundImage: "linear-gradient(135deg, #1f2421 0%, #111 100%)" };

  const mastheadTitle = isChristian
    ? "HOLY MATRIMONY"
    : isModernIvory
      ? "ATELIER EDITION"
      : "THE CELEBRATION";
  const coverKicker = isChristian
    ? "SACRED VOWS & BLESSINGS"
    : isModernIvory
      ? "MINIMALIST ARCHIVE"
      : "EXCLUSIVE COUTURE SPREAD";

  const weddingYear = invite.date ? invite.date.split("-")[0] : String(new Date().getFullYear());
  const dressCodeColors = [
    { name: "Champagne Gold", hex: "#dfb76c" },
    { name: "Emerald Noir", hex: "#1f3a2b" },
    { name: "Ivory Velvet", hex: "#f9f6f0" },
    { name: "Onyx Black", hex: "#111111" },
  ];

  return (
    <div className={styles.magazineShell}>
      {/* 1. Haute Couture Magazine Cover */}
      <article className={styles.magazineCover}>
        <div className={styles.mastheadRow}>
          <span>SPECIAL COMMEMORATIVE EDITION</span>
          <span>EST. {weddingYear}</span>
          <span>ISSUE N° 01</span>
        </div>

        <h1 className={styles.mastheadTitle}>{mastheadTitle}</h1>

        <div
          className={`${styles.coverImageArea} ${isModernIvory && !invite.coverPhotoUrl ? styles.ivoryCoverVariant : ""}`}
          style={coverBg}
        >
          <div className={styles.coverOverlay} />
          {editor && (
            <div style={{ position: "absolute", top: 14, left: 14, zIndex: 10 }}>
              <EditableSlot field="photos" label="Photos" editor={editor}>
                <div
                  style={{
                    padding: "5px 12px",
                    borderRadius: "999px",
                    background: "rgba(17, 17, 17, 0.78)",
                    color: "#f9f6f0",
                    fontSize: "11px",
                    fontWeight: 600,
                    letterSpacing: "0.08em",
                    textTransform: "uppercase",
                  }}
                >
                  {invite.coverPhotoUrl ? "Change Cover Photo" : "Add Cover Photo"}
                </div>
              </EditableSlot>
            </div>
          )}
          <div className={styles.coverHeadline}>
            <span>{coverKicker}</span>
            <EditableSlot field="names" label="Names" editor={editor}>
              <h2>
                <EditableNamesContent
                  editor={editor}
                  eventType={invite.eventType}
                  fallback={displayName}
                />
              </h2>
            </EditableSlot>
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
                  "Two souls uniting under the golden skies, celebrating eternal love, high fashion, and timeless vows."
                )}
              </p>
            </EditableSlot>
          </div>
        </div>

        <div className={styles.coverFooter}>
          <div className={styles.barcodeArea}>
            <span>||| | | |||| | ||| |||| |</span>
            <span>{invite.slug || "TRAXVA-VIP"}</span>
          </div>
          <div>
            <EditableSlot
              field="datetime"
              label="Date & Time"
              editor={editor}
              style={editor ? { display: "inline-block" } : undefined}
            >
              <span>
                <strong>DATE:</strong> {dateLabel(invite.date)} ·{" "}
                <strong>TIME:</strong> {timeLabel(invite.time)}
              </span>
            </EditableSlot>
            {" · "}
            <strong>VENUE:</strong> {invite.venue || "To be announced"}
          </div>
          <div>BY INVITATION ONLY</div>
        </div>
      </article>

      {/* 2. Editorial Spread Section */}
      <section className={styles.spreadSection}>
        <div className={styles.spreadHeading}>
          <span style={{ fontSize: "11px", letterSpacing: "2.5px", textTransform: "uppercase", color: "#888", fontWeight: 700 }}>
            FEATURE ARTICLE · CELEBRATION DISPATCH
          </span>
          <h3>A Celebration in Fine Print</h3>
          <p style={{ fontSize: "14px", color: "#666", margin: 0, fontStyle: "italic" }}>
            Written on the joyous occasion of the celebration of {displayName}
          </p>
        </div>

        <div className={styles.columnsGrid}>
          <p>
            {displayName} warmly requests the honor of your gracious presence as we embark on this monumental milestone.
            {invite.venue ? ` Set against the breathtaking ambience of ${invite.venue}, this celebration marks not just an event, but a symphony of traditions curated with contemporary elegance.` : " Join us as we celebrate fellowship, timeless memories, and joyful company."}
          </p>
          <p>
            {invite.message
              ? invite.message
              : "Guests are encouraged to immerse themselves in the festivities, share their fondest blessings, and partake in the grand ceremonies that honor both heritage and contemporary grace."}
          </p>
        </div>

        {/* Live Countdown in Editorial Style */}
        {targetDate && (
          <div style={{ marginTop: "32px", padding: "20px 0", borderTop: "1px solid #eee", borderBottom: "1px solid #eee" }}>
            <CountdownPanel targetDate={targetDate} title={`Counting Down to ${displayName}`} venue={invite.venue} />
          </div>
        )}

        {/* Mood Board Palette if dress code is specified */}
        {invite.dressCode && (
          <div className={styles.moodPalette}>
            <h4>ATTIRE &amp; MOOD BOARD PALETTE · {invite.dressCode}</h4>
            <div className={styles.paletteSwatches}>
              {dressCodeColors.map((color) => (
                <div key={color.name} className={styles.swatchItem}>
                  <span
                    className={styles.swatchCircle}
                    style={{ backgroundColor: color.hex }}
                  />
                  <span>{color.name}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Ceremony Itinerary */}
        <div style={{ marginTop: "36px" }}>
          <h4 style={{ fontSize: "11px", letterSpacing: "2.5px", textTransform: "uppercase", color: "#666", marginBottom: "18px" }}>
            ITINERARY OF SOIRÉES
          </h4>
          <EditableSlot field="events" label="Events" editor={editor}>
            <LuxuryTimeline
              events={
                invite.events?.length
                  ? invite.events
                  : [
                      {
                        name: invite.eventType || "Celebration",
                        date: invite.date,
                        time: invite.time,
                        venue: invite.venue,
                        address: invite.address,
                      },
                    ]
              }
              displayName={displayName}
              onRsvpEvent={onRsvpClick ? () => onRsvpClick() : undefined}
              globalDressCode={invite.dressCode}
            />
          </EditableSlot>
        </div>

        {/* Venue Location Details */}
        {(invite.venue || invite.address || editor) && (
          <EditableSlot field="venue" label="Venue" editor={editor}>
            <div
              style={{
                marginTop: "32px",
                background: "#f9f8f6",
                border: "1px solid #eae6df",
                padding: "24px",
                display: "flex",
                flexDirection: "column",
                gap: "10px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 700, fontSize: "14px", textTransform: "uppercase", letterSpacing: "1px" }}>
                <MapPin size={16} /> Destination &amp; Venue
              </div>
              {(invite.venue || editor) && (
                <div style={{ fontSize: "16px", fontWeight: 600 }}>
                  {invite.venue || "Venue to be announced"}
                </div>
              )}
              {invite.address && <div style={{ fontSize: "13px", color: "#666" }}>{invite.address}</div>}
              <div style={{ display: "flex", gap: "10px", marginTop: "10px", flexWrap: "wrap" }}>
                {sanitizeUrl(invite.maps) && (
                  <a
                    href={sanitizeUrl(invite.maps)!}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.outlineBtn}
                    style={{ fontSize: "11px", padding: "8px 18px" }}
                  >
                    <MapPin size={13} /> View on Google Maps ↗
                  </a>
                )}
                {invite.travelInfo && (
                  <span style={{ fontSize: "12px", color: "#777", alignSelf: "center" }}>
                    ℹ️ {invite.travelInfo}
                  </span>
                )}
              </div>
            </div>
          </EditableSlot>
        )}

        {/* Editorial Action Bar */}
        <div className={styles.editorialActions}>
          {onRsvpClick && (
            <button
              type="button"
              className={styles.blackTieBtn}
              onClick={onRsvpClick}
            >
              <Heart size={14} /> RSVP for the Soirée
            </button>
          )}
          <button
            type="button"
            className={styles.outlineBtn}
            onClick={onCalendarClick}
          >
            <CalendarDays size={14} /> Add to Calendar
          </button>
          {invite.shagunUpi && onShagunClick && (
            <button
              type="button"
              className={styles.outlineBtn}
              onClick={onShagunClick}
            >
              <Gift size={14} /> Digital Shagun
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
