import assert from "node:assert/strict";
import test from "node:test";

import { isNextDue } from "../app/lib/next-article.ts";

const start = { read: 0.1, left: 9000, view: 900, speed: 0 };

test("the next article waits while the end is far away", () => {
  assert.equal(isNextDue(start), false);
  assert.equal(isNextDue({ ...start, read: 0.69 }), false);
});

test("it is due at 70% of a long article", () => {
  assert.equal(isNextDue({ ...start, read: 0.7 }), true);
});

test("it is due two screens before the end of a short one", () => {
  assert.equal(isNextDue({ ...start, read: 0.3, left: 1801 }), false);
  assert.equal(isNextDue({ ...start, read: 0.3, left: 1800 }), true);
});

test("it is due earlier for someone who scrolls fast", () => {
  assert.equal(isNextDue({ ...start, read: 0.3, left: 4000, speed: 2000 }), false);
  assert.equal(isNextDue({ ...start, read: 0.3, left: 4000, speed: 3000 }), true);
});
