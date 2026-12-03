import test from "node:test";
import assert from "node:assert/strict";
import { canAccessInvitation, resolveAllowedPlan } from "../src/lib/auth-guards.ts";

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
