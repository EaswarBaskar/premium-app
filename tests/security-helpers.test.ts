import test from "node:test";
import assert from "node:assert/strict";
import { isSafeExternalUrl } from "../src/lib/sanitize.ts";
import { getClientIp } from "../src/lib/rate-limit.ts";
import { createAdminSessionToken, verifyAdminSessionToken } from "../src/lib/admin-token.ts";

test("isSafeExternalUrl allows public http(s) URLs and blocks loopback, link-local, and private IPs", () => {
  assert.equal(isSafeExternalUrl("https://images.unsplash.com/photo-1"), true);
  assert.equal(isSafeExternalUrl("http://127.0.0.1:3000/a.png"), false);
  assert.equal(isSafeExternalUrl("http://169.254.169.254/latest/meta-data"), false);
  assert.equal(isSafeExternalUrl("http://10.0.0.5/internal.png"), false);
  assert.equal(isSafeExternalUrl("http://172.16.0.1/internal.png"), false);
  assert.equal(isSafeExternalUrl("http://192.168.1.1/admin"), false);
  assert.equal(isSafeExternalUrl("http://localhost/secret"), false);
  assert.equal(isSafeExternalUrl("http://sub.localhost/secret"), false);
  assert.equal(isSafeExternalUrl("http://[::1]/secret"), false);
  assert.equal(isSafeExternalUrl("http://[fe80::1]/secret"), false);
  assert.equal(isSafeExternalUrl("ftp://example.com/file"), false);
});

test("getClientIp prefers trusted platform headers and validates IP format", () => {
  const req = new Request("https://example.com", {
    headers: {
      "x-forwarded-for": "spoofed-value, 203.0.113.5",
      "x-vercel-forwarded-for": "198.51.100.10",
    },
  });
  assert.equal(getClientIp(req), "198.51.100.10");

  const spoofedOnly = new Request("https://example.com", {
    headers: {
      "x-forwarded-for": "not-an-ip, 203.0.113.5",
    },
  });
  assert.equal(getClientIp(spoofedOnly), "203.0.113.5");
});

test("admin-auth creates and verifies signed tokens", () => {
  process.env.ADMIN_PASSCODE = "test-passcode-1234";
  const token = createAdminSessionToken();
  assert.ok(token);
  assert.equal(verifyAdminSessionToken(token), true);
  assert.equal(verifyAdminSessionToken(`${token}x`), false);
});
