# Guided Inline Template Editor — Design Specification

**Date:** 2026-12-04  
**Status:** Draft (Pending Approval)  
**Target App:** `premium-app` (Digital Wedding & Celebration Invitations)

---

## 1. Intent & Why

Currently, users browse templates in `LuxuryTemplateShowcase` and then fill out a separate multi-step form on the left side of the wizard in `src/app/page.tsx` while watching a read-only `LIVE PREVIEW` (`InvitationMock` or `WizardLivePreview`) on the right.

This creates a disconnect: users have to imagine which form field maps to which part of the card, and they cannot simply click on the names or event details they see in the template to change them.

**Goal:** Flip the creation experience into a direct, Canva-style **"click inside the template to edit"** canvas with clear, step-by-step visual guidance showing users where to add names, dates, venue, welcome message, events, and photos.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- **Direct on-template editing:** Users can click directly on editable regions inside any selected template to customize them.
- **Clear guidance:** A slim top guidance bar + subtle on-canvas highlights guide first-time users through the key fields (*Names → Date & Venue → Message → Events → Photos*) without guessing.
- **Structured popovers where needed:** Complex or structured inputs (date/time pickers, Google Maps links, multi-event schedules, photo uploads) open in a compact contextual popover right next to the clicked section so the template layout never breaks.
- **Full layout parity:** Works uniformly across Classic Stationery (`InvitationMock`) and all 10 custom layouts under `src/components/layouts/`.
- **Safe fallback:** Preserve a `"Form View"` toggle in the top bar for users who prefer bulk-filling or editing on small screens.

### Non-Goals
- Freeform drag-and-drop repositioning, resizing, or arbitrary font/CSS editing (templates keep their curated typography and layout).
- Changing how public `/invite/[slug]` pages or `LuxuryTemplateShowcase` cards render for guests.
- Rewriting the backend API, authentication, or payment/plan logic.

### Anti-Goals
- **Broken or overlapping text:** Inline editing must never let a user accidentally delete structural markup or misalign animated/scrolling layouts.
- **Hidden editability:** Users should never have to hunt or guess which parts of a template are clickable.
- **Lost edits:** Switching between Canvas View, Form View, or even switching templates mid-edit must preserve `FormData` state.

---

## 3. Constraints

- **Framework:** Next.js App Router (`src/app/page.tsx` is a client-rendered home/wizard page).
- **Existing Data Model:** Must bind directly to the existing `FormData` and `Invite` / `InviteEvent` types (`firstName`, `secondName`, `age`, `eventType`, `date`, `time`, `venue`, `address`, `maps`, `message`, `events`, `coverPhotoUrl`, `galleryUrls`, `template`, `layoutType`).
- **Zero Public Regression:** All 11 layout components (`InvitationMock` + 10 `src/components/layouts/*Layout.tsx`) must behave identically when rendered without `editor` props on `/invite/[slug]` and in `LuxuryTemplateShowcase` (`mode="card"`).

---

## 4. Approaches Considered

| Approach | How It Works | Trade-offs | Verdict |
|---|---|---|---|
| **1. Shared `EditableSlot` + Optional `editor` Prop on All 11 Layouts** | A reusable `<EditableSlot>` wrapper is placed around the 5–6 editable regions inside `InvitationMock` and each of the 10 layout components, controlled by an optional `editor` prop. | Touches all 11 layout files once to wire slots, but guarantees exact placement, native typography, and zero drift across animations or scrolling. | **Chosen** |
| **2. Floating DOM Overlay / Hotspot Layer** | Leave all 11 layouts untouched and position edit buttons over `WizardLivePreview` using bounding boxes. | Avoids editing layout files, but breaks easily on scroll, responsive wrapping, and animated sections (`CinematicMicrositeLayout`, `RoyalScrollLayout`, etc.). | Rejected |
| **3. Phased Rollout (Top 2–3 Layouts First)** | Wire `EditableSlot` on Classic + 2–3 layouts first; others use Form View. | Faster initial ship, but creates an inconsistent experience depending on template choice. | Rejected |

---

## 5. User Experience & Flow

### 5.1 Entry & Workspace Shell
When a user selects a template from `LuxuryTemplateShowcase` (or clicks "Create Invitation"), the wizard opens in **Canvas Editor Mode** by default:
1. **Top Guidance Bar (`EditorTopBar`):**
   - Left: `← Templates` (closes Canvas Mode and returns to `LuxuryTemplateShowcase` while preserving all `FormData` in state/`localStorage` so switching templates mid-edit never loses work).
   - Center: Interactive progress pills for the guided spots **supported by the active layout** (configured via a per-layout capability map):
     1. `Names` (`firstName`, `secondName` / `age` for Birthday)
     2. `Date & Venue` (`date`, `time`, `venue`, `address`, `maps`)
     3. `Message` (`message`)
     4. `Events` (`events[]`)
     5. `Photos` (`coverPhotoUrl`, `galleryUrls`)
     - Slots a layout does not render (for example, `Message`, `Events`, and `Photos` on `classic`, or `Photos` on `royalScroll` and `cartoon`) are hidden from the guidance bar so users are only guided to elements visible on their card.
     - Clicking any pill scrolls/focuses that slot on the template and activates its editor/popover.
     - Shows a subtle completion check once a field has been customized or confirmed.
   - Right: `Form View` toggle button (switches to the classic left-hand form) + `Publish →` primary button.

