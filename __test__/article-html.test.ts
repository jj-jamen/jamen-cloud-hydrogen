import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { extname } from "node:path";
import test from "node:test";

// Resolve the app's extensionless sibling imports, as Vite does.
registerHooks({
  resolve(specifier, context, nextResolve) {
    const sibling = specifier.startsWith("./") && !extname(specifier);
    return nextResolve(sibling && context.parentURL?.includes("/app/") ? `${specifier}.ts` : specifier, context);
  },
});
const { articleHtml, readingMinutes } = await import("../app/lib/article-html.ts");

const text = (html: string) => html.replace(/<[^>]*>/g, "");

test("code gains colour and keeps its text", () => {
  const code = `<pre><code class="language-liquid">{% if a &gt; 1 %}\n  &lt;p class="x"&gt;&amp;amp;&lt;/p&gt;\n{% endif %}</code></pre>`;
  const out = articleHtml(code);
  assert.match(out, /<span class="jj-token-string">"x"<\/span>/);
  assert.equal(text(out), text(code));
});

test("code in a language without colours and inline code stay as they are", () => {
  const html = `<p><code>a &lt; b</code></p><pre><code class="language-bash">curl https://x.y # go</code></pre>`;
  assert.equal(articleHtml(html), html);
});

test("the store's pictures get sizes, and others stay as they are", () => {
  const out = articleHtml(`<img src="https://cdn.shopify.com/a.jpg?v=1" alt="A"><img src="https://x.y/b.jpg">`);
  assert.match(out, /src="https:\/\/cdn\.shopify\.com\/a\.jpg\?v=1&amp;width=720"/);
  assert.match(out, /a\.jpg\?v=1&amp;width=1440 1440w/);
  assert.match(out, /alt="A"><img src="https:\/\/x\.y\/b\.jpg">$/);
});

test("reading time rounds up from 200 words a minute", () => {
  assert.equal(readingMinutes("<p>One two</p>"), 1);
  assert.equal(readingMinutes(`<p>${"word ".repeat(200)}</p>`), 1);
  assert.equal(readingMinutes(`<p>${"word ".repeat(201)}</p>`), 2);
});
