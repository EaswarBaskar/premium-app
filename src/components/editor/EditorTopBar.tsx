"use client";

import React from "react";
import { getSupportedFields } from "./capabilities";
import type { EditableField } from "./types";
import styles from "./editor.module.css";

const STEP_LABELS: Record<EditableField, string> = {
  names: "Names",
  datetime: "Date & Time",
  venue: "Venue",
  message: "Message",
  events: "Events",
  photos: "Photos",
};

export interface EditorTopBarProps {
  layoutType?: string;
  activeField: EditableField | null;
  guidedField: EditableField | null;
  completedFields: Set<EditableField>;
  viewMode: "canvas" | "form";
  onBackToTemplates: () => void;
  onSelectStep: (field: EditableField) => void;
  onToggleViewMode: () => void;
  onPublishClick: () => void;
}

/**
 * Sticky top toolbar for Canvas/Form editing with template navigation,
 * capability-filtered progress pills, view mode toggle, and publish CTA.
 */
export function EditorTopBar({
  layoutType,
  activeField,
  guidedField,
  completedFields,
  viewMode,
  onBackToTemplates,
  onSelectStep,
  onToggleViewMode,
  onPublishClick,
}: EditorTopBarProps) {
  const supportedFields = getSupportedFields(layoutType);

  return (
    <header className={styles.topBar} data-editor-topbar="true">
      <div className={styles.topBarLeft}>
        <button
          type="button"
          className={styles.backButton}
          onClick={onBackToTemplates}
        >
          ← Templates
        </button>
      </div>

      <nav className={styles.topBarSteps} aria-label="Invitation fields">
        {supportedFields.map((field) => {
          const isCompleted = completedFields.has(field);
          const isActive = activeField === field;
          const isGuided = guidedField === field;
          const label = STEP_LABELS[field];

          return (
            <button
              key={field}
              type="button"
              className={styles.stepPill}
              data-field={field}
              data-completed={isCompleted}
              data-active={isActive}
              data-guided={isGuided}
              aria-current={isActive ? "step" : undefined}
              onClick={() => onSelectStep(field)}
            >
              {isCompleted && (
                <span className={styles.stepCheck} aria-hidden="true">
                  ✓
                </span>
              )}
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      <div className={styles.topBarRight}>
        <button
          type="button"
          className={styles.viewToggleButton}
          onClick={onToggleViewMode}
        >
          {viewMode === "canvas" ? "Form View" : "Canvas View"}
        </button>
        <button
          type="button"
          className={styles.publishButton}
          onClick={onPublishClick}
        >
          Publish →
        </button>
      </div>
    </header>
  );
}

export default EditorTopBar;
