"use client";

import React from "react";
import type { EditableField, TemplateEditorProps } from "./types";
import styles from "./editor.module.css";

const DEFAULT_FIELD_LABELS: Record<EditableField, string> = {
  names: "Names",
  datetime: "Date & Time",
  venue: "Venue",
  message: "Message",
  events: "Events",
  photos: "Photos",
};

export interface EditableSlotProps {
  field: EditableField;
  label?: string;
  editor?: TemplateEditorProps;
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Interactive slot wrapper around editable template regions in Canvas Mode.
 * Returns children directly with zero wrapper DOM when `editor` is omitted.
 */
export function EditableSlot({
  field,
  label,
  editor,
  children,
  className,
  style,
}: EditableSlotProps) {
  if (!editor) {
    return <>{children}</>;
  }

  const isActive = editor.activeField === field;
  const isGuided = editor.guidedField === field;
  const fieldLabel = label ?? DEFAULT_FIELD_LABELS[field];

  const badgeText = isActive
    ? `Editing ${fieldLabel}`
    : label
      ? label.startsWith("✎")
        ? label
        : `✎ ${label}`
      : isGuided
        ? `✎ Tap to edit ${fieldLabel}`
        : `✎ Edit ${fieldLabel}`;

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    editor.onSelectField(field, e.currentTarget);
  };

  const handleClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as Element | null;
    const interactive = target?.closest("a, button");
    if (interactive && interactive !== e.currentTarget) {
      e.preventDefault();
      e.stopPropagation();
      editor.onSelectField(field, e.currentTarget);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (isActive || e.target !== e.currentTarget) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      e.stopPropagation();
      editor.onSelectField(field, e.currentTarget);
    }
  };

  return (
    <div
      className={className ? `${styles.slot} ${className}` : styles.slot}
      style={style}
      data-field={field}
      data-guided={isGuided}
      data-active={isActive}
      role={isActive ? undefined : "button"}
      tabIndex={isActive ? undefined : 0}
      aria-label={isActive ? undefined : `Edit ${fieldLabel}`}
      onClick={handleClick}
      onClickCapture={handleClickCapture}
      onKeyDown={handleKeyDown}
    >
      <span className={styles.badge} aria-hidden="true">
        {badgeText}
      </span>
      {children}
    </div>
  );
}

export default EditableSlot;
