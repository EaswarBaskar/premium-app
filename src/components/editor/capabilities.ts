import type { EditableField, EditorValues } from "./types.ts";

const ALL_FIELDS: readonly EditableField[] = [
  "names",
  "datetime",
  "venue",
  "message",
  "events",
  "photos",
];

const NO_PHOTO_FIELDS: readonly EditableField[] = [
  "names",
  "datetime",
  "venue",
  "message",
  "events",
];

const CLASSIC_FIELDS: readonly EditableField[] = ["names", "datetime", "venue"];

/** Per-layout editable slot capabilities keyed by normalized lowercase layout ID. */
export const LAYOUT_CAPABILITIES: Record<string, readonly EditableField[]> = {
  classic: CLASSIC_FIELDS,
  cinematic: ALL_FIELDS,
  cartoon: NO_PHOTO_FIELDS,
  royalscroll: NO_PHOTO_FIELDS,
  magazine: ALL_FIELDS,
  watercolor: ALL_FIELDS,
  kinetic: ALL_FIELDS,
  glassmorphic: ALL_FIELDS,
  polaroid: ALL_FIELDS,
  botanical3d: ALL_FIELDS,
  neonoir: ALL_FIELDS,
};

function normalizeLayoutKey(layoutType?: string): string {
  return (layoutType || "classic").toLowerCase().replace(/[^a-z0-9]/g, "") || "classic";
}

/** Returns the ordered list of editable slots rendered by the given layout. */
export function getSupportedFields(layoutType?: string): EditableField[] {
  const key = normalizeLayoutKey(layoutType);
  const fields = LAYOUT_CAPABILITIES[key] ?? LAYOUT_CAPABILITIES.classic;
  return [...fields];
}

export function isFieldFilled(field: EditableField, values: Partial<EditorValues>): boolean {
  switch (field) {
    case "names": {
      const hasFirst = Boolean(values.firstName?.trim());
      if (!hasFirst) return false;
      return values.eventType === "Birthday" || Boolean(values.secondName?.trim());
    }
    case "datetime":
      return Boolean(values.date?.trim() && values.time?.trim());
    case "venue":
      return Boolean(values.venue?.trim());
    case "message":
      return Boolean(values.message?.trim());
    case "events":
      return Boolean(values.events && values.events.length > 0);
    case "photos":
      return Boolean(
        values.coverPhotoUrl?.trim() || (values.galleryUrls && values.galleryUrls.length > 0)
      );
  }
}

/** Returns the next uncompleted supported field in guided order, or `null` when all are complete. */
export function getNextGuidedField(
  layoutType: string | undefined,
  values: Partial<EditorValues>,
  completed: Set<EditableField>
): EditableField | null {
  for (const field of getSupportedFields(layoutType)) {
    if (!completed.has(field) && !isFieldFilled(field, values)) {
      return field;
    }
  }
  return null;
}
