import { useEffect, useRef } from "react";

import { PROJECTS } from "~/content/home";
import { hexagonPath } from "~/lib/hexagon-reveal";

const WIDTHS = [240, 360, 480, 720];

type Run = { start: number; end: number; seconds: number; delay?: number; done: () => void };

/** Clips an element with growing or shrinking hexagons. The function it returns stops it and tells how far it was. */
function play(element: HTMLElement, from: { x: number; y: number }, run: Run) {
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
 * The pictures form out of hexagons when they come into view. With a mouse they are grey until
 * you point at one: it grows, and its colour spreads from the pointer. The growing is CSS, and
 * without this script the colour simply shows.
 */
function useHexagons() {
  const ref = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const grid = ref.current;
    if (!grid) return;
    const lessMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const canHover = window.matchMedia("(hover: hover)");
    const links = Array.from(grid.querySelectorAll("a"));
    const stops = new Map<Element, () => number>();
    const cleanups: (() => void)[] = [];

    // Pictures already on screen stay as they are: hiding them now would look like a fault.
    const waiting = new Set(
      lessMotion.matches ? [] : links.filter((link) => link.getBoundingClientRect().top > window.innerHeight),
    );
    const watcher = new IntersectionObserver(
      (entries) => {
        const arriving = entries.filter((entry) => entry.isIntersecting);
        arriving.forEach((entry, order) => {
          watcher.unobserve(entry.target);
          const link = entry.target as HTMLElement;
          const finish = () => {
            delete link.dataset.waiting;
            stops.delete(link);
          };
          stops.set(link, play(link, { x: 0, y: 1 }, { start: 0, end: 1, seconds: 0.8, delay: order * 0.09, done: finish }));
          link.dataset.waiting = "arriving";
        });
      },
      { threshold: 0.25 },
    );
    for (const link of waiting) {
      link.dataset.waiting = "";
      watcher.observe(link);
    }

    for (const link of links) {
      const colour = link.querySelector<HTMLElement>(".jj-work__colour");
      if (!colour) continue;
      let from = { x: 0.5, y: 0.5 };
      let shown = 0;
      const run = (end: 0 | 1) => {
        if (lessMotion.matches || !canHover.matches) return;
        const start = stops.get(colour)?.() ?? shown;
        if (start === end) return;
        stops.set(
          colour,
          play(colour, from, {
            start,
            end,
            seconds: Math.abs(end - start) * (end ? 0.75 : 0.4),
            done: () => {
              shown = end;
              stops.delete(colour);
            },
          }),
        );
      };
      const enter = (event: PointerEvent) => {
        if (event.pointerType === "touch") return;
        if (!shown && !stops.has(colour)) {
          const box = link.getBoundingClientRect();
          from = { x: (event.clientX - box.left) / box.width, y: (event.clientY - box.top) / box.height };
        }
        run(1);
      };
      const leave = () => {
        if (!link.matches(":focus-visible")) run(0);
      };
      const focus = () => {
        if (link.matches(":focus-visible")) run(1);
      };
      const blur = () => {
        if (!link.matches(":hover")) run(0);
      };
      link.addEventListener("pointerenter", enter);
      link.addEventListener("pointerleave", leave);
      link.addEventListener("focus", focus);
      link.addEventListener("blur", blur);
      cleanups.push(() => {
        link.removeEventListener("pointerenter", enter);
        link.removeEventListener("pointerleave", leave);
        link.removeEventListener("focus", focus);
        link.removeEventListener("blur", blur);
      });
    }

    return () => {
      watcher.disconnect();
      for (const stop of stops.values()) stop();
      for (const cleanup of cleanups) cleanup();
      for (const link of links) {
        delete link.dataset.waiting;
        link.style.clipPath = "";
      }
    };
  }, []);

  return ref;
}

export function WorkGrid() {
  const ref = useHexagons();

  return (
    <ul role="list" className="jj-work" ref={ref}>
      {PROJECTS.map((project) => {
        const picture = {
          src: `${project.image}&width=480`,
          srcSet: WIDTHS.map((width) => `${project.image}&width=${width} ${width}w`).join(", "),
          sizes: "(min-width: 1080px) 24vw, (min-width: 640px) 46vw, 46vw",
          alt: "",
          width: 480,
          height: 300,
          loading: "lazy",
          decoding: "async",
        } as const;
        return (
          <li key={project.name}>
            <a href={project.href}>
              <img {...picture} />
              <img {...picture} className="jj-work__colour" />
              <span className="jj-work__name">
                {project.name}
                <span>{project.kind}</span>
              </span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}