2. **Full-Canvas Template Stage:**
   - Renders `InvitationMock` (when `layoutType === "classic"`) or `WizardLivePreview` in a full-width, comfortable reading/editing frame (not squeezed into a narrow 420px column).
   - **Guidance Highlight:** The current guided step's `<EditableSlot>` displays a gentle pulsing/dashed border and a small floating hint badge (e.g., `"Tap to add couple names"`). Other editable slots show a subtle dashed outline + `✎ Edit` pill on hover.

### 5.2 Editing Modes per Slot
- **Direct Inline Text (`names`, `message`):**
  - Clicking `names` activates inline inputs (or `contentEditable` / styled transparent inputs matching the layout's font) for `firstName` and `secondName` (or `firstName` + `age` when `eventType === "Birthday"`), plus a quick `Event Type` switcher pill if needed.
  - Clicking `message` turns the welcome message into an auto-sizing inline textarea in the template's exact typography.
- **Contextual Popovers (`datetime`, `venue`, `events`, `photos`):**
  - Clicking `datetime` or `venue` opens a compact floating popover anchored beside the slot (or a bottom sheet on mobile viewports) containing date picker, time picker, venue name, address, and Google Maps link.
  - Clicking `events` opens a compact popover listing `events[]` where users can edit event name/date/time/venue, add a new event (`+ Add Event`), or remove an event, with changes reflecting live on the template's timeline.
  - Clicking `photos` (or the cover/gallery placeholder) opens a popover/drawer to upload or manage `coverPhotoUrl` and `galleryUrls` using the existing upload flow.

### 5.3 Publish Flow
Clicking `Publish →` in the top bar opens a focused **Publish Modal / Drawer** for the existing non-canvas `FormData` settings (`contact`, `musicUrl`, `dressCode`, `travelInfo`, `shagunUpi`, `registryUrl`) and triggers the existing `publish()` submission flow in `src/app/page.tsx` (using existing slug generation and plan behavior, with no new backend/payment changes).

---

## 6. Component & Technical Architecture

### 6.1 Shared Editor Contract
Define a lightweight `TemplateEditorProps` interface (e.g., in `src/components/editor/types.ts`):
- `activeField: EditableField | null` (`"names" | "datetime" | "venue" | "message" | "events" | "photos"`)
- `guidedField: EditableField | null` (the next recommended step to highlight)
- `onSelectField: (field: EditableField, anchorEl?: HTMLElement) => void`
- `onUpdateField: <K extends keyof FormData>(key: K, value: FormData[K]) => void`
- `form: FormData` (or current editable values so inline inputs stay controlled)

### 6.2 Core New Components
- `src/components/editor/EditableSlot.tsx`:
  - Wraps any editable region inside a layout.
  - When `editor` prop is undefined (public invite / showcase card), renders `children` directly with zero wrapper overhead.
  - When `editor` is present, renders interactive highlight ring, hover/guided badge, and click handler (`e.stopPropagation()` so nested slots don't collide).
- `src/components/editor/EditorTopBar.tsx`:
  - Slim sticky header with step pills, completion indicators, `Form View` toggle, and `Publish` button.
- `src/components/editor/FieldPopover.tsx`:
  - Contextual floating popover (desktop) / bottom sheet (mobile) for `datetime`, `venue`, `events`, and `photos`.

### 6.3 Layout Integration
- Update `WizardLivePreview.tsx` to accept optional `editor?: TemplateEditorProps` and forward it to all 10 custom layout components.
- Update `InvitationMock` (in `src/app/page.tsx` or extracted) and the 10 layout components in `src/components/layouts/` to accept optional `editor?: TemplateEditorProps` and wrap their `names`, `datetime`, `venue`, `message`, `events`, and `photos` (where present) with `<EditableSlot>`.

---

## 7. Left to the Builder

- Exact CSS styling, animation timings, and z-index layering for `<EditableSlot>` badges and `<FieldPopover>` so they remain legible over both light (e.g. `WatercolorRomanceLayout`) and dark (e.g. `MidnightAfterpartyLayout`) templates.
- Choosing the cleanest popover positioning mechanism (e.g., lightweight `getBoundingClientRect()` positioning vs. a small utility) and mobile bottom-sheet breakpoint.
- Whether `InvitationMock` should be extracted from `src/app/page.tsx` into its own component file during implementation for cleanliness.
- Exact microcopy for the guided hint badges.
