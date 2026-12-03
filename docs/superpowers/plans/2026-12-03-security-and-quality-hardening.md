# Security & Quality Hardening Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Resolve all Critical, Important, and Minor security, data-integrity, Next.js 16 deprecation, and code-quality findings identified in the project code review.

**Architecture:** Harden authentication, authorization, and input/URL validation at the shared library layer (`src/lib/`), migrate `middleware.ts` to Next.js 16 `proxy.ts` with real HMAC verification, enforce fail-closed ownership and plan entitlements across API routes, and back everything with a native `node --test` suite.

**Tech Stack:** Next.js 16.4.5 (App Router, Turbopack), React 19.2.8, TypeScript 5, Supabase (`@supabase/ssr`, `@supabase/supabase-js`), Node.js 24 (`node --test`).

## Global Constraints

- Follow `AGENTS.md`: Next.js 16 conventions apply (`proxy.ts` instead of deprecated `middleware.ts`).
- Preserve existing comments and docstrings unrelated to our changes.
- Use `npm.cmd` / `npx.cmd` in Windows PowerShell when running scripts.
- Verify every change with `node --test`, `npx.cmd tsc --noEmit`, `npm.cmd run lint`, and `npm.cmd run build`.

## Review Focus

- Unauthenticated requests to `POST /api/invitations` and `POST /api/uploads` when Supabase is configured must return `401` rather than creating `owner_id = null` records or uploading to R2.
- Authenticated non-owner requests to `GET /api/invitations/mine?slug=...`, `PATCH /api/invitations/[slug]`, `GET/PATCH/DELETE /api/rsvps`, and `POST /api/whatsapp/broadcast` must fail closed (`403`) even when `owner_id` is `null` or `"local-user"`.
- Non-admin requests attempting to set `plan: "signature" | "keepsake"` must be clamped or rejected (`403` / `"starter"`).
- Forged `traxva_admin_session` cookies matching `<ts>.<32-hex>.<64-hex>` shape with an invalid HMAC must be rejected (`401`) by `proxy.ts`.
- Private/loopback/link-local URLs passed to `isSafeExternalUrl` (e.g., `http://127.0.0.1`, `http://169.254.169.254`, `http://[::1]`, `http://10.0.0.1`) must be rejected before server-side fetch in `opengraph-image.tsx`.

---

### Task 1: Test Runner & Core Security Helpers (`rate-limit.ts`, `admin-auth.ts`, `sanitize.ts`)

**Files:**
- Modify: `package.json`
- Modify: `src/lib/rate-limit.ts`
- Modify: `src/lib/admin-auth.ts`
- Modify: `src/lib/sanitize.ts`
- Test: `tests/security-helpers.test.ts`

**Interfaces:**
- Produces:
  - `isSafeExternalUrl(rawUrl: string): boolean` in `src/lib/sanitize.ts`
  - `getClientIp(request: Request): string` in `src/lib/rate-limit.ts`
  - Cached PBKDF2 key in `src/lib/admin-auth.ts`

- [ ] **Step 1: Add `"test": "node --test tests/**/*.test.ts"` to `package.json` and write failing unit tests in `tests/security-helpers.test.ts`**

```ts
import test from "node:test";
import assert from "node:assert/strict";
import { isSafeExternalUrl } from "../src/lib/sanitize.ts";
import { getClientIp } from "../src/lib/rate-limit.ts";
import { createAdminSessionToken, verifyAdminSessionToken } from "../src/lib/admin-auth.ts";

test("isSafeExternalUrl blocks loopback, link-local, and private IPs", () => {
  assert.equal(isSafeExternalUrl("https://images.unsplash.com/photo-1"), true);
  assert.equal(isSafeExternalUrl("http://127.0.0.1:3000/a.png"), false);
  assert.equal(isSafeExternalUrl("http://169.254.169.254/latest/meta-data"), false);
  assert.equal(isSafeExternalUrl("http://10.0.0.5/internal.png"), false);
  assert.equal(isSafeExternalUrl("http://192.168.1.1/admin"), false);
  assert.equal(isSafeExternalUrl("http://localhost/secret"), false);
  assert.equal(isSafeExternalUrl("http://[::1]/secret"), false);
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
});

test("admin-auth creates and verifies signed tokens with cached key", () => {
  process.env.ADMIN_PASSCODE = "test-passcode-1234";
  const token = createAdminSessionToken();
  assert.ok(token);
  assert.equal(verifyAdminSessionToken(token), true);
  assert.equal(verifyAdminSessionToken(token + "x"), false);
});
```

