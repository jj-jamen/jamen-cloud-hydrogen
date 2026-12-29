import { useEffect, useRef } from "react";

const VERTEX = `attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }`;

const WAVES = 3;
const OPENING = 1.9; // Seconds.

// Slow bands of cold colour running from deep blue (bottom left) to frost (top right),
// broken up by fine horizontal lines. They arrive as large hexagons that break up into smaller
// ones. Under the pointer the colour turns into a honeycomb whose cells rise, like on the map.
const FRAGMENT = `
precision highp float;
uniform vec2 uSize;
uniform float uTime;
uniform float uLine;
uniform float uLoad;       // 0 to 1: how far the opening is
uniform float uDensity;    // canvas dots in a CSS pixel
uniform vec3 uPointer;     // place and strength
uniform vec3 uWaves[${WAVES}]; // place and radius; no wave when the radius is negative

float hash(vec2 p) { return fract(sin(dot(p, vec2(41.7, 289.3))) * 43758.5453); }

float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

float flow(vec2 p) { return noise(p) * 0.65 + noise(p * 2.1 + 7.3) * 0.25 + 0.05; }

vec3 ramp(float t) {
  vec3 c = vec3(0.09, 0.24, 0.48);
  c = mix(c, vec3(0.24, 0.50, 0.80), smoothstep(0.00, 0.24, t));
  c = mix(c, vec3(0.31, 0.75, 0.95), smoothstep(0.20, 0.42, t));
  c = mix(c, vec3(0.64, 0.93, 0.92), smoothstep(0.40, 0.60, t));
  c = mix(c, vec3(0.30, 0.79, 0.98), smoothstep(0.60, 0.74, t));
  c = mix(c, vec3(0.78, 0.80, 0.91), smoothstep(0.74, 0.92, t));
  c = mix(c, vec3(0.89, 0.92, 0.97), smoothstep(0.98, 1.20, t));
  return c;
}

vec2 hexCentre(vec2 at, float size) {
  vec2 grid = vec2(size, size * 1.7320508);
  vec2 a = floor(at / grid + 0.5) * grid;
  vec2 b = (floor(at / grid) + 0.5) * grid;
  return dot(at - a, at - a) < dot(at - b, at - b) ? a : b;
}

// Distance from the middle of a hexagon, equal along its whole edge.
float hexDistance(vec2 d) {
  d = abs(d);
  return max(d.x, d.x * 0.5 + d.y * 0.8660254);
}

/** How high a cell stands, from 0 to 1. */
float rise(vec2 cell) {
  vec2 d = (cell - uPointer.xy) / (150.0 * uDensity);
  float near = max(0.0, 1.0 - dot(d, d));
  float high = near * near * uPointer.z;
  for (int i = 0; i < ${WAVES}; i++) {
    if (uWaves[i].z < 0.0) continue;
    float front = (distance(cell, uWaves[i].xy) - uWaves[i].z) / (34.0 * uDensity);
    high = max(high, exp(-front * front) * max(0.0, 1.0 - uWaves[i].z / (900.0 * uDensity)));
  }
  return high;
}

vec3 shade(vec2 at, float lift) {
  vec2 uv = at / uSize;
  float row = floor(at.y / uLine);
  float jitter = hash(vec2(row, 3.0)) - 0.5;
  vec2 p = vec2(uv.x * min(uSize.x / uSize.y, 1.8) + jitter * 0.012, uv.y);

  vec2 warp = vec2(
    flow(p * 1.25 + vec2(uTime * 0.050, 1.7)),
    flow(p * 1.10 + vec2(9.2, -uTime * 0.038))
  );
  float t = uv.x * 0.70 + uv.y * 0.60 - 0.02 + (warp.x - 0.5) * 0.62 + (warp.y - 0.5) * 0.40 + jitter * 0.012;

  // Keep the darkest blue out from behind the heading, so the dark text stays readable.
  t = max(t, smoothstep(0.12, 0.34, uv.y) * 0.24);

  return ramp(t + lift * 0.16);
}

/** One step of the opening: smaller hexagons grow over the picture so far, from the bottom left. */
vec3 settle(vec3 before, vec2 at, float size, float start, bool last, vec3 smoothColor) {
  vec2 cell = hexCentre(at, size);
  float order = dot(clamp(cell / uSize, 0.0, 1.0), vec2(0.5)) * 0.34 + hash(floor(cell)) * 0.08;
  float grown = clamp((uLoad - start - order) / 0.16, 0.0, 1.0);
  if (hexDistance(at - cell) > size * 0.505 * grown) return before;
  return last ? smoothColor : shade(cell, 0.0);
}

void main() {
  vec2 at = gl_FragCoord.xy;
  vec3 color = shade(at, 0.0);

  if (uLoad < 1.0) {
    float size = max(uSize.x, uSize.y) * 0.24;
    vec3 opening = shade(hexCentre(at, size), 0.0);
    opening = settle(opening, at, size * 0.5, 0.02, false, color);
    opening = settle(opening, at, size * 0.25, 0.20, false, color);
    color = settle(opening, at, size * 0.125, 0.40, true, color);
  }

  // Raised cells, looked for from the front to the back.
  float size = 26.0 * uDensity;
  if (rise(at) > 0.004 || rise(at - vec2(0.0, size)) > 0.004) {
    for (int i = 3; i >= 0; i--) {
      vec2 cell = hexCentre(at - vec2(0.0, float(i) * size * 0.36), size);
      float high = rise(cell);
      if (high < 0.004) continue;
      float up = high * size * 0.95;
      float edge = size * (0.5 - 0.035 * min(1.0, high * 4.0));
      vec2 d = at - cell;
      if (hexDistance(d - vec2(0.0, up)) < edge) {
        color = mix(color, mix(shade(cell, high), vec3(0.93, 0.98, 1.0), high * 0.30), min(1.0, high * 5.0));
        break;
      }
      if (abs(d.x) < edge && d.y < up && hexDistance(d - vec2(0.0, clamp(d.y, 0.0, up))) < edge) {
        color = mix(color, shade(cell, 0.0) * (d.x < 0.0 ? 0.86 : 0.76), min(1.0, high * 2.2));
        break;
      }
    }
  }

  float row = floor(at.y / uLine);
  color *= 1.0 - 0.10 * step(0.5, fract(at.y / uLine)) * (0.35 + hash(vec2(row, 8.0)));
  gl_FragColor = vec4(color, 1.0);
}`;

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return shader;
}

