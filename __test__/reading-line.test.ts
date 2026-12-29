import assert from "node:assert/strict";
import { test } from "node:test";

import { itemAtLine } from "../app/lib/reading-line.ts";

const edges = [180, 420, 660, 900, 1140, 1380, 1620];

test("the first item is current before anyone scrolls, also on a tall screen", () => {
  for (const view of [500, 900, 1400]) assert.equal(itemAtLine({ scrolled: 0, view, edges }), 0);
});

test("every item gets its turn, in order", () => {
  for (const view of [500, 900, 1400]) {
    const seen: number[] = [];
    for (let scrolled = 0; scrolled <= edges[6]! - view / 2; scrolled += 4) {
      const item = itemAtLine({ scrolled, view, edges });
      if (seen.at(-1) !== item) seen.push(item);
    }
    assert.deepEqual(seen, [0, 1, 2, 3, 4, 5]);
  }
});

test("the last item stays current below the list", () => {
  assert.equal(itemAtLine({ scrolled: 5000, view: 900, edges }), 5);
});
