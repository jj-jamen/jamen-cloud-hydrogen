import { hexagonPath } from "./hexagon-reveal";

type Point = { x: number; y: number };

export type HexagonRun = { start: number; end: number; seconds: number; delay?: number; done: () => void };

/** Clips an element with growing or shrinking hexagons. The function it returns stops it and tells how far it was. */
export function playHexagons(element: HTMLElement, from: Point, run: HexagonRun) {
  let frame = 0;
  let began = 0;
  let progress = run.start;
  // Taken over half-way, the last shape stays until the next frame.
  if (run.start === 0) element.style.clipPath = "inset(50%)";
  if (run.start === 1) element.style.clipPath = "none";
  const tick = (now: number) => {
    began ||= now + (run.delay ?? 0) * 1000;
    const time = Math.min(1, Math.max(0, (now - began) / 1000 / run.seconds));
    if (time === 1) {
      element.style.clipPath = "";
      run.done();
      return;
    }
    progress = run.start + (run.end - run.start) * time;
    // `from` counts in parts of the element, whose size can change meanwhile.
    const { clientWidth: width, clientHeight: height } = element;
    const path = hexagonPath(width, height, { x: from.x * width, y: from.y * height }, progress);
    element.style.clipPath = path ? `path("${path}")` : "inset(50%)";
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(frame);
    return progress;
  };
}

/**
 * Lets elements form out of hexagons, once, when they come into view. Those already on screen stay
 * as they are: hiding them now would look like a fault. Returns the clean-up.
 */
export function formWhenSeen(elements: readonly HTMLElement[]) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {};
  const stops = new Map<Element, () => number>();
  const watcher = new IntersectionObserver(
    (entries) => {
      const arriving = entries.filter((entry) => entry.isIntersecting);
      arriving.forEach((entry, order) => {
        const element = entry.target as HTMLElement;
        watcher.unobserve(element);
        const done = () => {
          delete element.dataset.waiting;
          stops.delete(element);
        };
        const run = { start: 0, end: 1, seconds: 0.8, delay: order * 0.09, done };
        stops.set(element, playHexagons(element, { x: 0, y: 1 }, run));
        element.dataset.waiting = "arriving";
      });
    },
    { threshold: 0.25 },
  );
  for (const element of elements) {
    if (element.getBoundingClientRect().top <= window.innerHeight) continue;
    element.dataset.waiting = "";
    watcher.observe(element);
  }
  return () => {
    watcher.disconnect();
    for (const stop of stops.values()) stop();
    for (const element of elements) {
      delete element.dataset.waiting;
      element.style.clipPath = "";
    }
  };
}
