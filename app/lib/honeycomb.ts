import { HOME, LAND, MAP, PLACES } from "~/content/world-map";

import { unpackLand } from "./unpack-land";

const { width: WIDTH, height: HEIGHT, pitch: PITCH, columns: COLUMNS, rows: ROWS } = MAP;
const CELLS = COLUMNS * ROWS;
const ROW_HEIGHT = (PITCH * Math.sqrt(3)) / 2;
const RADIUS = (PITCH / Math.sqrt(3)) * 0.86; // Leaves the gap between two cells.
const SEA = -1;

/** Room above the map, in map units, for cells that rise in the far north. */
export const HEADROOM = 18;
export const VIEW = { width: WIDTH, height: HEIGHT + HEADROOM };

/** Where Manila is, in the units the engine takes. */
export const MANILA = { x: HOME.manila.x, y: HOME.manila.y + HEADROOM };

const HILL = 46; // How far around the pointer cells rise.
const PEAK = 9; // How high the cell under the pointer rises.
const WAVE_SPEED = 300; // Map units a second.
const TALLEST = 16; // The height that a full byte stands for in the textures.

// Heights change slowly from cell to cell, so they are worked out on a coarse grid of points and
// the graphics card reads every cell's height from between them.
const STEP = 5;
const FIELD_COLUMNS = Math.ceil(VIEW.width / STEP) + 1;
const FIELD_ROWS = Math.ceil(VIEW.height / STEP) + 1;
const POINTS = FIELD_COLUMNS * FIELD_ROWS;

type Wave = { x: number; y: number; age: number; reach: number; power: number };

export type Engine = {
  /** The place nearest to a point given in map units, looking a little past the coast, or -1. */
  landNear: (x: number, y: number) => number;
  point: (x: number, y: number) => void;
  leave: () => void;
  ripple: (x: number, y: number) => void;
  destroy: () => void;
};

const country = PLACES.map(([, name]) => name);
/** 0 for most of the world, 1 for the countries that stay lit, 2 for the Philippines. */
const kindOf = (place: number) =>
  place === HOME.place ? 2 : country[place] === "United States" || country[place] === "Australia" ? 1 : 0;

function centreOf(cell: number) {
  const row = Math.floor(cell / COLUMNS);
  return {
    x: MAP.x + (cell % COLUMNS) * PITCH + (row % 2 ? PITCH / 2 : 0),
    y: HEADROOM + MAP.y + row * ROW_HEIGHT,
  };
}

function readColours(canvas: HTMLCanvasElement) {
  const style = getComputedStyle(canvas);
  const read = (name: string) => {
    const hex = style.getPropertyValue(name).trim().replace("#", "");
    return [0, 2, 4].map((at) => Number.parseInt(hex.slice(at, at + 2), 16) / 255);
  };
  return {
    uGround: read("--jj-bg"),
    uRest: read("--jj-dot"),
    uAccent: read("--jj-accent"),
    uText: read("--jj-text"),
    uHere: read("--jj-here"),
  };
}

