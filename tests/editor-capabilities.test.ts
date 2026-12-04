import test from "node:test";
import assert from "node:assert/strict";
import { getSupportedFields, getNextGuidedField } from "../src/components/editor/capabilities.ts";

test("classic layout only exposes names, datetime, and venue", () => {
  assert.deepEqual(getSupportedFields("classic"), ["names", "datetime", "venue"]);
  assert.deepEqual(getSupportedFields(undefined), ["names", "datetime", "venue"]);
});

test("royalScroll and cartoon omit photos", () => {
  assert.equal(getSupportedFields("royalScroll").includes("photos"), false);
  assert.equal(getSupportedFields("cartoon").includes("photos"), false);
  assert.equal(getSupportedFields("cinematic").includes("photos"), true);
});

test("all 11 layouts return normalized capabilities and unknown layouts fall back safely", () => {
  const fullLayouts = [
    "cinematic",
    "magazine",
    "watercolor",
    "kinetic",
    "glassmorphic",
    "polaroid",
    "botanical3d",
    "neonoir",
  ];
  for (const layout of fullLayouts) {
    assert.deepEqual(getSupportedFields(layout), [
      "names",
      "datetime",
      "venue",
      "message",
      "events",
      "photos",
    ]);
  }
  assert.deepEqual(getSupportedFields("Royal-Scroll"), [
    "names",
    "datetime",
    "venue",
    "message",
    "events",
  ]);
  assert.deepEqual(getSupportedFields("nonexistent-layout"), ["names", "datetime", "venue"]);
});

test("getNextGuidedField advances through supported fields and returns null when done", () => {
  const completed = new Set(["names"] as const);
  assert.equal(getNextGuidedField("classic", {}, new Set(completed)), "datetime");
  assert.equal(
    getNextGuidedField("classic", {}, new Set(["names", "datetime", "venue"])),
    null
  );
});

test("getNextGuidedField infers completion from filled values including birthday vs couple names", () => {
  assert.equal(
    getNextGuidedField("classic", { eventType: "Wedding", firstName: "Aarav" }, new Set()),
    "names"
  );
  assert.equal(
    getNextGuidedField(
      "classic",
      { eventType: "Wedding", firstName: "Aarav", secondName: "Meera" },
      new Set()
    ),
    "datetime"
  );
  assert.equal(
    getNextGuidedField(
      "classic",
      { eventType: "Birthday", firstName: "Aarav", date: "2026-12-20", time: "18:00" },
      new Set()
    ),
    "venue"
  );
  assert.equal(
    getNextGuidedField(
      "royalScroll",
      {
        eventType: "Wedding",
        firstName: "Aarav",
        secondName: "Meera",
        date: "2026-12-20",
        time: "18:00",
        venue: "Taj Palace",
        message: "Join us!",
        events: [{ name: "Sangeet", date: "2026-12-19", time: "19:00", venue: "Lawn" }],
      },
      new Set()
    ),
    null
  );
});