- [ ] **Step 2: Run test to verify it fails**
  - Run: `node --test tests/security-helpers.test.ts`
  - Expected: FAIL (`isSafeExternalUrl` not exported, `getClientIp` returns `"spoofed-value"`).

- [ ] **Step 3: Implement `isSafeExternalUrl`, harden `getClientIp`, and cache derived key in `admin-auth.ts`**
  - In `src/lib/sanitize.ts`: export `isSafeExternalUrl(rawUrl: string): boolean` checking `http:`/`https:` protocol and rejecting `localhost`, `.local`, `.internal`, IPv4 private/loopback/link-local/CGNAT ranges, and IPv6 loopback/ULA/link-local.
  - In `src/lib/rate-limit.ts`: prefer `x-vercel-forwarded-for`, `cf-connecting-ip`, `x-real-ip`, then `x-forwarded-for` (rightmost valid IP), validating IPv4/IPv6 syntax before returning.
  - In `src/lib/admin-auth.ts`: cache `pbkdf2Sync` output in a module-level map keyed by `passcode`.

- [ ] **Step 4: Run tests to verify they pass**
  - Run: `node --test tests/security-helpers.test.ts`
  - Expected: PASS (all assertions green).

---

### Task 2: Migrate `middleware.ts` to `proxy.ts`, Harden Admin Verification, CORS/CSRF, and Add `global-error.tsx`

**Files:**
- Create: `proxy.ts` (replacing `middleware.ts`)
- Delete: `middleware.ts`
- Modify: `next.config.ts`
- Create: `src/app/global-error.tsx`
- Test: `tests/proxy-security.test.ts`

**Interfaces:**
- Produces:
  - `verifyAdminSessionEdge(token: string, passcode: string): Promise<boolean>` (Web Crypto HMAC-SHA256 verification usable in Edge/Node)
  - `isAllowedOrigin(origin: string, host: string): boolean`

- [ ] **Step 1: Write failing tests in `tests/proxy-security.test.ts`**
  - Test that `isAllowedOrigin("https://localhost.attacker.com", "example.com")` returns `false`, while `isAllowedOrigin("http://localhost:3000", "localhost:3000")` and `isAllowedOrigin("https://example.com", "example.com")` return `true`.
  - Test that `verifyAdminSessionEdge` accepts a real token from `createAdminSessionToken()` and rejects a shape-valid token with a fake HMAC (`"abcd.0000...0000.1111...1111"`).

- [ ] **Step 2: Run test to verify it fails**
  - Run: `node --test tests/proxy-security.test.ts`

- [ ] **Step 3: Create `proxy.ts` (migrating `middleware.ts`), update `next.config.ts`, and create `src/app/global-error.tsx`**
  - Move `middleware.ts` logic to `proxy.ts` with `export async function proxy(request: NextRequest)`.
  - Replace `hasAdminCredentials` with async `verifyAdminCredentials(request)` using Web Crypto PBKDF2 + HMAC-SHA256 verification and constant-time passcode comparison.
  - Fix CSRF check to use `originUrl.host === host` or exact `originUrl.hostname === "localhost" || originUrl.hostname === "127.0.0.1"`.
  - In `next.config.ts`: only emit `Access-Control-Allow-Origin` when `process.env.NEXT_PUBLIC_APP_URL` is defined (no `"*"` wildcard fallback).
  - Add `src/app/global-error.tsx` client error boundary.

- [ ] **Step 4: Run tests to verify they pass**
  - Run: `node --test tests/proxy-security.test.ts`
  - Expected: PASS.

---

### Task 3: Fail-Closed Ownership, Plan Entitlements & Authenticated Uploads

**Files:**
- Create: `src/lib/auth-guards.ts`
- Modify: `src/app/api/invitations/route.ts`
- Modify: `src/app/api/invitations/[slug]/route.ts`
- Modify: `src/app/api/invitations/mine/route.ts`
- Modify: `src/app/api/rsvps/route.ts`
- Modify: `src/app/api/whatsapp/broadcast/route.ts`
- Modify: `src/app/api/uploads/route.ts`
- Modify: `src/lib/media-storage.ts`
- Test: `tests/auth-guards.test.ts`

**Interfaces:**
- Produces:
  - `canAccessInvitation(ownerId: string | null | undefined, userId: string | null | undefined, isAdmin: boolean, isLocalMode: boolean): boolean`
  - `resolveAllowedPlan(requestedPlan: unknown, isAdmin: boolean): "starter" | "signature" | "keepsake"`

