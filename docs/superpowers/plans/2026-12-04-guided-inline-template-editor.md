# Guided Inline Template Editor Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the form-first wizard default with a full-canvas, Canva-style guided inline template editor across Classic Stationery and all 10 custom layouts, with a `Form View` toggle and a focused `Publish` modal.

**Architecture:** A shared `TemplateEditorProps` contract and `<EditableSlot>` wrapper are passed optionally into `InvitationMock` and all 10 layout components via `WizardLivePreview`. Public `/invite/[slug]` pages and `LuxuryTemplateShowcase` cards omit `editor`, keeping zero-overhead passthrough rendering; Canvas Mode renders `EditorTopBar`, the full-width layout, and contextual `FieldPopover` / inline text inputs bound to `FormData`.

**Tech Stack:** Next.js 16 (App Router, React 19, TypeScript), CSS Modules, Lucide icons, Node native test runner (`node --test`).

**Spec:** [2026-12-04-guided-inline-template-editor-design.md](file:///d:/Onedrive_EA/OneDrive%20-%20Brakes%20India%20Private%20Limited/Desktop/clone/premium-app/docs/superpowers/specs/2026-12-04-guided-inline-template-editor-design.md)

## Global Constraints

- Must bind directly to existing `FormData` and `Invite` / `InviteEvent` types (`firstName`, `secondName`, `age`, `eventType`, `date`, `time`, `venue`, `address`, `maps`, `message`, `events`, `coverPhotoUrl`, `galleryUrls`, `template`, `layoutType`).
- Zero public regression: all 11 layout components (`InvitationMock` + 10 `src/components/layouts/*Layout.tsx`) must render identically when `editor` is omitted on `/invite/[slug]` and `LuxuryTemplateShowcase` (`mode="card"`).
- `EditorTopBar` must hide guided pills for slots not rendered by the active layout (per-layout capability map).
- Switching between `Canvas View` and `Form View`, or returning to `LuxuryTemplateShowcase` via `← Templates`, must preserve `FormData` in state/`localStorage`.
- Publish Modal only surfaces existing non-canvas `FormData` fields (`contact`, `musicUrl`, `dressCode`, `travelInfo`, `shagunUpi`, `registryUrl`) and calls the existing `publish()` flow (no backend slug/plan changes).

## Review Focus

- **Dark vs. light template contrast:** `<EditableSlot>` rings, `✎ Edit` pills, and inline inputs must remain legible on dark themes (`MidnightAfterpartyLayout`, `AuroraGlassLayout`) as well as light parchment themes (`RoyalScrollLayout`, `WatercolorRomanceLayout`).
- **Birthday `eventType` name/age handling:** When `eventType === "Birthday"`, `names` edits `firstName` + optional `age` instead of `firstName` & `secondName`.
- **Nested interactive elements:** Clicking `<EditableSlot>` around RSVP/calendar/map elements in Canvas Mode must call `e.stopPropagation()` and open the editor slot instead of triggering guest links or preview modals.
- **Empty or cleared fields:** Clearing `firstName`, `message`, or `venue` must render a clear placeholder prompt inside the template rather than collapsing the clickable slot to `0px` height.
- **Mobile viewport popovers:** On viewports `< 640px`, `FieldPopover` must render as a bottom sheet rather than overflowing off-screen.

---

### Task 1: Editor Types, Layout Capabilities & Guidance Helpers

**Files:**
- Create: `src/components/editor/types.ts`
- Create: `src/components/editor/capabilities.ts`
- Test: `tests/editor-capabilities.test.ts`

**Interfaces:**
- Produces:
  - `EditableField = "names" | "datetime" | "venue" | "message" | "events" | "photos"`
  - `TemplateEditorProps`: `{ activeField: EditableField | null; guidedField: EditableField | null; onSelectField: (field: EditableField, anchorEl?: HTMLElement | null) => void; onUpdateField: (key: string, value: unknown) => void; values: EditorValues }`
  - `getSupportedFields(layoutType?: string): EditableField[]`
  - `getNextGuidedField(layoutType: string | undefined, values: Partial<EditorValues>, completed: Set<EditableField>): EditableField | null`

- [ ] **Step 1: Write the failing test**

```ts
import test from "node:test";
import assert from "node:assert/strict";
import { getSupportedFields, getNextGuidedField } from "../src/components/editor/capabilities.ts";

test("classic layout only exposes names, datetime, and venue", () => {
  assert.deepEqual(getSupportedFields("classic"), ["names", "datetime", "venue"]);
});

test("royalScroll and cartoon omit photos", () => {
  assert.equal(getSupportedFields("royalScroll").includes("photos"), false);
  assert.equal(getSupportedFields("cartoon").includes("photos"), false);
  assert.equal(getSupportedFields("cinematic").includes("photos"), true);
});

test("getNextGuidedField advances through supported fields and returns null when done", () => {
  const completed = new Set(["names"] as const);
  assert.equal(getNextGuidedField("classic", {}, new Set(completed)), "datetime");
  assert.equal(
    getNextGuidedField("classic", {}, new Set(["names", "datetime", "venue"])),
    null
  );
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/editor-capabilities.test.ts`
Expected: FAIL with module not found for `../src/components/editor/capabilities.ts`.

- [ ] **Step 3: Create `src/components/editor/types.ts` and `src/components/editor/capabilities.ts`**

Define `EditableField`, `EditorValues`, `TemplateEditorProps` in `types.ts`, and `LAYOUT_CAPABILITIES` (mapping normalized lowercase layout keys for all 11 layouts), `getSupportedFields`, and `getNextGuidedField` in `capabilities.ts`.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/editor-capabilities.test.ts`
Expected: PASS (3/3 tests).

- [ ] **Step 5: Commit**

```bash
git add src/components/editor/types.ts src/components/editor/capabilities.ts tests/editor-capabilities.test.ts
git commit -m "feat(editor): add editor types and per-layout slot capabilities"
```

---

### Task 2: `EditableSlot` & `InlineEditableText` Components

**Files:**
- Create: `src/components/editor/EditableSlot.tsx`
- Create: `src/components/editor/InlineEditableText.tsx`
- Create: `src/components/editor/editor.module.css`

**Interfaces:**
- Consumes: `EditableField`, `TemplateEditorProps` from `src/components/editor/types.ts`
- Produces:
  - `EditableSlot({ field, label, editor, children, className }: { field: EditableField; label?: string; editor?: TemplateEditorProps; children: React.ReactNode; className?: string })`
  - `InlineEditableText({ value, placeholder, onChange, multiline, className, style }: ...)`

- [ ] **Step 1: Create `src/components/editor/editor.module.css`**

Add high-contrast dashed outline, hover `✎ Edit` badge, active/guided pulsing ring (`box-shadow` with dark+light double ring so it reads on both dark and light templates), and transparent inline input/textarea styles inheriting parent typography.

- [ ] **Step 2: Implement `src/components/editor/EditableSlot.tsx`**

When `!editor`, return `<>{children}</>` directly. When `editor` is provided, wrap in a clickable container (`onClick={(e) => { e.stopPropagation(); editor.onSelectField(field, e.currentTarget); }}`) with `data-guided`, `data-active`, `min-height` guard when empty, and floating hint badge.

- [ ] **Step 3: Implement `src/components/editor/InlineEditableText.tsx`**

Render controlled `<input>` (single-line) or auto-sizing `<textarea>` (multiline) that inherits the surrounding template font/color and stops propagation on click/key events.

- [ ] **Step 4: Verify TypeScript compilation**

Run: `npx tsc --noEmit`
Expected: PASS with 0 errors.

- [ ] **Step 5: Commit**

```bash
git add src/components/editor/EditableSlot.tsx src/components/editor/InlineEditableText.tsx src/components/editor/editor.module.css
git commit -m "feat(editor): add EditableSlot and InlineEditableText components"
```

---

### Task 3: `EditorTopBar` & `FieldPopover`

**Files:**
- Create: `src/components/editor/EditorTopBar.tsx`
- Create: `src/components/editor/FieldPopover.tsx`

**Interfaces:**
- Consumes: `EditableField`, `TemplateEditorProps` from `types.ts`, `getSupportedFields` from `capabilities.ts`
- Produces:
  - `EditorTopBar({ layoutType, activeField, guidedField, completedFields, viewMode, onBackToTemplates, onSelectStep, onToggleViewMode, onPublishClick })`
  - `FieldPopover({ activeField, anchorEl, values, onUpdateField, onClose, onUploadPhoto })`

- [ ] **Step 1: Implement `src/components/editor/EditorTopBar.tsx`**

Sticky bar with `← Templates` on the left, capability-filtered progress pills (`Names`, `Date & Venue`, `Message`, `Events`, `Photos`) in the center with completion checkmarks, and `Form View` toggle + `Publish →` CTA on the right.

- [ ] **Step 2: Implement `src/components/editor/FieldPopover.tsx`**

Render floating popover positioned via `anchorEl.getBoundingClientRect()` (with viewport clamping) on desktop (`>= 640px`) and bottom sheet on mobile (`< 640px`). Handle:
- `datetime`: date + time inputs
- `venue`: venue, address, maps URL inputs
- `events`: list of `events[]` with inline edit, `+ Add Event`, and remove button
- `photos`: cover photo upload/clear + gallery photo upload/remove using the passed `onUploadPhoto` callback.

- [ ] **Step 3: Verify TypeScript compilation**

Run: `npx tsc --noEmit`
Expected: PASS with 0 errors.

- [ ] **Step 4: Commit**

```bash
git add src/components/editor/EditorTopBar.tsx src/components/editor/FieldPopover.tsx
git commit -m "feat(editor): add EditorTopBar and contextual FieldPopover"
```

---

### Task 4: Wire `WizardLivePreview` & Classic `InvitationMock`

**Files:**
- Modify: `src/components/WizardLivePreview.tsx`
- Modify: `src/app/page.tsx` (`InvitationMock` function around line 210)

**Interfaces:**
- Consumes: `TemplateEditorProps` from `src/components/editor/types.ts`, `EditableSlot`, `InlineEditableText`
- Produces:
  - `WizardLivePreviewProps` extended with `mode?: "wizard" | "card" | "canvas"` and `editor?: TemplateEditorProps`
  - `InvitationMock` extended with `editor?: TemplateEditorProps`

- [ ] **Step 1: Update `src/components/WizardLivePreview.tsx`**

Accept `editor?: TemplateEditorProps` and `mode?: "wizard" | "card" | "canvas"`. Forward `editor` in `sharedProps` to all 10 layouts. When `mode === "canvas"`, render at full width (`zoom: 1`, `maxWidth: "100%"`, natural page scroll) without the 420px/450px card box.

- [ ] **Step 2: Update `InvitationMock` in `src/app/page.tsx`**

Accept `editor?: TemplateEditorProps` and wrap the couple/birthday `names` (rendering `InlineEditableText` when `editor?.activeField === "names"`), `datetime`, and `venue` regions in `<EditableSlot>`.

- [ ] **Step 3: Verify TypeScript compilation**

Run: `npx tsc --noEmit`
Expected: PASS with 0 errors.

- [ ] **Step 4: Commit**

```bash
git add src/components/WizardLivePreview.tsx src/app/page.tsx
git commit -m "feat(editor): wire editor props into WizardLivePreview and InvitationMock"
```

---

### Task 5: Wire `<EditableSlot>` into the 10 Custom Layout Components

**Files:**
- Modify: `src/components/layouts/CinematicMicrositeLayout.tsx`
- Modify: `src/components/layouts/CartoonCaricatureLayout.tsx`
- Modify: `src/components/layouts/RoyalScrollLayout.tsx`
- Modify: `src/components/layouts/MagazineEditorialLayout.tsx`
- Modify: `src/components/layouts/WatercolorRomanceLayout.tsx`
- Modify: `src/components/layouts/KineticEditorialLayout.tsx`
- Modify: `src/components/layouts/AuroraGlassLayout.tsx`
- Modify: `src/components/layouts/ScrapbookPolaroidLayout.tsx`
- Modify: `src/components/layouts/FloatingBotanicalsLayout.tsx`
- Modify: `src/components/layouts/MidnightAfterpartyLayout.tsx`

**Interfaces:**
- Consumes: `TemplateEditorProps`, `EditableSlot`, `InlineEditableText`
- Produces: Each layout's props interface gains `editor?: TemplateEditorProps`.

- [ ] **Step 1: Wire `editor?: TemplateEditorProps` and `<EditableSlot>` into the first 5 layouts**

Wrap `names` (supporting `InlineEditableText` when `editor?.activeField === "names"`, handling `Birthday` `firstName` + `age` vs `firstName` & `secondName`), `message` (supporting `InlineEditableText` when `editor?.activeField === "message"`), `datetime`, `venue`, `events`, and `photos` (omitting `photos` on `RoyalScrollLayout` and `CartoonCaricatureLayout` per `LAYOUT_CAPABILITIES`).

- [ ] **Step 2: Wire `editor?: TemplateEditorProps` and `<EditableSlot>` into the remaining 5 layouts**

Apply the exact same `<EditableSlot>` pattern to `KineticEditorialLayout`, `AuroraGlassLayout`, `ScrapbookPolaroidLayout`, `FloatingBotanicalsLayout`, and `MidnightAfterpartyLayout`.

- [ ] **Step 3: Verify TypeScript compilation**

Run: `npx tsc --noEmit`
Expected: PASS with 0 errors.

- [ ] **Step 4: Commit**

```bash
git add src/components/layouts/*.tsx
git commit -m "feat(editor): integrate EditableSlot across all 10 custom layouts"
```

---

### Task 6: Integrate Canvas Editor & Publish Modal into `src/app/page.tsx`

**Files:**
- Create: `src/components/editor/PublishModal.tsx`
- Modify: `src/app/page.tsx`

**Interfaces:**
- Consumes: `EditorTopBar`, `FieldPopover`, `PublishModal`, `getNextGuidedField`, `WizardLivePreview`, `InvitationMock`
- Produces: Full-canvas guided editor as the default wizard experience in `src/app/page.tsx`, with `Form View` toggle and `PublishModal`.

- [ ] **Step 1: Create `src/components/editor/PublishModal.tsx`**

Surface existing non-canvas `FormData` fields (`contact`, `musicUrl`, `dressCode`, `travelInfo`, `shagunUpi`, `registryUrl`) and wire the submit button to `onPublish()` + existing loading/error states.

- [ ] **Step 2: Integrate Canvas Mode state and shell in `src/app/page.tsx`**

Add `editorViewMode` (`"canvas" | "form"`, defaulting to `"canvas"`), `activeField`, `anchorEl`, `completedFields`, and `showPublishModal`.
- When `showWizard && editorViewMode === "canvas"`, render `EditorTopBar`, the full-canvas template (`InvitationMock` or `WizardLivePreview mode="canvas"`), `FieldPopover`, and `PublishModal`.
- Clicking `← Templates` closes `showWizard` and scrolls to the showcase while preserving `form`.
- Clicking `Form View` switches `editorViewMode` to `"form"` to show the existing multi-step wizard form with the same `form` state.

- [ ] **Step 3: Run full test suite, lint, and production build**

Run: `npm test; npm run lint; npm run build`
Expected: All tests pass, lint passes, `next build` succeeds with 0 errors.

- [ ] **Step 4: Commit**

```bash
git add src/components/editor/PublishModal.tsx src/app/page.tsx
git commit -m "feat(editor): launch guided inline canvas editor as default wizard flow"
```
