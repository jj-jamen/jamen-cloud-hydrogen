import { PROJECTS } from "~/content/home";

const WIDTHS = [240, 360, 480, 720];

/** Grey until you point at one; the name shows with the colour. */
export function WorkGrid() {
  return (
    <ul role="list" className="jj-work">
      {PROJECTS.map((project) => (
        <li key={project.name}>
          <a href={project.href}>
            <img
              src={`${project.image}&width=480`}
              srcSet={WIDTHS.map((width) => `${project.image}&width=${width} ${width}w`).join(", ")}
              sizes="(min-width: 1080px) 17vw, (min-width: 640px) 32vw, 46vw"
              alt=""
              width="480"
              height="300"
              loading="lazy"
              decoding="async"
            />
            <span className="jj-work__name">
              {project.name}
              <span>{project.kind}</span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
