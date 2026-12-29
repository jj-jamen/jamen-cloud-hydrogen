/** A field of hexagons that grows outwards from one point, as an SVG path to clip an element with. */

const SIZE = 26; // Distance between two cells, in CSS pixels.
const ROW = (SIZE * Math.sqrt(3)) / 2;
// A little too large, so that no gaps are left between finished cells.
const FULL = SIZE / Math.sqrt(3) + 0.6;
const EDGE = 130; // How far behind the front a cell is finished.

const CORNERS = Array.from({ length: 6 }, (_, corner) => {
  const turn = (corner * Math.PI) / 3;
  return [Math.sin(turn), -Math.cos(turn)] as const;
});

/**
 * `from` is where the cells start, `progress` runs from 0 (nothing shows) to 1 (all of it does).
 * All lengths are CSS pixels.
 */
export function hexagonPath(width: number, height: number, from: { x: number; y: number }, progress: number) {
  const farthest = Math.hypot(Math.max(from.x, width - from.x), Math.max(from.y, height - from.y));
  const front = progress * (farthest + EDGE + SIZE);
  let path = "";
  for (let row = 0; (row - 1) * ROW <= height; row++) {
    const y = row * ROW;
    for (let x = row % 2 ? SIZE / 2 : 0; x <= width + SIZE; x += SIZE) {
      const grown = Math.min(1, (front - Math.hypot(x - from.x, y - from.y)) / EDGE);
      if (grown <= 0) continue;
      const radius = FULL * grown;
      CORNERS.forEach(([cornerX, cornerY], corner) => {
        path += `${corner ? "L" : "M"}${(x + cornerX * radius).toFixed(1)} ${(y + cornerY * radius).toFixed(1)}`;
      });
      path += "Z";
    }
  }
  return path;
}
