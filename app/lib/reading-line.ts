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
 * An invisible line crosses the window. It starts at the first item and moves towards the middle
 * while the list passes, so that every item gets its turn on a screen of any height.
 */
export function itemAtLine({ scrolled, view, edges }: Scroll) {
  const first = edges[0] ?? 0;
  const end = edges.at(-1) ?? 0;
  const middle = view / 2;
  const journey = Math.max(1, end - middle);
  const passed = Math.min(1, Math.max(0, scrolled / journey));
  const line = scrolled + first + (middle - first) * passed;
  let item = 0;
  for (let next = 1; next < edges.length - 1; next++) {
    if ((edges[next] ?? 0) <= line) item = next;
  }
  return item;
}
