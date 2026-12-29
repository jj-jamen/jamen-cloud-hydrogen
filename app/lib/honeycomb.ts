import { HOME_CELL, LAND, MAP, PLACES } from "~/content/world-map";

import { unpackLand } from "./unpack-land";

const { width: WIDTH, height: HEIGHT, pitch: PITCH, inset: INSET, columns: COLUMNS, rows: ROWS } = MAP;
const CELLS = COLUMNS * ROWS;
const ROW_HEIGHT = (PITCH * Math.sqrt(3)) / 2;
const SEA = -1;

/** Room above the map, in map units, for cells that rise in the far north. */
export const HEADROOM = 18;
export const VIEW = { width: WIDTH, height: HEIGHT + HEADROOM };

const HILL = 46; // How far around the pointer cells rise.
const PEAK = 13; // How high the cell under the pointer rises.
const WAVE_SPEED = 300; // Map units a second.
const LEVELS = 10; // Steps between a resting and a fully lit cell.

export function centreOf(cell: number) {
  const row = Math.floor(cell / COLUMNS);
  const column = cell % COLUMNS;
  return {
    x: INSET + PITCH / 2 + column * PITCH + (row % 2 ? PITCH / 2 : 0),
    y: HEADROOM + INSET + PITCH / 2 + row * ROW_HEIGHT,
  };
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

  const place = unpackLand(LAND, CELLS);
  const country = PLACES.map(([, name]) => name);
  const always = PLACES.map(([, name]) => name === "United States" || name === "Australia");
  const xs = new Float32Array(CELLS);
  const ys = new Float32Array(CELLS);
  const fromHome = new Float32Array(CELLS);
  const height = new Float32Array(CELLS);
  const glow = new Float32Array(CELLS);
  const home = centreOf(HOME_CELL);
  let farthest = 0;
  for (let cell = 0; cell < CELLS; cell++) {
    const { x, y } = centreOf(cell);
    xs[cell] = x;
    ys[cell] = y;
    fromHome[cell] = Math.hypot(x - home.x, y - home.y);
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
  let marker = "";
  let markerSide = "";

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
    marker = css(text);
    markerSide = css(mix(text, ground, 0.5));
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

  const draw = () => {
    pen.setTransform(scale, 0, 0, scale, 0, 0);
    pen.clearRect(0, 0, VIEW.width, VIEW.height);
    // The gap stays about one pixel, however large the map is drawn.
    const radius = PITCH / Math.sqrt(3) - Math.min(0.62, Math.max(0.3, 0.55 / scale));

    // Rows run from back to front, so a raised cell covers the one behind it.
    for (let row = 0; row < ROWS; row++) {
      const tops = new Map<string, number[]>();
      const first = row * COLUMNS;
      for (let cell = first; cell < first + COLUMNS; cell++) {
        const index = place[cell] ?? SEA;
        const shine = glow[cell] ?? 0;
        const x = xs[cell] ?? 0;
        const y = ys[cell] ?? 0;
        if (index === SEA) {
          if (shine < 0.06) continue;
          pen.beginPath();
          hexagon(x, y - (height[cell] ?? 0) * 0.35, radius - 0.3);
          pen.globalAlpha = Math.min(0.5, shine * 0.5);
          pen.strokeStyle = seaLine;
          pen.lineWidth = Math.max(0.5, 0.8 / scale);
          pen.stroke();
          pen.globalAlpha = 1;
          continue;
        }
        const appear = Math.min(1, Math.max(0, (revealed - (fromHome[cell] ?? 0)) / 26));
        if (!appear) continue;
        const colours = (always[index] ? lit : land)[Math.round(Math.min(1, shine) * LEVELS)];
        if (!colours) continue;
        const lift = height[cell] ?? 0;
        const size = radius * appear;
        if (lift > 0.25) {
          pen.fillStyle = colours.left;
          pen.beginPath();
          wall(x, y, size, lift, -1);
          pen.fill();
          pen.fillStyle = colours.right;
          pen.beginPath();
          wall(x, y, size, lift, 1);
          pen.fill();
        }
        const list = tops.get(colours.top) ?? [];
        list.push(x, y - lift, size);
        tops.set(colours.top, list);
      }
      for (const [colour, list] of tops) {
        pen.fillStyle = colour;
        pen.beginPath();
        for (let at = 0; at < list.length; at += 3) hexagon(list[at] ?? 0, list[at + 1] ?? 0, list[at + 2] ?? 0);
        pen.fill();
      }
      if (row === Math.floor(HOME_CELL / COLUMNS) + 1) drawHome();
    }
  };

  const drawHome = () => {
    const lift = 5 + (height[HOME_CELL] ?? 0);
    const size = PITCH * 1.05;
    pen.fillStyle = markerSide;
    pen.beginPath();
    wall(home.x, home.y, size, lift, -1);
    wall(home.x, home.y, size, lift, 1);
    pen.fill();
    pen.fillStyle = marker;
    pen.beginPath();
    hexagon(home.x, home.y - lift, size);
    pen.fill();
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
    for (let cell = 0; cell < CELLS; cell++) {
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
  if (!lessMotion.matches) waves.push({ x: home.x, y: home.y, age: 0, reach: 620, power: 1 });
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