- [ ] **Step 1: Write failing tests in `tests/auth-guards.test.ts`**
  - `canAccessInvitation(null, "user-1", false, false)` -> `false` (fail closed when Supabase is configured)
  - `canAccessInvitation("local-user", "user-1", false, false)` -> `false`
  - `canAccessInvitation("user-1", "user-1", false, false)` -> `true`
  - `canAccessInvitation(null, null, true, false)` -> `true` (admin)
  - `resolveAllowedPlan("keepsake", false)` -> `"starter"`
  - `resolveAllowedPlan("keepsake", true)` -> `"keepsake"`

- [ ] **Step 2: Run test to verify it fails**
  - Run: `node --test tests/auth-guards.test.ts`

- [ ] **Step 3: Implement `src/lib/auth-guards.ts` and wire into API routes**
  - Require authenticated user in `POST /api/invitations` and `POST /api/uploads` when Supabase is configured; include `owner_id` in `coreKeys` in `invitations/route.ts`.
  - Use `canAccessInvitation` in `invitations/[slug]/route.ts`, `invitations/mine/route.ts`, `rsvps/route.ts`, and `whatsapp/broadcast/route.ts`.
  - Use `resolveAllowedPlan` in `POST /api/invitations` and `PATCH /api/invitations/[slug]`.
  - In `src/lib/media-storage.ts`, remove silent base64 `data:` URL fallback when R2/Supabase Storage fails—throw an explicit error.

- [ ] **Step 4: Run tests to verify they pass**
  - Run: `node --test tests/auth-guards.test.ts`
  - Expected: PASS.

---

### Task 4: Atomic View Increments, Explicit Error Handling & Supabase `adSettings`

**Files:**
- Modify: `supabase/schema.sql`
- Modify: `src/lib/local-store.ts`
- Modify: `src/app/api/invitations/[slug]/route.ts`
- Modify: `src/app/invite/[slug]/page.tsx`
- Modify: `src/app/api/invitations/route.ts`
- Modify: `src/app/api/rsvps/route.ts`
- Modify: `src/app/api/admin/overview/route.ts`

- [ ] **Step 1: Add `increment_invitation_views` RPC and `app_settings` table to `supabase/schema.sql`**
- [ ] **Step 2: Update view tracking in `invitations/[slug]/route.ts` and `invite/[slug]/page.tsx` to call the atomic RPC (with fallback to update if RPC not yet deployed)**
- [ ] **Step 3: Persist `adSettings` in Supabase `app_settings` in `admin/overview/route.ts` (falling back to `localStore` only when Supabase is not configured)**
- [ ] **Step 4: Replace silent `catch {}` error swallowing in `invitations/route.ts`, `invitations/[slug]/route.ts`, `rsvps/route.ts`, and `admin/overview/route.ts` with explicit `500` error responses when Supabase writes fail**
- [ ] **Step 5: Make `localStore.writeDb` atomic (`writeFileSync` to `.tmp` + `renameSync`)**

---

### Task 5: Minor Fixes & Full Verification

**Files:**
- Modify: `src/app/api/invitations/[slug]/rsvp/route.ts`
- Modify: `src/app/api/rsvps/route.ts`
- Modify: `src/app/invite/[slug]/opengraph-image.tsx`
- Modify: `src/app/api/whatsapp/broadcast/route.ts`
- Modify: `src/lib/supabase/auth-server.ts`
- Modify: `src/lib/supabase/browser.ts`
- Modify: `src/components/ui/button.tsx`

- [ ] **Step 1: Remove duplicate `isStarterPlan(invite.plan)` check in `rsvp/route.ts`**
- [ ] **Step 2: Add `.limit(500)` to unbounded admin invitation ID query in `rsvps/route.ts`**
- [ ] **Step 3: Validate `cover_photo_url` with `isSafeExternalUrl` and guard `new Date(...)` against `NaN` in `opengraph-image.tsx`**
- [ ] **Step 4: Use `process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin` in `whatsapp/broadcast/route.ts`**
- [ ] **Step 5: Replace silent placeholder Supabase credentials in `auth-server.ts` and `browser.ts` with explicit configuration check/error when called unconfigured**
- [ ] **Step 6: Update `src/components/ui/button.tsx` from `React.forwardRef` to React 19 direct `ref` prop**
- [ ] **Step 7: Run full verification suite:**
  - `node --test tests/*.test.ts`
  - `npx.cmd tsc --noEmit`
  - `npm.cmd run lint`
  - `npm.cmd run build`
