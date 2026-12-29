import { HOME, HOME_LAND, LAND, MAP, PLACES } from "~/content/world-map";

import { unpackLand } from "./unpack-land";

const { width: WIDTH, height: HEIGHT, pitch: PITCH, inset: INSET, columns: COLUMNS, rows: ROWS } = MAP;
const CELLS = COLUMNS * ROWS;
const ROW_HEIGHT = (PITCH * Math.sqrt(3)) / 2;
const HOME_ROW_HEIGHT = (HOME.pitch * Math.sqrt(3)) / 2;
const SEA = -1;

/** Room above the map, in map units, for cells that rise in the far north. */
export const HEADROOM = 18;
export const VIEW = { width: WIDTH, height: HEIGHT + HEADROOM };

const HILL = 46; // How far around the pointer cells rise.
const PEAK = 13; // How high the cell under the pointer rises.
const HOME_LIFT = 1.4; // The Philippines always stands a little higher than the rest.
const WAVE_SPEED = 300; // Map units a second.
const LEVELS = 10; // Steps between a resting and a fully lit cell.

/** Where Manila is, in the units the engine takes. */
export const MANILA = { x: HOME.manila.x, y: HOME.manila.y + HEADROOM };

function centreOf(cell: number) {
  const row = Math.floor(cell / COLUMNS);
  const column = cell % COLUMNS;
  return {
    x: INSET + PITCH / 2 + column * PITCH + (row % 2 ? PITCH / 2 : 0),
    y: HEADROOM + INSET + PITCH / 2 + row * ROW_HEIGHT,
  };
}

/** The Philippines' own, finer cells, from north to south. */
function homeCells() {
  const cells: { x: number; y: number }[] = [];
  unpackLand(HOME_LAND, HOME.columns * HOME.rows).forEach((place, cell) => {
    if (place === SEA) return;
    const row = Math.floor(cell / HOME.columns);
    cells.push({
      x: HOME.x + (cell % HOME.columns) * HOME.pitch + (row % 2 ? HOME.pitch / 2 : 0),
      y: HEADROOM + HOME.y + row * HOME_ROW_HEIGHT,
    });
  });
  return cells;
}

type Colour = [number, number, number];
type Wave = { x: number; y: number; age: number; reach: number; power: number };

export type Engine = {
  /** Cell nearest to a point given in map units, looking a little past the coast. */
  landNear: (x: number, y: number) => number;
  point: (x: number, y: number) => void;
  leave: () => void;
  ripple: (x: number, y: number) => void;
  destroy: () => void;
};

function toColour(value: string): Colour {
  const hex = value.trim().replace("#", "");
  return [0, 2, 4].map((at) => Number.parseInt(hex.slice(at, at + 2), 16)) as Colour;
}

const mix = (a: Colour, b: Colour, t: number): Colour =>
  a.map((value, at) => Math.round(value + ((b[at] ?? 0) - value) * t)) as Colour;
const css = (colour: Colour, alpha = 1) => `rgb(${colour.join(" ")} / ${alpha})`;

/**
 * Draws the world as a honeycomb whose cells can rise. Every cell has a height and a glow that
 * ease towards what the pointer and the waves ask for. Nothing runs while the map is at rest.
 */