// One hexagon a cell: two walls that show when it is raised, then its top. Cells are drawn from
// back to front, so a raised cell covers the ones behind it.
const VERTEX = `#version 300 es
precision highp float;
in vec2 aCell;
in float aPlace;
in float aKind;
uniform vec2 uView;
uniform vec2 uManila;
uniform float uRevealed;
uniform float uRadius;
uniform sampler2D uField;
uniform sampler2D uPlaces;
uniform vec3 uGround, uRest, uAccent, uText, uHere;
out vec4 vColour;

const vec2 CORNER[6] = vec2[6](
  vec2(0.0, -1.0), vec2(0.866, -0.5), vec2(0.866, 0.5), vec2(0.0, 1.0), vec2(-0.866, 0.5), vec2(-0.866, -0.5)
);
const int TOP[12] = int[12](0, 1, 5, 1, 2, 5, 2, 4, 5, 2, 3, 4);
const int WALL[6] = int[6](0, 1, 2, 1, 3, 2);

void main() {
  vec2 field = textureLod(uField, (aCell / ${STEP.toFixed(1)} + 0.5) / vec2(${FIELD_COLUMNS}.0, ${FIELD_ROWS}.0), 0.0).rg;
  bool sea = aPlace < 0.0;
  vec2 own = sea ? vec2(0.0) : texelFetch(uPlaces, ivec2(int(aPlace), 0), 0).rg;
  // The islands of the Philippines are tiny: tall columns would hide their shape.
  float lift = (field.r * (aKind > 1.5 ? 0.2 : 1.0) + own.r) * ${TALLEST.toFixed(1)};
  float shine = clamp(max(field.g, own.g), 0.0, 1.0);

  if (sea) {
    // The sea is empty until a wave or the pointer passes.
    vec2 at = aCell + CORNER[TOP[gl_VertexID - 12]] * uRadius * 0.8 - vec2(0.0, lift * 0.35);
    gl_Position = vec4(at / uView * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, shine < 0.04 ? 0.0 : 1.0);
    vColour = vec4(uAccent, 1.0) * shine * 0.34;
    return;
  }

  float size = uRadius * clamp((uRevealed - distance(aCell, uManila)) / 26.0, 0.0, 1.0);
  vec3 from = aKind > 1.5 ? uHere : aKind > 0.5 ? mix(uGround, uAccent, 0.78) : uRest;
  vec3 to = aKind > 1.5 ? mix(uHere, uText, 0.45) : aKind > 0.5 ? mix(uAccent, uText, 0.55) : uAccent;
  vec3 colour = mix(from, to, shine);
  vec2 at;
  if (gl_VertexID < 12) {
    bool left = gl_VertexID < 6;
    int corner = WALL[gl_VertexID % 6];
    // 0 and 1 are the wall's upper corners, 2 and 3 the lower ones.
    vec2 foot = corner % 2 == 0 ? vec2(left ? -0.866 : 0.866, 0.5) : vec2(0.0, 1.0);
    at = aCell + foot * size - vec2(0.0, corner < 2 ? lift : 0.0);
    colour = mix(colour, uGround, left ? 0.42 : 0.64);
  } else {
    at = aCell + CORNER[TOP[gl_VertexID - 12]] * size - vec2(0.0, lift);
  }
  gl_Position = vec4(at / uView * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
  vColour = vec4(colour, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision mediump float;
in vec4 vColour;
out vec4 colour;
void main() { colour = vColour; }`;

/** Prepares the graphics card and returns what draws a frame, or null when it cannot. */
function createPainter(gl: WebGL2RenderingContext, sea: Float32Array, land: Float32Array) {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  // Each cell is four numbers: x, y, place and kind.
  const layer = (cells: Float32Array) => {
    const array = gl.createVertexArray();
    gl.bindVertexArray(array);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, cells, gl.STATIC_DRAW);
    for (const [name, size, offset] of [["aCell", 2, 0], ["aPlace", 1, 8], ["aKind", 1, 12]] as const) {
      const at = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, size, gl.FLOAT, false, 16, offset);
      gl.vertexAttribDivisor(at, 1);
    }
    return { array, count: cells.length / 4 };
  };
  const seaLayer = layer(sea);
  const landLayer = layer(land);

  const texture = (unit: number, name: string, width: number, height: number, filter: number) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RG8, width, height);
    for (const key of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, key, filter);
    for (const key of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, key, gl.CLAMP_TO_EDGE);
    gl.uniform1i(gl.getUniformLocation(program, name), unit);
    return (values: Uint8Array) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, width, height, gl.RG, gl.UNSIGNED_BYTE, values);
    };
  };
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  const setField = texture(0, "uField", FIELD_COLUMNS, FIELD_ROWS, gl.LINEAR);
  const setPlaces = texture(1, "uPlaces", PLACES.length, 1, gl.NEAREST);

  gl.uniform2f(gl.getUniformLocation(program, "uView"), VIEW.width, VIEW.height);
  gl.uniform2f(gl.getUniformLocation(program, "uManila"), MANILA.x, MANILA.y);
  const radiusAt = gl.getUniformLocation(program, "uRadius");
  const revealedAt = gl.getUniformLocation(program, "uRevealed");
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  return {
    colours(colours: Record<string, number[]>) {
      for (const [name, value] of Object.entries(colours)) gl.uniform3fv(gl.getUniformLocation(program, name), value);
    },
    draw(field: Uint8Array, places: Uint8Array, revealed: number, seaMoves: boolean, radius: number) {
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      setField(field);
      setPlaces(places);
      gl.uniform1f(revealedAt, revealed);
      gl.uniform1f(radiusAt, radius);
      if (seaMoves) {
        gl.bindVertexArray(seaLayer.array);
        gl.drawArraysInstanced(gl.TRIANGLES, 12, 12, seaLayer.count);
      }
      gl.bindVertexArray(landLayer.array);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 24, landLayer.count);
    },
  };
}

