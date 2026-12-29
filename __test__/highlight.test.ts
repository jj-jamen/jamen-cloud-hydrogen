import assert from "node:assert/strict";
import test from "node:test";

import { CODE_TABS } from "../app/content/home.ts";
import { highlight } from "../app/lib/highlight.ts";

test("highlighting never changes the code on the home page", () => {
  for (const tab of CODE_TABS) {
    const lines = highlight(tab.code).map((line) => line.map(({ text }) => text).join(""));
    assert.equal(lines.join("\n"), tab.code, tab.file);
  }
});

test("strings, comments and keywords are told apart", () => {
  const [line] = highlight('const url = "https://x.dev"; // note');
  assert.deepEqual(
    line?.filter(({ kind }) => kind),
    [
      { text: "const", kind: "keyword" },
      { text: '"https://x.dev"', kind: "string" },
      { text: "// note", kind: "comment" },
    ],
  );
});