export function startHoneycomb(canvas: HTMLCanvasElement, onRevealed: () => void): Engine | null {
  const context = canvas.getContext("2d");
  if (!context) return null;
  const pen = context;

  // The world's grid comes first, then the finer cells of the Philippines.
  const fine = homeCells();
  const total = CELLS + fine.length;
  const place = new Int16Array(total).fill(HOME.place);
  place.set(unpackLand(LAND, CELLS));
  const country = PLACES.map(([, name]) => name);
  const always = PLACES.map(([, name]) => name === "United States" || name === "Australia");
  const xs = new Float32Array(total);
  const ys = new Float32Array(total);
  const fromHome = new Float32Array(total);
  const height = new Float32Array(total);
  const glow = new Float32Array(total);
  let farthest = 0;
  for (let cell = 0; cell < total; cell++) {
    const { x, y } = fine[cell - CELLS] ?? centreOf(cell);
    xs[cell] = x;
    ys[cell] = y;
    fromHome[cell] = Math.hypot(x - MANILA.x, y - MANILA.y);
    if (place[cell] !== SEA) farthest = Math.max(farthest, fromHome[cell] ?? 0);
  }

  const lessMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let waves: Wave[] = [];
  let pointer: { x: number; y: number } | null = null;
  let hill = { x: 0, y: 0, power: 0 };
  let hovered = SEA;
  let revealed = lessMotion.matches ? Number.POSITIVE_INFINITY : 0;
  let told = false;
  let frame = 0;
  let last = 0;
  let onScreen = true;
  let scale = 1;

  let land: { top: string; left: string; right: string }[] = [];
  let lit: typeof land = [];
  let seaLine = "";
  let here: typeof land = [];

  const readColours = () => {
    const style = getComputedStyle(canvas);
    const read = (name: string) => toColour(style.getPropertyValue(name));
    const ground = read("--jj-bg");
    const rest = read("--jj-dot");
    const accent = read("--jj-accent");
    const text = read("--jj-text");
    const steps = (from: Colour, to: Colour) =>
      Array.from({ length: LEVELS + 1 }, (_, step) => {
        const top = mix(from, to, step / LEVELS);
        return { top: css(top), left: css(mix(top, ground, 0.42)), right: css(mix(top, ground, 0.64)) };
      });
    land = steps(rest, accent);
    lit = steps(mix(ground, accent, 0.78), mix(accent, text, 0.55));
    seaLine = css(accent);
    const home = read("--jj-here");
    here = steps(home, mix(home, text, 0.45));
  };

  const hexagon = (x: number, y: number, radius: number) => {
    const half = radius * 0.866;
    pen.moveTo(x, y - radius);
    pen.lineTo(x + half, y - radius / 2);
    pen.lineTo(x + half, y + radius / 2);
    pen.lineTo(x, y + radius);
    pen.lineTo(x - half, y + radius / 2);
    pen.lineTo(x - half, y - radius / 2);
    pen.closePath();
  };

  const wall = (x: number, y: number, radius: number, lift: number, side: -1 | 1) => {
    const edge = x + side * radius * 0.866;
    pen.moveTo(edge, y + radius / 2 - lift);
    pen.lineTo(x, y + radius - lift);
    pen.lineTo(x, y + radius);
    pen.lineTo(edge, y + radius / 2);
    pen.closePath();
  };

  // The gap stays about one pixel, however large the map is drawn, but never eats up the cell.
  const radiusOf = (pitch: number) =>
    pitch / Math.sqrt(3) - Math.min(pitch * 0.1, Math.max(pitch * 0.06, 0.55 / scale));

  /** The sea is empty until a wave or the pointer passes: then its cells show as faint outlines. */
  const drawSea = () => {
    const radius = radiusOf(PITCH) - 0.3;
    pen.strokeStyle = seaLine;
    pen.lineWidth = Math.max(0.5, 0.8 / scale);
    // Short paths draw much faster than one long one: a new path for every run of equal cells.
    let level = 0;
    for (let cell = 0; cell < CELLS; cell++) {
      const shine = place[cell] === SEA ? (glow[cell] ?? 0) : 0;
      const now = shine < 0.06 ? 0 : Math.max(1, Math.round(Math.min(1, shine) * LEVELS));
      if (now !== level || cell % COLUMNS === 0) {
        if (level) pen.stroke();
        level = now;
        if (level) {
          pen.globalAlpha = (level / LEVELS) * 0.5;
          pen.beginPath();
        }
      }
      if (level) hexagon(xs[cell] ?? 0, (ys[cell] ?? 0) - (height[cell] ?? 0) * 0.35, radius);
    }
    if (level) pen.stroke();
    pen.globalAlpha = 1;
  };

  /** One row of land, cells of the same colour together: first the walls, then the tops. */
  const drawRow = (from: number, to: number, pitch: number) => {
    const radius = radiusOf(pitch);
    const groups = new Map<(typeof land)[number], number[]>();
    for (let cell = from; cell < to; cell++) {
      const index = place[cell] ?? SEA;
      if (index === SEA) continue;
      const appear = Math.min(1, Math.max(0, (revealed - (fromHome[cell] ?? 0)) / 26));
      if (!appear) continue;
      const shades = index === HOME.place ? here : always[index] ? lit : land;
      const colours = shades[Math.round(Math.min(1, glow[cell] ?? 0) * LEVELS)];
      if (!colours) continue;
      const list = groups.get(colours) ?? [];
      list.push(xs[cell] ?? 0, ys[cell] ?? 0, radius * appear, height[cell] ?? 0);
      groups.set(colours, list);
    }
    for (const [colours, list] of groups) {
      for (const side of [-1, 1] as const) {
        pen.fillStyle = side < 0 ? colours.left : colours.right;
        pen.beginPath();
        for (let at = 0; at < list.length; at += 4) {
          const lift = list[at + 3] ?? 0;
          if (lift > 0.25) wall(list[at] ?? 0, list[at + 1] ?? 0, list[at + 2] ?? 0, lift, side);
        }
        pen.fill();
      }
    }
    for (const [colours, list] of groups) {
      pen.fillStyle = colours.top;
      pen.beginPath();
      for (let at = 0; at < list.length; at += 4)
        hexagon(list[at] ?? 0, (list[at + 1] ?? 0) - (list[at + 3] ?? 0), list[at + 2] ?? 0);
      pen.fill();
    }
  };

  const draw = () => {
    pen.setTransform(scale, 0, 0, scale, 0, 0);
    pen.clearRect(0, 0, VIEW.width, VIEW.height);
    drawSea();

    // Rows run from back to front, so a raised cell covers the one behind it.
    let next = CELLS;
    for (let row = 0; row < ROWS; row++) {
      const first = row * COLUMNS;
      const front = ys[first] ?? 0;
      while (next < total && (ys[next] ?? 0) < front) {
        let end = next + 1;
        while (end < total && ys[end] === ys[next]) end++;
        drawRow(next, end, HOME.pitch);
        next = end;
      }
      drawRow(first, first + COLUMNS, PITCH);
    }
  };

  /** Moves everything on by the given seconds. Returns whether anything is still moving. */
  const step = (seconds: number) => {
    const still = lessMotion.matches;
    let busy = false;

    if (revealed < farthest + 30) {
      revealed = still ? Number.POSITIVE_INFINITY : revealed + seconds * WAVE_SPEED * 1.25;
      busy = true;
    } else if (!told) {
      told = true;
      onRevealed();
    }

    for (const wave of waves) wave.age += seconds;
    waves = waves.filter((wave) => wave.age * WAVE_SPEED < wave.reach);
    if (waves.length) busy = true;

    if (pointer) {
      const follow = still || hill.power < 0.02 ? 1 : 1 - Math.exp(-seconds * 16);
      hill.x += (pointer.x - hill.x) * follow;
      hill.y += (pointer.y - hill.y) * follow;
      if (Math.hypot(pointer.x - hill.x, pointer.y - hill.y) > 0.1) busy = true;
    }
    const wanted = pointer ? 1 : 0;
    hill.power += (wanted - hill.power) * (still ? 1 : 1 - Math.exp(-seconds * 9));
    if (Math.abs(wanted - hill.power) > 0.005) busy = true;
    else hill.power = wanted;

    const up = still ? 1 : 1 - Math.exp(-seconds * 18);
    const down = still ? 1 : 1 - Math.exp(-seconds * 5);
    const name = hovered === SEA ? null : country[hovered];
    for (let cell = 0; cell < total; cell++) {
      const x = xs[cell] ?? 0;
      const y = ys[cell] ?? 0;
      const index = place[cell] ?? SEA;
      let rise = 0;
      let shine = 0;

      if (hill.power > 0.01) {
        const dx = x - hill.x;
        const dy = y - hill.y;
        const near = 1 - (dx * dx + dy * dy) / (HILL * HILL);
        if (near > 0) {
          const curve = near * near * hill.power;
          rise = PEAK * curve;
          shine = 0.75 * curve;
        }
      }
      if (name && index !== SEA && country[index] === name) {
        rise += 3;
        shine = Math.max(shine, index === hovered ? 0.95 : 0.5);
      }
      for (const wave of waves) {
        const front = Math.hypot(x - wave.x, y - wave.y) - wave.age * WAVE_SPEED;
        if (front > 12 || front < -44) continue;
        const fade = 1 - (wave.age * WAVE_SPEED) / wave.reach;
        const crest = Math.exp(-(front * front) / (front > 0 ? 40 : 320)) * fade * wave.power;
        rise = Math.max(rise, 9 * crest);
        shine = Math.max(shine, crest);
      }
      if (still) rise = 0;
      // Its cells are tiny: tall columns would hide the shape of the islands.
      if (index === HOME.place) rise = HOME_LIFT + rise * 0.12;

      const nowHigh = height[cell] ?? 0;
      const nowLit = glow[cell] ?? 0;
      const high = nowHigh + (rise - nowHigh) * (rise > nowHigh ? up : down);
      const bright = nowLit + (shine - nowLit) * (shine > nowLit ? up : down);
      const moving = Math.abs(rise - high) > 0.05 || Math.abs(shine - bright) > 0.01;
      height[cell] = moving ? high : rise;
      glow[cell] = moving ? bright : shine;
      if (moving) busy = true;
    }
    return busy;
  };

  const tick = (now: number) => {
    frame = 0;
    const busy = step(Math.min(now - last, 50) / 1000);
    last = now;
    draw();
    if (busy) frame = requestAnimationFrame(tick);
  };
  const wake = () => {
    if (frame || !onScreen || document.hidden) return;
    last = performance.now() - 16;
    frame = requestAnimationFrame(tick);
  };

  const resizer = new ResizeObserver(() => {
    const density = Math.min(window.devicePixelRatio || 1, 2.5);
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * density));
    canvas.height = Math.max(1, Math.round(canvas.clientHeight * density));
    scale = canvas.width / VIEW.width;
    draw();
  });
  const watcher = new IntersectionObserver(([entry]) => {
    onScreen = entry?.isIntersecting ?? true;
    if (onScreen) wake();
    else {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  });
  const recolour = () => {
    readColours();
    draw();
  };
  const themes = new MutationObserver(recolour);
  const device = window.matchMedia("(prefers-color-scheme: light)");

  readColours();
  resizer.observe(canvas);
  watcher.observe(canvas);
  themes.observe(document.documentElement, { attributeFilter: ["data-theme"] });
  device.addEventListener("change", recolour);
  document.addEventListener("visibilitychange", wake);
  if (!lessMotion.matches) waves.push({ ...MANILA, age: 0, reach: 620, power: 1 });
  wake();

  const landNear = (x: number, y: number) => {
    const row = Math.round((y - HEADROOM - INSET - PITCH / 2) / ROW_HEIGHT);
    let best = SEA;
    let nearest = PITCH * 1.7;
    for (let r = Math.max(0, row - 2); r <= Math.min(ROWS - 1, row + 2); r++) {
      const column = Math.round((x - INSET - PITCH / 2 - (r % 2 ? PITCH / 2 : 0)) / PITCH);
      for (let c = Math.max(0, column - 2); c <= Math.min(COLUMNS - 1, column + 2); c++) {
        const cell = r * COLUMNS + c;
        const distance = Math.hypot((xs[cell] ?? 0) - x, (ys[cell] ?? 0) - y);
        if (place[cell] !== SEA && distance < nearest) {
          nearest = distance;
          best = cell;
        }
      }
    }
    for (let cell = CELLS; cell < total; cell++) {
      const distance = Math.hypot((xs[cell] ?? 0) - x, (ys[cell] ?? 0) - y);
      if (distance < nearest) {
        nearest = distance;
        best = cell;
      }
    }
    return best;
  };

  return {
    landNear: (x, y) => {
      const cell = landNear(x, y);
      return cell === SEA ? SEA : (place[cell] ?? SEA);
    },
    point: (x, y) => {
      if (!pointer && hill.power < 0.02) hill = { x, y, power: hill.power };
      pointer = { x, y };
      const cell = landNear(x, y);
      hovered = cell === SEA ? SEA : (place[cell] ?? SEA);
      wake();
    },
    leave: () => {
      pointer = null;
      hovered = SEA;
      wake();
    },
    ripple: (x, y) => {
      if (lessMotion.matches) return;
      waves = [...waves.slice(-3), { x, y, age: 0, reach: 420, power: 1 }];
      wake();
    },
    destroy: () => {
      cancelAnimationFrame(frame);
      resizer.disconnect();
      watcher.disconnect();
      themes.disconnect();
      device.removeEventListener("change", recolour);
      document.removeEventListener("visibilitychange", wake);
    },
  };
}
