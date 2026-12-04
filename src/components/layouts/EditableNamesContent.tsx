"use client";

import React from "react";
import InlineEditableText from "@/components/editor/InlineEditableText";
import type { TemplateEditorProps } from "@/components/editor/types";

export interface EditableNamesContentProps {
  editor?: TemplateEditorProps;
  eventType?: string;
  fallback: React.ReactNode;
}

/**
 * Renders inline-editable name inputs when the `names` slot is active in Canvas Mode,
 * and returns `fallback` unchanged otherwise.
 */
export function EditableNamesContent({
  editor,
  eventType,
  fallback,
}: EditableNamesContentProps) {
  if (editor?.activeField !== "names") {
    return <>{fallback}</>;
  }

  const isBirthday = (editor.values.eventType || eventType) === "Birthday";

  if (isBirthday) {
    return (
      <span
        style={{
          display: "inline-flex",
          flexWrap: "wrap",
          alignItems: "baseline",
          justifyContent: "center",
          gap: "8px",
          WebkitTextFillColor: "currentColor",
        }}
      >
        <InlineEditableText
          value={editor.values.firstName}
          placeholder="Celebrant's Name"
          onChange={(val) => editor.onUpdateField("firstName", val)}
          autoFocus
          style={{ width: "auto", minWidth: "140px", textAlign: "center" }}
        />
        <InlineEditableText
          value={editor.values.age ?? ""}
          placeholder="Age (opt.)"
          onChange={(val) => editor.onUpdateField("age", val)}
          style={{ width: "96px", fontSize: "0.48em", textAlign: "center" }}
        />
      </span>
    );
  }

  return (
    <span
      style={{
        display: "inline-flex",
        flexWrap: "wrap",
        alignItems: "baseline",
        justifyContent: "center",
        gap: "8px",
        WebkitTextFillColor: "currentColor",
      }}
    >
      <InlineEditableText
        value={editor.values.firstName}
        placeholder="First Name"
        onChange={(val) => editor.onUpdateField("firstName", val)}
        autoFocus
        style={{ width: "auto", minWidth: "110px", maxWidth: "220px", textAlign: "center" }}
      />
      <span
        style={{
          fontSize: "inherit",
          color: "inherit",
          display: "inline",
          letterSpacing: "inherit",
          marginBottom: 0,
          WebkitTextFillColor: "currentColor",
        }}
      >
        &amp;
      </span>
      <InlineEditableText
        value={editor.values.secondName}
        placeholder="Partner Name"
        onChange={(val) => editor.onUpdateField("secondName", val)}
        style={{ width: "auto", minWidth: "110px", maxWidth: "220px", textAlign: "center" }}
      />
    </span>
  );
}
