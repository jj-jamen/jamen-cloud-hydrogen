import { useEffect, useRef } from "react";
import { Link } from "react-router";

import { caseStudyPath, PROJECTS } from "~/content/projects";
import { formWhenSeen } from "~/lib/hexagon-play";
import { storePicture } from "~/lib/store-picture";
import { useCurrentItem } from "~/lib/use-current-item";

import { DemoStore } from "./DemoStore";

const WIDTHS = [360, 480, 720, 1080, 1440];

type ProjectListProps = {
  /** The project the large picture shows. */
  current: number;
  onCurrent: (at: number) => void;
};

/** Every project with its links. */
export function ProjectList({ current, onCurrent }: ProjectListProps) {
  const ref = useRef<HTMLUListElement>(null);
  useCurrentItem(ref, ".jj-project", onCurrent);

  useEffect(
    () => formWhenSeen(Array.from(ref.current?.querySelectorAll<HTMLElement>(".jj-project__picture") ?? [])),
    [],
  );

  return (
    <ul role="list" className="jj-projects" ref={ref}>
      {PROJECTS.map((project, at) => (
        <li key={project.id} id={project.id} className="jj-project" data-current={at === current || undefined}>
          <Link className="jj-project__picture" to={caseStudyPath(project)} tabIndex={-1} aria-hidden="true">
            <img {...storePicture(project.image, "(min-width: 1080px) 1px, 94vw", WIDTHS)} />
          </Link>
          <h2 className="jj-title-m">{project.name}</h2>
          <p className="jj-project__kind">{project.kind}</p>
          <p>{project.summary}</p>
          <div className="jj-project__links">
            <Link className="jj-button" to={caseStudyPath(project)}>
              Read the case study<span className="jj-hidden">: {project.name}</span>
            </Link>
            {project.demo ? <DemoStore name={project.name} url={project.demo} /> : null}
          </div>
        </li>
      ))}
    </ul>
  );
}
