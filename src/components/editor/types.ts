/** Canonical editable slot identifiers shared across all template layouts. */
export type EditableField = "names" | "datetime" | "venue" | "message" | "events" | "photos";

/** Single itinerary event entry inside `EditorValues.events`. */
export interface EditorEvent {
  name: string;
  date: string;
  time: string;
  venue: string;
  address?: string;
  maps?: string;
}

/** Subset of invitation form fields consumed and mutated by the inline template editor. */
export interface EditorValues {
  eventType: string;
  firstName: string;
  secondName: string;
  age?: string;
  date: string;
  time: string;
  venue: string;
  address: string;
  maps: string;
  message: string;
  coverPhotoUrl?: string;
  galleryUrls?: string[];
  events?: EditorEvent[];
}

/** Optional editor contract passed into invitation layouts when Canvas Mode is active. */
export interface TemplateEditorProps {
  activeField: EditableField | null;
  guidedField: EditableField | null;
  onSelectField: (field: EditableField, anchorEl?: HTMLElement | null) => void;
  onUpdateField: (key: string, value: unknown) => void;
  values: EditorValues;
}