/**
 * The moving colour behind the heading. It is decoration: until it starts, and in browsers
 * without WebGL, the CSS gradient on the parent shows instead. It draws one still frame for
 * people who ask for less motion, and stops while off screen or `paused`. The parent's pointer
 * raises cells, and a click on the colour sends a wave through them.
 */
export function HeroShader({ paused }: { paused: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pausedRef = useRef(paused);
  const wakeRef = useRef<() => void>(() => {});

  useEffect(() => {
    pausedRef.current = paused;
    wakeRef.current();
  }, [paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const gl = canvas?.getContext("webgl", { alpha: false, antialias: false });
    if (!canvas || !gl) return;

    const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
    const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
    const program = gl.createProgram();
    if (!vertex || !fragment || !program) return;
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, "p");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    const size = gl.getUniformLocation(program, "uSize");
    const time = gl.getUniformLocation(program, "uTime");
    const line = gl.getUniformLocation(program, "uLine");
    const lessMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const load = gl.getUniformLocation(program, "uLoad");
    const densityAt = gl.getUniformLocation(program, "uDensity");
    const pointerAt = gl.getUniformLocation(program, "uPointer");
    const wavesAt = gl.getUniformLocation(program, "uWaves");
    const area = canvas.parentElement ?? canvas;

    let frame = 0;
    let visible = false;
    let clock = 12;
    let last = 0;
    let drawn = 0;
    let density = 1;
    let opened = lessMotion.matches ? 1 : 0;
    // In CSS pixels from the bottom left of the canvas, as the shader counts.
    let target: { x: number; y: number } | null = null;
    const pointer = { x: 0, y: 0, power: 0 };
    let waves: { x: number; y: number; radius: number }[] = [];

    const draw = () => {
      gl.uniform1f(time, clock);
      gl.uniform1f(load, opened);
      gl.uniform3f(pointerAt, pointer.x * density, pointer.y * density, pointer.power);
      const list = new Float32Array(WAVES * 3).fill(-1);
      waves.forEach((wave, at) => list.set([wave.x * density, wave.y * density, wave.radius * density], at * 3));
      gl.uniform3fv(wavesAt, list);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const drifting = () => !pausedRef.current && !lessMotion.matches;
    const following = () =>
      target
        ? pointer.power < 0.995 || Math.hypot(target.x - pointer.x, target.y - pointer.y) > 0.3
        : pointer.power > 0;
    const reacting = () => opened < 1 || waves.length > 0 || following();
    const moving = () => visible && !document.hidden && (drifting() || reacting());
    const tick = (now: number) => {
      if (!moving()) {
        frame = 0;
        return;
      }
      frame = requestAnimationFrame(tick);
      // About 30 frames a second is enough for the slow drift alone.
      if (!reacting() && now - drawn < 32) return;
      const seconds = Math.min(now - last, 100) / 1000;
      last = drawn = now;
      if (drifting()) clock += seconds;
      opened = Math.min(1, opened + seconds / OPENING);
      waves = waves
        .map((wave) => ({ ...wave, radius: wave.radius + seconds * 620 }))
        .filter((wave) => wave.radius < 900);
      if (target) {
        const follow = pointer.power < 0.02 ? 1 : 1 - Math.exp(-seconds * 14);
        pointer.x += (target.x - pointer.x) * follow;
        pointer.y += (target.y - pointer.y) * follow;
      }
      pointer.power += ((target ? 1 : 0) - pointer.power) * (1 - Math.exp(-seconds * (target ? 8 : 5)));
      if (!target && pointer.power < 0.01) pointer.power = 0;
      draw();
    };
    const wake = () => {
      if (!frame && moving()) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };
    wakeRef.current = wake;

    const resizer = new ResizeObserver(() => {
      density = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.round(canvas.clientWidth * density));
      canvas.height = Math.max(1, Math.round(canvas.clientHeight * density));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(size, canvas.width, canvas.height);
      gl.uniform1f(densityAt, density);
      gl.uniform1f(line, Math.max(3, Math.round(3 * density)));
      draw();
      canvas.dataset.ready = "";
    });
    resizer.observe(canvas);

    const watcher = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? true;
      wake();
    });
    watcher.observe(canvas);

    const place = (event: MouseEvent) => {
      const box = canvas.getBoundingClientRect();
      return { x: event.clientX - box.left, y: box.bottom - event.clientY };
    };
    const onControl = (event: Event) => event.target instanceof Element && event.target.closest("a, button");
    const leave = () => {
      target = null;
      wake();
    };
    const follow = (event: PointerEvent) => {
      if (event.pointerType === "touch" || lessMotion.matches) return;
      target = onControl(event) ? null : place(event);
      wake();
    };
    const press = (event: MouseEvent) => {
      if (lessMotion.matches || onControl(event)) return;
      waves = [...waves.slice(1 - WAVES), { ...place(event), radius: 0 }];
      wake();
    };
    area.addEventListener("pointermove", follow);
    area.addEventListener("pointerleave", leave);
    area.addEventListener("click", press);
    document.addEventListener("visibilitychange", wake);
    lessMotion.addEventListener("change", wake);
    wake();

    return () => {
      cancelAnimationFrame(frame);
      resizer.disconnect();
      watcher.disconnect();
      area.removeEventListener("pointermove", follow);
      area.removeEventListener("pointerleave", leave);
      area.removeEventListener("click", press);
      document.removeEventListener("visibilitychange", wake);
      lessMotion.removeEventListener("change", wake);
      wakeRef.current = () => {};
    };
  }, []);

  return <canvas ref={canvasRef} className="jj-shader" aria-hidden="true" />;
}
