"use client";

import React, { useEffect, useId, useLayoutEffect, useRef } from "react";
import type { EditableField, EditorEvent, EditorValues } from "./types";
import styles from "./editor.module.css";

type PopoverField = "datetime" | "venue" | "events" | "photos";

const POPOVER_TITLES: Record<PopoverField, string> = {
  datetime: "Date & Time",
  venue: "Venue & Location",
  events: "Event Schedule",
  photos: "Photos & Gallery",
};

function isPopoverField(field: EditableField | null): field is PopoverField {
  return (
    field === "datetime" ||
    field === "venue" ||
    field === "events" ||
    field === "photos"
  );
}

export interface FieldPopoverProps {
  activeField: EditableField | null;
  anchorEl: HTMLElement | null;
  values: EditorValues;
  onUpdateField: (key: string, value: unknown) => void;
  onClose: () => void;
  onUploadPhoto?: (
    file: File,
    target: "cover" | "gallery"
  ) => Promise<void> | void;
  uploadingPhoto?: boolean;
}

/**
 * Contextual floating popover (desktop >= 640px) or bottom sheet (mobile < 640px)
 * for structured slot editing: datetime, venue, events, and photos.
 */
export function FieldPopover({
  activeField,
  anchorEl,
  values,
  onUpdateField,
  onClose,
  onUploadPhoto,
  uploadingPhoto = false,
}: FieldPopoverProps) {
  const popoverRef = useRef<HTMLDivElement>(null);
  const startedInsideRef = useRef(false);
  const headingId = useId();
  const dateInputId = useId();
  const timeInputId = useId();
  const venueInputId = useId();
  const addressInputId = useId();
  const mapsInputId = useId();
  const coverUploadId = useId();
  const galleryUploadId = useId();

  const visible = isPopoverField(activeField);

  useLayoutEffect(() => {
    if (!visible) return;
    const popoverEl = popoverRef.current;
    if (!popoverEl) return;

    const updatePosition = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;

      if (vw < 640) {
        popoverEl.style.top = "";
        popoverEl.style.left = "";
        popoverEl.style.transform = "";
        return;
      }

      const margin = 16;
      const gap = 10;
      const topBarClearance = 76;
      const pw = popoverEl.offsetWidth || 360;
      const ph = popoverEl.offsetHeight || 260;

      let left: number;
      let top: number;

      if (anchorEl && anchorEl.isConnected) {
        const rect = anchorEl.getBoundingClientRect();
        const centeredLeft = rect.left + rect.width / 2 - pw / 2;
        left = Math.min(
          Math.max(margin, centeredLeft),
          Math.max(margin, vw - pw - margin)
        );

        const belowTop = rect.bottom + gap;
        const aboveTop = rect.top - gap - ph;

        if (belowTop + ph <= vh - margin) {
          top = Math.max(margin, belowTop);
        } else if (aboveTop >= margin) {
          top = aboveTop;
        } else {
          top = Math.min(
            Math.max(margin, belowTop),
            Math.max(margin, vh - ph - margin)
          );
        }
      } else {
        left = Math.max(margin, (vw - pw) / 2);
        top = Math.min(topBarClearance, Math.max(margin, vh - ph - margin));
      }

      popoverEl.style.left = `${Math.round(left)}px`;
      popoverEl.style.top = `${Math.round(top)}px`;
      popoverEl.style.transform = "none";
    };

    updatePosition();

    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);

    let resizeObserver: ResizeObserver | undefined;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(updatePosition);
      resizeObserver.observe(popoverEl);
    }

    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
      resizeObserver?.disconnect();
    };
  }, [visible, activeField, anchorEl]);

  useEffect(() => {
    if (!visible) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };

    const handleMouseDown = (e: MouseEvent) => {
      const target = e.target as Node | null;
      startedInsideRef.current = Boolean(
        target && popoverRef.current?.contains(target)
      );
    };

    const handleClick = (e: MouseEvent) => {
      if (startedInsideRef.current) {
        startedInsideRef.current = false;
        return;
      }
      const target = e.target as Node | null;
      if (!target) return;
      if (popoverRef.current?.contains(target)) return;
      if (anchorEl && anchorEl.contains(target)) return;
      const el = target instanceof Element ? target : target.parentElement;
      if (el?.closest("[data-field]")) {
        return;
      }
      onClose();
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleMouseDown, true);

    const timer = window.setTimeout(() => {
      document.addEventListener("click", handleClick);
    }, 0);

    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleMouseDown, true);
      document.removeEventListener("click", handleClick);
    };
  }, [visible, anchorEl, onClose]);

  if (!visible) {
    return null;
  }

  const eventsList: EditorEvent[] = values.events ?? [];
  const galleryList: string[] = values.galleryUrls ?? [];
  const isWide = activeField === "events" || activeField === "photos";

  const handleEventChange = (
    index: number,
    key: keyof EditorEvent,
    val: string
  ) => {
    const next = eventsList.map((ev, idx) =>
      idx === index ? { ...ev, [key]: val } : ev
    );
    onUpdateField("events", next);
  };

  const handleAddEvent = () => {
    const newEvent: EditorEvent = {
      name: "",
      date: values.date || "",
      time: values.time || "19:00",
      venue: values.venue || "",
      address: values.address || "",
    };
    onUpdateField("events", [...eventsList, newEvent]);
  };

  const handleRemoveEvent = (index: number) => {
    onUpdateField(
      "events",
      eventsList.filter((_, idx) => idx !== index)
    );
  };

  const handleFileChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    target: "cover" | "gallery"
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    void onUploadPhoto?.(file, target);
  };

  const handleRemoveGalleryItem = (index: number) => {
    onUpdateField(
      "galleryUrls",
      galleryList.filter((_, idx) => idx !== index)
    );
  };

  return (
    <>
      <div
        className={styles.popoverBackdrop}
        aria-hidden="true"
        onClick={onClose}
      />
      <div
        ref={popoverRef}
        role="dialog"
        aria-modal="false"
        aria-labelledby={headingId}
        className={
          isWide ? `${styles.popover} ${styles.popoverWide}` : styles.popover
        }
        onClick={(e) => e.stopPropagation()}
      >
        <div className={styles.popoverHeader}>
          <h2 id={headingId} className={styles.popoverTitle}>
            {POPOVER_TITLES[activeField]}
          </h2>
          <button
            type="button"
            className={styles.popoverClose}
            aria-label="Close"
            onClick={onClose}
          >
            ×
          </button>
        </div>

        <div className={styles.popoverBody}>
          {activeField === "datetime" && (
            <div className={styles.fieldStack}>
              <div className={styles.fieldGroup}>
                <label className={styles.fieldLabel} htmlFor={dateInputId}>
                  Event Date
                </label>
                <input
                  id={dateInputId}
                  type="date"
                  className={styles.fieldInput}
                  value={values.date || ""}
                  onChange={(e) => onUpdateField("date", e.target.value)}
                />
              </div>

              <div className={styles.fieldGroup}>
                <label className={styles.fieldLabel} htmlFor={timeInputId}>
                  Start Time
                </label>
                <input
                  id={timeInputId}
                  type="time"
                  className={styles.fieldInput}
                  value={values.time || ""}
                  onChange={(e) => onUpdateField("time", e.target.value)}
                />
              </div>
            </div>
          )}

          {activeField === "venue" && (
            <div className={styles.fieldStack}>
              <div className={styles.fieldGroup}>
                <label className={styles.fieldLabel} htmlFor={venueInputId}>
                  Venue Name
                </label>
                <input
                  id={venueInputId}
                  type="text"
                  className={styles.fieldInput}
                  placeholder="e.g., The Taj Mahal Palace"
                  value={values.venue || ""}
                  onChange={(e) => onUpdateField("venue", e.target.value)}
                />
              </div>

              <div className={styles.fieldGroup}>
                <label className={styles.fieldLabel} htmlFor={addressInputId}>
                  Address
                </label>
                <input
                  id={addressInputId}
                  type="text"
                  className={styles.fieldInput}
                  placeholder="Street, city, landmark"
                  value={values.address || ""}
                  onChange={(e) => onUpdateField("address", e.target.value)}
                />
              </div>

              <div className={styles.fieldGroup}>
                <label className={styles.fieldLabel} htmlFor={mapsInputId}>
                  Maps Link
                </label>
                <input
                  id={mapsInputId}
                  type="url"
                  className={styles.fieldInput}
                  placeholder="https://maps.google.com/..."
                  value={values.maps || ""}
                  onChange={(e) => onUpdateField("maps", e.target.value)}
                />
              </div>
            </div>
          )}

          {activeField === "events" && (
            <div className={styles.fieldStack}>
              {eventsList.length === 0 ? (
                <p className={styles.emptyHint}>
                  No itinerary events yet. Add ceremonies, receptions, or
                  gatherings below.
                </p>
              ) : (
                <div className={styles.eventList}>
                  {eventsList.map((ev, index) => (
                    <div key={index} className={styles.eventCard}>
                      <div className={styles.eventCardHeader}>
                        <span className={styles.eventCardTitle}>
                          Event {index + 1}
                        </span>
                        <button
                          type="button"
                          className={styles.removeButton}
                          onClick={() => handleRemoveEvent(index)}
                        >
                          Remove
                        </button>
                      </div>

                      <div className={styles.fieldGroup}>
                        <label
                          className={styles.fieldLabel}
                          htmlFor={`event-name-${index}`}
                        >
                          Event Name
                        </label>
                        <input
                          id={`event-name-${index}`}
                          type="text"
                          className={styles.fieldInput}
                          placeholder="e.g., Sangeet Night"
                          value={ev.name || ""}
                          onChange={(e) =>
                            handleEventChange(index, "name", e.target.value)
                          }
                        />
                      </div>

                      <div className={styles.fieldRow}>
                        <div className={styles.fieldGroup}>
                          <label
                            className={styles.fieldLabel}
                            htmlFor={`event-date-${index}`}
                          >
                            Date
                          </label>
                          <input
                            id={`event-date-${index}`}
                            type="date"
                            className={styles.fieldInput}
                            value={ev.date || ""}
                            onChange={(e) =>
                              handleEventChange(index, "date", e.target.value)
                            }
                          />
                        </div>

                        <div className={styles.fieldGroup}>
                          <label
                            className={styles.fieldLabel}
                            htmlFor={`event-time-${index}`}
                          >
                            Time
                          </label>
                          <input
                            id={`event-time-${index}`}
                            type="time"
                            className={styles.fieldInput}
                            value={ev.time || ""}
                            onChange={(e) =>
                              handleEventChange(index, "time", e.target.value)
                            }
                          />
                        </div>
                      </div>

                      <div className={styles.fieldGroup}>
                        <label
                          className={styles.fieldLabel}
                          htmlFor={`event-venue-${index}`}
                        >
                          Venue
                        </label>
                        <input
                          id={`event-venue-${index}`}
                          type="text"
                          className={styles.fieldInput}
                          placeholder="Hall or lawn name"
                          value={ev.venue || ""}
                          onChange={(e) =>
                            handleEventChange(index, "venue", e.target.value)
                          }
                        />
                      </div>

                      <div className={styles.fieldGroup}>
                        <label
                          className={styles.fieldLabel}
                          htmlFor={`event-address-${index}`}
                        >
                          Address
                        </label>
                        <input
                          id={`event-address-${index}`}
                          type="text"
                          className={styles.fieldInput}
                          placeholder="Optional address"
                          value={ev.address || ""}
                          onChange={(e) =>
                            handleEventChange(index, "address", e.target.value)
                          }
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <button
                type="button"
                className={styles.addEventButton}
                onClick={handleAddEvent}
              >
                + Add Event
              </button>
            </div>
          )}

          {activeField === "photos" && (
            <div className={styles.fieldStack}>
              <div className={styles.photoSection}>
                <span className={styles.fieldLabel}>Cover Photo</span>
                {values.coverPhotoUrl ? (
                  <div className={styles.coverPreviewWrap}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={values.coverPhotoUrl}
                      alt="Cover photo preview"
                      className={styles.coverPreviewImg}
                    />
                  </div>
                ) : (
                  <p className={styles.emptyHint}>No cover photo selected.</p>
                )}

                <div className={styles.photoActions}>
                  <label
                    htmlFor={coverUploadId}
                    className={styles.uploadLabel}
                    data-disabled={uploadingPhoto}
                  >
                    {uploadingPhoto
                      ? "Uploading…"
                      : values.coverPhotoUrl
                        ? "Replace Cover"
                        : "Upload Cover"}
                    <input
                      id={coverUploadId}
                      type="file"
                      accept="image/*"
                      className={styles.uploadInput}
                      disabled={uploadingPhoto}
                      onChange={(e) => handleFileChange(e, "cover")}
                    />
                  </label>

                  {values.coverPhotoUrl && (
                    <button
                      type="button"
                      className={styles.clearButton}
                      onClick={() => onUpdateField("coverPhotoUrl", "")}
                    >
                      Clear Cover
                    </button>
                  )}
                </div>
              </div>

              <div className={styles.photoSection}>
                <span className={styles.fieldLabel}>
                  Gallery Photos ({galleryList.length})
                </span>

                {galleryList.length > 0 ? (
                  <div className={styles.galleryGrid}>
                    {galleryList.map((url, index) => (
                      <div key={`${url}-${index}`} className={styles.galleryItem}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={url}
                          alt={`Gallery photo ${index + 1}`}
                          className={styles.galleryImg}
                        />
                        <button
                          type="button"
                          className={styles.galleryRemove}
                          aria-label={`Remove gallery photo ${index + 1}`}
                          onClick={() => handleRemoveGalleryItem(index)}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className={styles.emptyHint}>No gallery photos yet.</p>
                )}

                <label
                  htmlFor={galleryUploadId}
                  className={styles.uploadLabel}
                  data-disabled={uploadingPhoto}
                >
                  {uploadingPhoto ? "Uploading…" : "+ Upload Gallery Photo"}
                  <input
                    id={galleryUploadId}
                    type="file"
                    accept="image/*"
                    className={styles.uploadInput}
                    disabled={uploadingPhoto}
                    onChange={(e) => handleFileChange(e, "gallery")}
                  />
                </label>
              </div>
            </div>
          )}
        </div>

        <div className={styles.popoverFooter}>
          <button type="button" className={styles.doneButton} onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </>
  );
}

export default FieldPopover;
