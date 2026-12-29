import { useEffect, useRef } from "react";

import { projectPicture, PROJECTS } from "~/content/projects";
import { formWhenSeen } from "~/lib/hexagon-play";
import { itemAtLine } from "~/lib/reading-line";

import { DemoStore } from "./DemoStore";

const WIDTHS = [360, 480, 720, 1080, 1440];

type ProjectListProps = {
  /** The project the large picture shows. */
  current: number;
  onCurrent: (at: number) => void;
};

/**
 * Every project with its links. The one under the pointer is current, or else the one with the
 * keyboard's focus, or else the one reached by scrolling.
 */
export function ProjectList({ current, onCurrent }: ProjectListProps) {
  const ref = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const list = ref.current;
    if (!list) return;
    const items = Array.from(list.children) as HTMLElement[];
    const forget = formWhenSeen(Array.from(list.querySelectorAll<HTMLElement>(".jj-project__picture")));

    let frame = 0;
    const choose = () => {
      frame = 0;
      const pointed = items.findIndex((item) => item.matches(":hover"));
      const focused = items.findIndex((item) => item.querySelector(":focus-visible"));
      if (pointed >= 0 && window.matchMedia("(hover: hover)").matches) return onCurrent(pointed);
      if (focused >= 0) return onCurrent(focused);
      const edges = items.map((item) => item.getBoundingClientRect().top + window.scrollY);
      edges.push(list.getBoundingClientRect().bottom + window.scrollY);
      onCurrent(itemAtLine({ scrolled: window.scrollY, view: window.innerHeight, edges }));
    };
    const later = () => {
      frame ||= requestAnimationFrame(choose);
    };
    window.addEventListener("scroll", later, { passive: true });
    window.addEventListener("resize", later);
    list.addEventListener("pointerover", later);
    list.addEventListener("pointerleave", later);
    list.addEventListener("focusin", later);
    list.addEventListener("focusout", later);
    later();
    return () => {
      forget();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", later);
      window.removeEventListener("resize", later);
      list.removeEventListener("pointerover", later);
      list.removeEventListener("pointerleave", later);
      list.removeEventListener("focusin", later);
      list.removeEventListener("focusout", later);
    };
  }, [onCurrent]);

  return (
    <ul role="list" className="jj-projects" ref={ref}>
      {PROJECTS.map((project, at) => (
        <li key={project.id} id={project.id} className="jj-project" data-current={at === current || undefined}>
          <a className="jj-project__picture" href={project.href} tabIndex={-1} aria-hidden="true">
            <img {...projectPicture(project, "(min-width: 1080px) 1px, 94vw", WIDTHS)} />
          </a>
          <h2 className="jj-title-m">{project.name}</h2>
          <p className="jj-project__kind">{project.kind}</p>
          <p>{project.summary}</p>
          <div className="jj-project__links">
            <a className="jj-button" href={project.href}>
              Read the case study<span className="jj-hidden">: {project.name}</span>
            </a>
            {project.demo ? <DemoStore name={project.name} url={project.demo} /> : null}
          </div>
        </li>
      ))}
    </ul>
  );
}
