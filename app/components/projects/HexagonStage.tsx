import { type RefObject, useEffect, useRef, useState } from "react";

import { playHexagons } from "~/lib/hexagon-play";
import { type StorePicture, storePicture } from "~/lib/store-picture";

const WIDTHS = [480, 720, 1080, 1600];
const PATIENCE = 2000; // Milliseconds to wait for a slow picture.

type HexagonStageProps = {
  pictures: readonly StorePicture[];
  current: number;
  /** The stage's width divided by its height. */
  shape?: number;
  /** Called when a picture starts to appear. */
  onShow?: (at: number) => void;
};

function useAlive(): RefObject<boolean> {
  const alive = useRef(false);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  return alive;
}

/**
 * The large picture on the colour, on wide screens. A new one grows over the last out of hexagons,
 * from the side the reader comes from. It repeats what the page shows, so the parent hides it from
 * screen readers and the keyboard.
 */
export function HexagonStage({ pictures, current, shape = 1.6, onShow }: HexagonStageProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const alive = useAlive();
  // React draws the first state. From then on the effect below moves the pictures.
  const [first] = useState(current);
  const stage = useRef({ wanted: first, shown: first, busy: false, stop: () => {} });
  // Only the pictures around the current one load, and those seen before.
  const [reached, setReached] = useState<ReadonlySet<number>>(() => new Set([current, current + 1]));
  const wanted = [current - 1, current, current + 1];
  if (wanted.some((at) => !reached.has(at))) setReached(new Set([...reached, ...wanted]));

  useEffect(() => {
    const now = stage.current;
    now.wanted = current;
    // One change at a time. If the reader moves on meanwhile, the latest picture comes next.
    const next = async () => {
      const frame = ref.current;
      if (!frame || now.busy || now.shown === now.wanted) return;
      now.busy = true;
      const images = Array.from(frame.querySelectorAll("img"));
      const still =
        window.matchMedia("(prefers-reduced-motion: reduce)").matches || !frame.offsetParent;
      let to = now.wanted;
      while (!still) {
        const loaded = images[to]?.decode().catch(() => {});
        await Promise.race([loaded, new Promise((resolve) => setTimeout(resolve, PATIENCE))]);
        if (to === now.wanted) break;
        to = now.wanted;
      }
      if (!alive.current) return;
      const over = images[to];
      const settle = () => {
        now.busy = false;
        images.forEach((image, at) => (image.dataset.place = at === to ? "shown" : ""));
        void next();
      };
      if (to === now.shown || !over) {
        now.busy = false;
        return;
      }
      const from = { x: 0, y: to > now.shown ? 1 : 0 };
      now.shown = to;
      onShow?.(to);
      over.dataset.place = "over";
      if (still) return settle();
      now.stop = playHexagons(over, from, { start: 0, end: 1, seconds: 0.7, done: settle });
    };
    void next();
  }, [alive, current, onShow]);

  useEffect(() => {
    const now = stage.current;
    return () => {
      now.stop();
      now.busy = false;
    };
  }, []);

  return (
    <span ref={ref} className="jj-stage" style={{ aspectRatio: shape }}>
      {pictures.map((picture, at) => {
        const { src, srcSet, ...rest } = storePicture(picture, "(min-width: 1080px) 45vw, 1px", WIDTHS);
        const fit = picture.width / picture.height / shape;
        return (
          <img
            key={at}
            {...rest}
            {...(reached.has(at) ? { src, srcSet } : {})}
            data-place={at === first ? "shown" : ""}
            data-whole={fit < 0.92 || fit > 1.08 || undefined}
          />
        );
      })}
    </span>
  );
}
