"use client";

import React, { useEffect, useRef } from "react";
import styles from "./editor.module.css";

export interface InlineEditableTextProps {
  value: string;
  placeholder?: string;
  onChange: (val: string) => void;
  multiline?: boolean;
  className?: string;
  style?: React.CSSProperties;
  autoFocus?: boolean;
}

function resizeTextarea(el: HTMLTextAreaElement | null) {
  if (!el) return;
  el.style.height = "auto";
  el.style.height = `${el.scrollHeight}px`;
}

/**
 * Transparent controlled input or auto-sizing textarea that inherits surrounding
 * template typography and stops click/key propagation inside EditableSlot.
 */
export function InlineEditableText({
  value,
  placeholder,
  onChange,
  multiline = false,
  className,
  style,
  autoFocus = false,
}: InlineEditableTextProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!autoFocus) return;
    if (multiline) {
      textareaRef.current?.focus();
    } else {
      inputRef.current?.focus();
    }
  }, [autoFocus, multiline]);

  useEffect(() => {
    if (!multiline) return;
    resizeTextarea(textareaRef.current);
  }, [multiline, value]);

  const stopClick = (e: React.MouseEvent) => {
    e.stopPropagation();
  };

  const stopKey = (e: React.KeyboardEvent) => {
    e.stopPropagation();
  };

  if (multiline) {
    return (
      <textarea
        ref={textareaRef}
        rows={1}
        value={value}
        placeholder={placeholder}
        aria-label={placeholder || "Editable text"}
        className={className ? `${styles.inlineTextarea} ${className}` : styles.inlineTextarea}
        style={style}
        onChange={(e) => {
          resizeTextarea(e.currentTarget);
          onChange(e.target.value);
        }}
        onClick={stopClick}
        onKeyDown={stopKey}
        onKeyUp={stopKey}
      />
    );
  }

  return (
    <input
      ref={inputRef}
      type="text"
      value={value}
      placeholder={placeholder}
      aria-label={placeholder || "Editable text"}
      className={className ? `${styles.inlineInput} ${className}` : styles.inlineInput}
      style={style}
      onChange={(e) => onChange(e.target.value)}
      onClick={stopClick}
      onKeyDown={stopKey}
      onKeyUp={stopKey}
    />
  );
}

export default InlineEditableText;
