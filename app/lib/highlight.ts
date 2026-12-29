// A very small syntax highlighter for the home page's code samples. It runs on the server,
// so no highlighting library is sent to the browser.

export type Token = { text: string; kind?: "comment" | "string" | "tag" | "keyword" | "number" | "name" };

const PATTERN =
  /(?<comment>\{% #.*?%\}|^\s*#.*$|\/\/.*$)|(?<string>"[^"\n]*"|'[^'\n]*'|`[^`\n]*`)|(?<tag><\/?[a-z][\w-]*)|(?<keyword>\{%|%\}|\{\{|\}\}|\b(?:assign|for|in|endfor|unless|endunless|schema|endschema|class|extends|get|return|const|async|await|export|function|if|new|this|query)\b)|(?<number>\b\d+\b)|(?<name>\b[A-Za-z_$][\w$]*(?=\())/gm;

/** Splits code into lines of tokens. Joining every `text` gives the code back unchanged. */
export function highlight(code: string): Token[][] {
  return code.split("\n").map((line) => {
    const tokens: Token[] = [];
    let end = 0;
    for (const match of line.matchAll(PATTERN)) {
      if (match.index > end) tokens.push({ text: line.slice(end, match.index) });
      const kind = Object.entries(match.groups ?? {}).find(([, value]) => value !== undefined)?.[0];
      tokens.push({ text: match[0], kind: kind as Token["kind"] });
      end = match.index + match[0].length;
    }
    if (end < line.length) tokens.push({ text: line.slice(end) });
    return tokens;
  });
}
