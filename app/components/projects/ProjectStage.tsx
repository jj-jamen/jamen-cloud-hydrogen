import { useEffect, useRef, useState } from "react";

import { projectPicture, PROJECTS } from "~/content/projects";
import { playHexagons } from "~/lib/hexagon-play";

const WIDTHS = [480, 720, 1080, 1600];

/**
 * The large picture on the colour, on wide screens: the project being read. A new one grows over
 * the last out of hexagons, from the side the reader comes from. It repeats what the list says, so
 * screen readers and the keyboard skip it.
 */
export function ProjectStage({ current }: { current: number }) {
  const ref = useRef<HTMLAnchorElement>(null);
  const wanted = useRef(current);
  const busy = useRef(false);
  const stop = useRef<() => void>(undefined);
  const [shown, setShown] = useState(current);
  const shownNow = useRef(current);

  useEffect(() => {
    wanted.current = current;
    // One change at a time. If the reader moves on meanwhile, the latest project comes next.
    const next = () => {
      const stage = ref.current;
      const from = shownNow.current;
      const to = wanted.current;
      if (!stage || busy.current || from === to) return;
      const pictures = Array.from(stage.querySelectorAll("img"));
      const over = pictures[to];
      if (!over) return;
      const settle = () => {
        busy.current = false;
        pictures.forEach((picture, at) => (picture.dataset.place = at === to ? "shown" : ""));
        next();
      };
      shownNow.current = to;
      setShown(to);
      over.dataset.place = "over";
      const still =
        window.matchMedia("(prefers-reduced-motion: reduce)").matches || !stage.offsetParent;
      if (still) {
        settle();
        return;
      }
      busy.current = true;
      stop.current = playHexagons(over, { x: 0, y: to > from ? 1 : 0 }, {
        start: 0,
        end: 1,
        seconds: 0.7,
        done: settle,
      });
    };
    next();
  }, [current]);

  useEffect(
    () => () => {
      stop.current?.();
      busy.current = false;
    },
    [],
  );

  const project = PROJECTS[shown] ?? PROJECTS[0];
  if (!project) return null;

  return (
    <a ref={ref} className="jj-stage" href={project.href} tabIndex={-1} aria-hidden="true">
      {PROJECTS.map((each, at) => (
        <img
          key={each.id}
          {...projectPicture(each, "(min-width: 1080px) 45vw, 1px", WIDTHS)}
          data-place={at === 0 ? "shown" : ""}
        />
      ))}
      <span key={project.id} className="jj-stage__name">
        {project.name}
        <span>{project.kind}</span>
      </span>
    </a>
  );
}
