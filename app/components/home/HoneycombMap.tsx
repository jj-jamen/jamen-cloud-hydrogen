import { type CSSProperties, type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from "react";

import type { Engine } from "~/lib/honeycomb";
import { gapToManila, timeIn } from "~/lib/world-time";

type World = typeof import("~/content/world-map") & typeof import("~/lib/honeycomb");
type Spot = { place: number; x: number; y: number };

/**
 * The world as a honeycomb. Cells rise under the pointer, a press sends a wave across the map, and
 * the place under the pointer shows its local time. Arrow keys do the same from the keyboard.
 */
export function HoneycombMap() {
  const frameRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<Engine | null>(null);
  const keysRef = useRef<{ x: number; y: number } | null>(null);
  const [world, setWorld] = useState<World | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [spot, setSpot] = useState<Spot | null>(null);
  const [now, setNow] = useState<Date | null>(null);

  // The map's code and data load only when the visitor gets near it.
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    let gone = false;
    const nearby = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        nearby.disconnect();
        void Promise.all([import("~/content/world-map"), import("~/lib/honeycomb")]).then(([map, engine]) => {
          if (!gone) setWorld({ ...map, ...engine });
        });
      },
      { rootMargin: "800px" },
    );
    nearby.observe(frame);
    return () => {
      gone = true;
      nearby.disconnect();
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!world || !canvas) return;
    const inView = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        inView.disconnect();
        engineRef.current = world.startHoneycomb(canvas, () => setRevealed(true));
      },
      { threshold: 0.35 },
    );
    inView.observe(canvas);
    setNow(new Date());
    const clock = setInterval(() => setNow(new Date()), 5000);
    return () => {
      inView.disconnect();
      clearInterval(clock);
      engineRef.current?.destroy();
      engineRef.current = null;
    };
  }, [world]);

  const show = (x: number, y: number) => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.point(x, y);
    const place = engine.landNear(x, y);
    setSpot(place < 0 ? null : { place, x, y });
    setNow(new Date());
  };
  const hide = () => {
    keysRef.current = null;
    engineRef.current?.leave();
    setSpot(null);
  };
  const at = (event: PointerEvent<HTMLCanvasElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const scale = (world?.VIEW.width ?? 1) / box.width;
    return [(event.clientX - box.left) * scale, (event.clientY - box.top) * scale] as const;
  };

  const onKeyDown = (event: KeyboardEvent<HTMLCanvasElement>) => {
    if (!world) return;
    if (event.key === "Escape") return hide();
    const start = keysRef.current ?? world.centreOf(world.HOME_CELL);
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      engineRef.current?.ripple(start.x, start.y);
      return;
    }
    const move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (!move) return;
    event.preventDefault();
    const pace = world.MAP.pitch * 2;
    keysRef.current = {
      x: Math.min(world.VIEW.width, Math.max(0, start.x + (move[0] ?? 0) * pace)),
      y: Math.min(world.VIEW.height, Math.max(0, start.y + (move[1] ?? 0) * pace)),
    };
    show(keysRef.current.x, keysRef.current.y);
  };

  const place = spot && world ? world.PLACES[spot.place] : null;
  const home = world?.centreOf(world.HOME_CELL);
  const share = (value: number, of: number) => `${(value / of) * 100}%`;

  return (
    <div ref={frameRef} className="jj-map">
      <canvas
        ref={canvasRef}
        className="jj-map__canvas"
        tabIndex={0}
        role="application"
        aria-label="World map with Manila, the United States and Australia highlighted. Use the arrow keys to get the local time of a place."
        onPointerMove={(event) => show(...at(event))}
        onPointerDown={(event) => {
          show(...at(event));
          engineRef.current?.ripple(...at(event));
        }}
        onPointerLeave={(event) => {
          // A lifted finger also "leaves": keep what it chose until the next touch elsewhere.
          if (event.pointerType === "mouse") hide();
        }}
        onPointerCancel={hide}
        onKeyDown={onKeyDown}
        onBlur={hide}
      />
      {revealed && home && now && world ? (
        <p
          className="jj-map__home"
          style={
            {
              "--jj-home-left": share(home.x + world.MAP.pitch * 2, world.VIEW.width),
              top: share(home.y, world.VIEW.height),
            } as CSSProperties
          }
        >
          Manila
          <span>{timeIn("Asia/Manila", now)}</span>
        </p>
      ) : null}
      <div
        className="jj-map__tip"
        role="status"
        data-on={place ? "" : undefined}
        data-below={spot && spot.y < 95 ? "" : undefined}
        style={
          spot && world
            ? { left: `clamp(8.5rem, ${share(spot.x, world.VIEW.width)}, 100% - 8.5rem)`, top: share(spot.y, world.VIEW.height) }
            : undefined
        }
      >
        {place && now ? (
          <>
            <strong>
              {place[0]}, {place[1]}
            </strong>
            <span>
              {timeIn(place[2], now)}, {place[1] === "Philippines" ? "my time" : gapToManila(place[2], now)}
            </span>
          </>
        ) : null}
      </div>
    </div>
  );
}
