import test from "node:test";
import assert from "node:assert/strict";
import { canAccessInvitation, computePlanExpiryIso, resolveAllowedPlan } from "../src/lib/auth-guards.ts";

test("canAccessInvitation fails closed for null or local-user owner_id when Supabase is configured", () => {
  assert.equal(canAccessInvitation(null, "user-1", false, false), false);
  assert.equal(canAccessInvitation(undefined, "user-1", false, false), false);
  assert.equal(canAccessInvitation("local-user", "user-1", false, false), false);
  assert.equal(canAccessInvitation("user-2", "user-1", false, false), false);
  assert.equal(canAccessInvitation("user-1", "user-1", false, false), true);
  assert.equal(canAccessInvitation(null, null, true, false), true);
  assert.equal(canAccessInvitation("local-user", null, false, true), true);
});

test("resolveAllowedPlan prevents client-controlled escalation for non-admins", () => {
  assert.equal(resolveAllowedPlan("keepsake", false), "starter");
  assert.equal(resolveAllowedPlan("signature", false), "starter");
  assert.equal(resolveAllowedPlan("starter", false), "starter");
  assert.equal(resolveAllowedPlan("keepsake", true), "keepsake");
  assert.equal(resolveAllowedPlan("signature", true), "signature");
  assert.equal(resolveAllowedPlan("unknown", true), "starter");
});

test("computePlanExpiryIso extends paid plans up to event date when later than minimum", () => {
  const nowMs = Date.parse("2026-12-03T12:00:00.000Z");

  // Starter stays at 3 days regardless of future event date
  assert.equal(
    computePlanExpiryIso("starter", "2027-02-26", null, nowMs),
    "2026-12-06T12:00:00.000Z"
  );

  // Paid Signature extends up to end of event date when event is further out
  assert.equal(
    computePlanExpiryIso("signature", "2027-02-26", null, nowMs),
    "2027-02-26T23:59:59.999Z"
  );

  // Paid Keepsake extends up to end of event date when event is further out
  assert.equal(
    computePlanExpiryIso("keepsake", "2027-02-26", null, nowMs),
    "2027-02-26T23:59:59.999Z"
  );

  // Paid Signature still guarantees at least 7 days if event is sooner
  assert.equal(
    computePlanExpiryIso("signature", "2026-12-05", null, nowMs),
    "2026-12-10T12:00:00.000Z"
  );

  // Paid Keepsake still guarantees at least 30 days if event is sooner
  assert.equal(
    computePlanExpiryIso("keepsake", "2026-12-15", null, nowMs),
    "2027-01-02T12:00:00.000Z"
  );

  // Existing later expiry is preserved
  assert.equal(
    computePlanExpiryIso("signature", "2027-02-26", "2027-03-15T00:00:00.000Z", nowMs),
    "2027-03-15T00:00:00.000Z"
  );
});
