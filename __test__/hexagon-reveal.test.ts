import assert from "node:assert/strict";
import { test } from "node:test";

import { hexagonPath } from "../app/lib/hexagon-reveal.ts";

const cells = (path: string) => path.split("M").length - 1;

test("the hexagons start from nothing and grow outwards", () => {
  const from = { x: 20, y: 30 };
  assert.equal(hexagonPath(300, 200, from, 0), "");
  const early = cells(hexagonPath(300, 200, from, 0.3));
  const late = cells(hexagonPath(300, 200, from, 0.7));
  assert.ok(early > 0 && early < late);
});

test("at the end every cell has its full size, up to the farthest corner", () => {
  const path = hexagonPath(300, 200, { x: 0, y: 0 }, 1);
  const heights = path.split("M").slice(1).map((cell) => {
    const ys = [...cell.matchAll(/-?[\d.]+ (-?[\d.]+)/g)].map((match) => Number(match[1]));
    return Math.max(...ys) - Math.min(...ys);
  });
  assert.ok(Math.max(...heights) - Math.min(...heights) < 0.3);
  assert.ok(cells(path) >= 12 * 9);
});
