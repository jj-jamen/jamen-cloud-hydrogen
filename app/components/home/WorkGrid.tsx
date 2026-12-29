import { useEffect, useRef } from "react";
import { Link } from "react-router";

import { caseStudyPath, PROJECTS } from "~/content/projects";
import { formWhenSeen, playHexagons } from "~/lib/hexagon-play";
import { storePicture } from "~/lib/store-picture";

const WIDTHS = [240, 360, 480, 720];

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
    const cleanups = [formWhenSeen(links)];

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
          playHexagons(colour, from, {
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
      for (const stop of stops.values()) stop();
      for (const cleanup of cleanups) cleanup();
    };
  }, []);

  return ref;
}

export function WorkGrid() {
  const ref = useHexagons();

  return (
    <ul role="list" className="jj-work" ref={ref}>
      {PROJECTS.map((project) => {
        const picture = storePicture(project.image, "(min-width: 1080px) 24vw, 46vw", WIDTHS);
        return (
          <li key={project.name}>
            <Link to={caseStudyPath(project)}>
              <img {...picture} />
              <img {...picture} className="jj-work__colour" />
              <span className="jj-work__name">
                {project.name}
                <span>{project.kind}</span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
