import { highlight } from "./highlight";

// The highlighter knows these. Other code stays plain.
const COLOURED = new Set(["liquid", "graphql", "javascript", "json"]);
const PICTURE_WIDTHS = [480, 720, 1080, 1440];
const WORDS_A_MINUTE = 200;

const ENTITIES: Readonly<Record<string, string>> = { lt: "<", gt: ">", quot: '"', "#39": "'", amp: "&" };
const decode = (text: string) =>
  text.replace(/&(lt|gt|quot|#39|amp);/g, (whole, name: string) => ENTITIES[name] ?? whole);
const encode = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function colour(code: string) {
  const lines = highlight(decode(code)).map((line) =>
    line
      .map(({ text, kind }) =>
        kind ? `<span class="jj-token-${kind}">${encode(text)}</span>` : encode(text),
      )
      .join(""),
  );
  return lines.join("\n");
}

/** Gets an article from the admin ready for the page: coloured code, and pictures at fitting sizes. */
export function articleHtml(html: string) {
  return html
    .replace(
      /(<pre><code class="language-(\w+)">)([\s\S]*?)(<\/code><\/pre>)/g,
      (whole, start: string, language: string, code: string, end: string) =>
        COLOURED.has(language) ? start + colour(code) + end : whole,
    )
    .replace(/<img src="(https:\/\/cdn\.shopify\.com\/[^"]+)"/g, (_, url: string) => {
      const sized = (width: number) => `${url}${url.includes("?") ? "&amp;" : "?"}width=${width}`;
      const set = PICTURE_WIDTHS.map((width) => `${sized(width)} ${width}w`).join(", ");
      return `<img src="${sized(720)}" srcset="${set}" sizes="(min-width: 1080px) 38vw, 94vw"`;
    });
}

/** How long an article takes to read, as the live blog counts it. */
export function readingMinutes(html: string) {
  const words = html.replace(/<[^>]*>/g, " ").split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / WORDS_A_MINUTE));
}
