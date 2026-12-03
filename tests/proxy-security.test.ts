import test from "node:test";
import assert from "node:assert/strict";
import { createAdminSessionToken } from "../src/lib/admin-token.ts";
import { isAllowedOrigin, verifyAdminSessionEdge } from "../src/lib/proxy-security.ts";

test("isAllowedOrigin blocks domain spoofing like localhost.attacker.com", () => {
  assert.equal(isAllowedOrigin("https://example.com", "example.com"), true);
  assert.equal(isAllowedOrigin("http://localhost:3000", "localhost:3000"), true);
  assert.equal(isAllowedOrigin("http://127.0.0.1:3000", "example.com"), true);
  assert.equal(isAllowedOrigin("https://localhost.attacker.com", "example.com"), false);
  assert.equal(isAllowedOrigin("https://127.0.0.1.attacker.com", "example.com"), false);
  assert.equal(isAllowedOrigin("not-a-url", "example.com"), false);
});

test("verifyAdminSessionEdge verifies real HMAC signature and rejects shape-valid fake tokens", async () => {
  process.env.ADMIN_PASSCODE = "super-secret-passcode";
  const validToken = createAdminSessionToken();
  assert.ok(validToken);
  assert.equal(await verifyAdminSessionEdge(validToken, "super-secret-passcode"), true);

  // Shape-valid token (<base36-ts>.<32-hex>.<64-hex>) with forged HMAC
  const fakeToken = `${Date.now().toString(36)}.${"a".repeat(32)}.${"b".repeat(64)}`;
  assert.equal(await verifyAdminSessionEdge(fakeToken, "super-secret-passcode"), false);
  assert.equal(await verifyAdminSessionEdge(validToken, "wrong-passcode"), false);
});
