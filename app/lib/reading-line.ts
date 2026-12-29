/** Which item of a list someone is reading, from how far they have scrolled. */

type Scroll = {
  /** How far the page is scrolled. */
  scrolled: number;
  /** The height of the window. */
  view: number;
  /** Where each item starts, and where the last one ends, from the top of the page. */
  edges: readonly number[];
};

/**
 * An invisible line crosses the window at its middle. For a list that starts higher than that, it
 * begins at the first item and moves to the middle while the list passes, so that every item gets
 * its turn on a screen of any height. Returns -1 while the line is above the list.
 */
export function itemAtLine({ scrolled, view, edges }: Scroll) {
  const middle = view / 2;
  const first = Math.min(edges[0] ?? 0, middle);
  const journey = Math.max(1, (edges.at(-1) ?? 0) - middle);
  const at = Math.max(0, scrolled);
  const line = at + first + (middle - first) * Math.min(1, at / journey);
  let item = -1;
  // Half a pixel of slack: browsers round the places of items.
  while (item + 1 < edges.length - 1 && (edges[item + 1] ?? 0) <= line + 0.5) item++;
  return item;
}
