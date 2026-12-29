import assert from "node:assert/strict";
import test from "node:test";

import { HOME, HOME_LAND, LAND, MAP, PLACES } from "../app/content/world-map.ts";
import { unpackLand } from "../app/lib/unpack-land.ts";
import { gapToManila, timeIn } from "../app/lib/world-time.ts";

const january = new Date("2027-01-15T04:00:00Z");
const july = new Date("2027-07-15T04:00:00Z");

test("every land cell belongs to a known place, and home is in the Philippines", () => {
  const cells = unpackLand(LAND, MAP.columns * MAP.rows);
  assert.equal(cells.length, MAP.columns * MAP.rows);
  assert.ok(cells.every((place) => place >= -1 && place < PLACES.length));
  assert.equal(PLACES[HOME.place]?.[1], "Philippines");
  const islands = unpackLand(HOME_LAND, HOME.columns * HOME.rows).filter((place) => place >= 0);
  assert.ok(islands.length > 150);
  assert.ok(islands.every((place) => place === HOME.place));
});

test("every place has a time zone the browser understands", () => {
  for (const [city, country, zone] of PLACES) {
    assert.match(timeIn(zone, january), /^\d{1,2}:\d{2}\s[AP]M$/, `${city}, ${country}`);
  }
});

test("the gap to Manila follows daylight saving and half hours", () => {
  assert.equal(timeIn("Asia/Manila", january), "12:00 PM");
  assert.equal(gapToManila("Asia/Manila", january), "same time as Manila");
  assert.equal(gapToManila("Australia/Sydney", january), "3 hours ahead of Manila");
  assert.equal(gapToManila("Australia/Sydney", july), "2 hours ahead of Manila");
  assert.equal(gapToManila("America/Los_Angeles", january), "16 hours behind Manila");
  assert.equal(gapToManila("Asia/Kolkata", january), "2 hours 30 min behind Manila");
  assert.equal(gapToManila("Asia/Tokyo", january), "1 hour ahead of Manila");
});
