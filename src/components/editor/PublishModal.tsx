"use client";

import React, { useEffect, useId } from "react";
import styles from "./editor.module.css";

export interface CuratedMusicOption {
  id: string;
  title: string;
  tag: string;
  url: string;
}

export interface PublishModalForm {
  contact: string;
  musicUrl: string;
  dressCode: string;
  travelInfo: string;
  shagunUpi: string;
  registryUrl: string;
}

export interface PublishModalProps {
  open: boolean;
  form: PublishModalForm;
  publishing: boolean;
  publishError?: string;
  curatedMusic: readonly CuratedMusicOption[];
  onUpdateField: (key: keyof PublishModalForm, value: string) => void;
  onClose: () => void;
  onPublish: () => void;
}

/**
 * Modal surfacing final host & guest-detail fields (contact, music, dress code,
 * travel info, shagun UPI, registry link) before publishing the invitation.
 */
export function PublishModal({
  open,
  form,
  publishing,
  publishError,
  curatedMusic,
  onUpdateField,
  onClose,
  onPublish,
}: PublishModalProps) {
  const headingId = useId();
  const contactId = useId();
  const musicId = useId();
  const dressCodeId = useId();
  const travelInfoId = useId();
  const shagunUpiId = useId();
  const registryUrlId = useId();

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!publishing) {
      onPublish();
    }
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 70,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
        background: "rgba(23, 22, 21, 0.54)",
        backdropFilter: "blur(6px)",
        WebkitBackdropFilter: "blur(6px)",
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={headingId}
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "min(520px, 100%)",
          maxHeight: "min(88vh, 720px)",
          display: "flex",
          flexDirection: "column",
          background: "#fffdf9",
          color: "#171615",
          border: "1px solid #ded9cf",
          borderRadius: "18px",
          boxShadow: "0 24px 60px rgba(23, 22, 21, 0.24)",
          fontFamily: "var(--font-dm-sans), system-ui, -apple-system, sans-serif",
          overflow: "hidden",
        }}
      >
        <div className={styles.popoverHeader}>
          <div>
            <h2 id={headingId} className={styles.popoverTitle}>
              Final Touches &amp; Publish
            </h2>
            <p
              style={{
                margin: "2px 0 0",
                fontSize: "12px",
                color: "#6b655e",
              }}
            >
              Add optional host contact, music, and guest details before going live.
            </p>
          </div>
          <button
            type="button"
            className={styles.popoverClose}
            aria-label="Close"
            onClick={onClose}
          >
            ×
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          style={{
            display: "flex",
            flexDirection: "column",
            minHeight: 0,
            flex: "1 1 auto",
          }}
        >
          <div className={styles.popoverBody}>
            {publishError && (
              <div
                role="alert"
                style={{
                  marginBottom: "14px",
                  padding: "10px 12px",
                  borderRadius: "10px",
                  border: "1px solid #e4b4aa",
                  background: "#fdf2ef",
                  color: "#914430",
                  fontSize: "13px",
                  fontWeight: 500,
                }}
              >
                {publishError}
              </div>
            )}

            <div className={styles.fieldStack}>
              <div className={styles.fieldGroup}>
                <label className={styles.fieldLabel} htmlFor={contactId}>
                  Host Contact (WhatsApp / Phone / Email)
                </label>
                <input
                  id={contactId}
                  type="text"
                  className={styles.fieldInput}
                  placeholder="e.g., +91 98765 43210 or host@example.com"
                  value={form.contact}
                  onChange={(e) => onUpdateField("contact", e.target.value)}
                />
              </div>

              <div className={styles.fieldGroup}>
                <label className={styles.fieldLabel} htmlFor={musicId}>
                  Background Music
                </label>
                <select
                  id={musicId}
                  className={styles.fieldInput}
                  value={form.musicUrl}
                  onChange={(e) => onUpdateField("musicUrl", e.target.value)}
                >
                  {curatedMusic.map((track) => (
                    <option key={track.id} value={track.url}>
                      {track.title} — {track.tag}
                    </option>
                  ))}
                </select>
              </div>

              <div className={styles.fieldGroup}>
                <label className={styles.fieldLabel} htmlFor={dressCodeId}>
                  Dress Code
                </label>
                <input
                  id={dressCodeId}
                  type="text"
                  className={styles.fieldInput}
                  placeholder="e.g., Festive Traditional / Black Tie"
                  value={form.dressCode}
                  onChange={(e) => onUpdateField("dressCode", e.target.value)}
                />
              </div>

              <div className={styles.fieldGroup}>
                <label className={styles.fieldLabel} htmlFor={travelInfoId}>
                  Travel &amp; Stay Info
                </label>
                <textarea
                  id={travelInfoId}
                  rows={2}
                  className={styles.fieldInput}
                  placeholder="Airport transfers, hotel room blocks, or shuttle notes"
                  value={form.travelInfo}
                  onChange={(e) => onUpdateField("travelInfo", e.target.value)}
                  style={{ resize: "vertical" }}
                />
              </div>

              <div className={styles.fieldRow}>
                <div className={styles.fieldGroup}>
                  <label className={styles.fieldLabel} htmlFor={shagunUpiId}>
                    Shagun / Gift UPI ID
                  </label>
                  <input
                    id={shagunUpiId}
                    type="text"
                    className={styles.fieldInput}
                    placeholder="e.g., family@upi"
                    value={form.shagunUpi}
                    onChange={(e) => onUpdateField("shagunUpi", e.target.value)}
                  />
                </div>

                <div className={styles.fieldGroup}>
                  <label className={styles.fieldLabel} htmlFor={registryUrlId}>
                    Gift Registry Link
                  </label>
                  <input
                    id={registryUrlId}
                    type="url"
                    className={styles.fieldInput}
                    placeholder="https://..."
                    value={form.registryUrl}
                    onChange={(e) => onUpdateField("registryUrl", e.target.value)}
                  />
                </div>
              </div>
            </div>
          </div>

          <div
            className={styles.popoverFooter}
            style={{ gap: "10px", alignItems: "center" }}
          >
            <button
              type="button"
              className={styles.backButton}
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              type="submit"
              className={styles.publishButton}
              disabled={publishing}
              style={
                publishing
                  ? { opacity: 0.65, cursor: "not-allowed" }
                  : undefined
              }
            >
              {publishing ? "Publishing..." : "Publish Invitation"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default PublishModal;
