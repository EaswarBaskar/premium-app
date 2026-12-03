# Post-Event Expiry Grace Window Design

**Size:** Small change

## Intent & Why
Prevent paid invitations from showing the hard `"This invitation has expired."` screen immediately after the event date, so guests can still view the invitation and wishes while RSVPs close cleanly via the existing `"Celebration Concluded"` flow.

## Goals / Non-Goals / Anti-Goals
- **Goals:**
  - Extend **Signature** paid invitations to **event date + 3 days** (`23:59:59.999Z` + 3 days), or at least 7 days from now if the event is sooner.
  - Extend **Keepsake** paid invitations to **event date + 30 days** (`23:59:59.999Z` + 30 days), or at least 30 days from now if the event is sooner.
  - Keep free **Starter** invitations at 3 days from creation.
- **Non-Goals:** Changing the `"Celebration Concluded"` RSVP cutoff (`event date + 3 days`), changing the `₹99` reactivation flow, or auto-migrating already-persisted rows in Supabase.
- **Anti-Goals:** Shortening an existing `expires_at` that is already later than the computed target.

## Approaches Considered
1. **Plan-based post-event grace window (Selected):** Signature gets `eventDate + 3 days` and Keepsake gets `eventDate + 30 days`. Minimal change, activates the existing `"Celebration Concluded"` state, and differentiates Keepsake from Signature while preserving the `₹99` reactivation path.
2. **Permanent read-only Memory Mode:** Paid invites never expire. Rejected because it removes the `₹99` reactivation path and keeps pages live indefinitely.
3. **Hard expiry at event date:** `expires_at` ends at `eventDate 23:59:59Z`. Rejected because guests checking the page the next day immediately hit the expired wall.

## Design & Files Touched
- `src/lib/auth-guards.ts`: Update `computePlanExpiryIso` so `postEventGraceDays` is `3` for `signature` and `30` for `keepsake`, adding `postEventGraceDays * 86400000` to `eventEndMs`.
- `src/app/admin/page.tsx`: Update plan confirmation labels to reflect the grace window (`Signature (Paid · Event + 3d / 7d+)` and `Keepsake (Paid · Event + 30d / 30d+)`).
- `tests/auth-guards.test.ts`: Update unit tests for `computePlanExpiryIso` to verify `+3d` for Signature and `+30d` for Keepsake.