/** The map at rest, for browsers without WebGL 2. */
function drawStill(canvas: HTMLCanvasElement, land: Float32Array) {
  const pen = canvas.getContext("2d");
  if (!pen) return;
  const colours = readColours(canvas);
  const scale = canvas.width / VIEW.width;
  pen.setTransform(scale, 0, 0, scale, 0, 0);
  pen.clearRect(0, 0, VIEW.width, VIEW.height);
  for (let at = 0; at < land.length; at += 4) {
    const kind = land[at + 3];
    const colour = kind === 2 ? colours.uHere : kind === 1 ? colours.uAccent : colours.uRest;
    pen.fillStyle = `rgb(${colour.map((value) => value * 255).join(" ")})`;
    pen.beginPath();
    for (let corner = 0; corner < 6; corner++) {
      const turn = (corner * Math.PI) / 3;
      pen.lineTo((land[at] ?? 0) + Math.sin(turn) * RADIUS, (land[at + 1] ?? 0) - Math.cos(turn) * RADIUS);
    }
    pen.fill();
  }
}

/**
 * Draws the world as an even honeycomb whose cells can rise. Heights and glows ease towards what
 * the pointer and the waves ask for. Nothing runs while the map is at rest.
 */
export function startHoneycomb(canvas: HTMLCanvasElement, onRevealed: () => void): Engine {
  const place = unpackLand(LAND, CELLS);
  const seaCells: number[] = [];
  const landCells: number[] = [];
  let farthest = 0;
  place.forEach((index, cell) => {
    const { x, y } = centreOf(cell);
    if (index === SEA) seaCells.push(x, y, SEA, 0);
    else {
      landCells.push(x, y, index, kindOf(index));
      farthest = Math.max(farthest, Math.hypot(x - MANILA.x, y - MANILA.y));
    }
  });
  const sea = new Float32Array(seaCells);
  const land = new Float32Array(landCells);

  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true });
  let painter = gl && createPainter(gl, sea, land);

  const lessMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let waves: Wave[] = [];
  let pointer: { x: number; y: number } | null = null;
  let hill = { x: 0, y: 0, power: 0 };
  let hovered = SEA;
  let revealed = 0;
  let told = false;
  let seaMoves = false;
  let radius = RADIUS;
  let frame = 0;
  let last = 0;
  let onScreen = true;

  // Height and glow, from 0 to 1, for every point of the coarse grid and for every place.
  const points = new Float32Array(POINTS * 2);
  const places = new Float32Array(PLACES.length * 2);
  const pointBytes = new Uint8Array(points.length);
  const placeBytes = new Uint8Array(places.length);

  const draw = () => {
    if (!painter) {
      if (!gl) drawStill(canvas, land);
      return;
    }
    points.forEach((value, at) => {
      pointBytes[at] = Math.min(255, value * 255 + 0.5);
    });
    places.forEach((value, at) => {
      placeBytes[at] = Math.min(255, value * 255 + 0.5);
    });
    painter.draw(pointBytes, placeBytes, Math.min(revealed, 1e6), seaMoves, radius);
  };

  /** Moves everything on by the given seconds. Returns whether anything is still moving. */
  const step = (seconds: number) => {
    const still = lessMotion.matches || !painter;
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
    const ease = (values: Float32Array, at: number, target: number) => {
      const now = values[at] ?? 0;
      if (now === target) return;
      const next = now + (target - now) * (target > now ? up : down);
      const moving = Math.abs(target - next) > 0.004;
      values[at] = moving ? next : target;
      if (moving) busy = true;
    };

    seaMoves = false;
    for (let point = 0; point < POINTS; point++) {
      const x = (point % FIELD_COLUMNS) * STEP;
      const y = Math.floor(point / FIELD_COLUMNS) * STEP;
      let rise = 0;
      let shine = 0;
      if (hill.power > 0.01) {
        const near = 1 - ((x - hill.x) ** 2 + (y - hill.y) ** 2) / (HILL * HILL);
        if (near > 0) {
          const curve = near * near * hill.power;
          rise = PEAK * curve;
          shine = 0.75 * curve;
        }
      }
      for (const wave of waves) {
        const front = Math.hypot(x - wave.x, y - wave.y) - wave.age * WAVE_SPEED;
        if (front > 14 || front < -44) continue;
        const fade = 1 - (wave.age * WAVE_SPEED) / wave.reach;
        const crest = Math.exp(-(front * front) / (front > 0 ? 60 : 320)) * fade * wave.power;
        rise = Math.max(rise, 7 * crest);
        shine = Math.max(shine, crest);
      }
      ease(points, point * 2, still ? 0 : rise / TALLEST);
      ease(points, point * 2 + 1, shine);
      if ((points[point * 2 + 1] ?? 0) > 0.03) seaMoves = true;
    }

    const name = hovered === SEA ? null : country[hovered];
    for (let index = 0; index < PLACES.length; index++) {
      const chosen = name !== null && country[index] === name;
      ease(places, index * 2, chosen && !still ? 2 / TALLEST : 0);
      ease(places, index * 2 + 1, chosen ? (index === hovered ? 0.95 : 0.5) : 0);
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
    // Such small cells need extra dots to look like hexagons, most of all on phones.
    const pixels = window.devicePixelRatio || 1;
    const density = Math.max(2, Math.min(pixels * 2, Math.max(pixels, 2000 / Math.max(1, canvas.clientWidth))));
    // Where a cell is hardly wider than one pixel, gaps would turn into stripes: close them.
    const cellWidth = (PITCH * canvas.clientWidth * pixels) / VIEW.width;
    const closed = Math.min(1, Math.max(0, (1.9 - cellWidth) / 0.5));
    radius = RADIUS * (1 + closed * 0.2);
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * density));
    canvas.height = Math.max(1, Math.round(canvas.clientHeight * density));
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
    painter?.colours(readColours(canvas));
    draw();
  };
  const themes = new MutationObserver(recolour);
  const device = window.matchMedia("(prefers-color-scheme: light)");
  const lost = (event: Event) => {
    event.preventDefault();
    painter = null;
  };
  const restored = () => {
    painter = gl && createPainter(gl, sea, land);
    recolour();
  };

  recolour();
  resizer.observe(canvas);
  watcher.observe(canvas);
  themes.observe(document.documentElement, { attributeFilter: ["data-theme"] });
  device.addEventListener("change", recolour);
  document.addEventListener("visibilitychange", wake);
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", restored);
  if (!lessMotion.matches) waves.push({ ...MANILA, age: 0, reach: 620, power: 1 });
  wake();

  const landNear = (x: number, y: number) => {
    const row = Math.round((y - HEADROOM - MAP.y) / ROW_HEIGHT);
    const around = 4;
    let best = SEA;
    let nearest = 7;
    for (let r = Math.max(0, row - around); r <= Math.min(ROWS - 1, row + around); r++) {
      const column = Math.round((x - MAP.x) / PITCH);
      for (let c = Math.max(0, column - around); c <= Math.min(COLUMNS - 1, column + around); c++) {
        const cell = r * COLUMNS + c;
        if (place[cell] === SEA) continue;
        const centre = centreOf(cell);
        const distance = Math.hypot(centre.x - x, centre.y - y);
        if (distance < nearest) {
          nearest = distance;
          best = place[cell] ?? SEA;
        }
      }
    }
    return best;
  };

  return {
    landNear,
    point: (x, y) => {
      if (!pointer && hill.power < 0.02) hill = { x, y, power: hill.power };
      pointer = { x, y };
      hovered = landNear(x, y);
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
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", restored);
    },
  };
}
