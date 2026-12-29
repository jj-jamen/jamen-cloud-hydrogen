import { useEffect, useRef } from "react";

const VERTEX = `attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }`;

// Slow bands of cold colour running from deep blue (bottom left) to frost (top right),
// broken up by fine horizontal lines.
const FRAGMENT = `
precision highp float;
uniform vec2 uSize;
uniform float uTime;
uniform float uLine;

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

void main() {
  vec2 uv = gl_FragCoord.xy / uSize;
  float row = floor(gl_FragCoord.y / uLine);
  float jitter = hash(vec2(row, 3.0)) - 0.5;
  vec2 p = vec2(uv.x * min(uSize.x / uSize.y, 1.8) + jitter * 0.012, uv.y);

  vec2 warp = vec2(
    flow(p * 1.25 + vec2(uTime * 0.050, 1.7)),
    flow(p * 1.10 + vec2(9.2, -uTime * 0.038))
  );
  float t = uv.x * 0.70 + uv.y * 0.60 - 0.02 + (warp.x - 0.5) * 0.62 + (warp.y - 0.5) * 0.40 + jitter * 0.012;

  // Keep the darkest blue out from behind the heading, so the dark text stays readable.
  t = max(t, smoothstep(0.12, 0.34, uv.y) * 0.24);

  vec3 color = ramp(t);
  color *= 1.0 - 0.10 * step(0.5, fract(gl_FragCoord.y / uLine)) * (0.35 + hash(vec2(row, 8.0)));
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
 * people who ask for less motion, and stops while off screen or `paused`.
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

    let frame = 0;
    let visible = true;
    let clock = 12;
    let last = 0;

    const draw = () => {
      gl.uniform1f(time, clock);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const moving = () => visible && !document.hidden && !pausedRef.current && !lessMotion.matches;
    const tick = (now: number) => {
      if (!moving()) {
        frame = 0;
        return;
      }
      // About 30 frames a second is enough for something this slow.
      if (now - last > 32) {
        clock += Math.min(now - last, 100) / 1000;
        last = now;
        draw();
      }
      frame = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (!frame && moving()) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };
    wakeRef.current = wake;

    const resizer = new ResizeObserver(() => {
      const density = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.round(canvas.clientWidth * density));
      canvas.height = Math.max(1, Math.round(canvas.clientHeight * density));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(size, canvas.width, canvas.height);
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
    document.addEventListener("visibilitychange", wake);
    lessMotion.addEventListener("change", wake);
    wake();

    return () => {
      cancelAnimationFrame(frame);
      resizer.disconnect();
      watcher.disconnect();
      document.removeEventListener("visibilitychange", wake);
      lessMotion.removeEventListener("change", wake);
      wakeRef.current = () => {};
    };
  }, []);

  return <canvas ref={canvasRef} className="jj-shader" aria-hidden="true" />;
}
