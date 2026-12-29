import { useMemo, useState } from "react";
import { Link } from "react-router";

import { SplitPage } from "~/components/home/SplitPage";
import type { CaseStudy } from "~/content/case-studies";
import { EMAIL, SERVICES_PATH } from "~/content/home";
import { caseStudyPath, type Project, PROJECTS } from "~/content/projects";
import type { FooterPost } from "~/lib/footer-posts";
import { storePicture } from "~/lib/store-picture";

import { DemoStore } from "./DemoStore";
import { HexagonStage } from "./HexagonStage";
import { LinkedText } from "./LinkedText";
import { screenshotPicture } from "./screenshot-picture";
import { ScreenshotList } from "./ScreenshotList";
import { ScreenshotViewer } from "./ScreenshotViewer";

/** A long name goes on two lines. */
function nameLines(name: string) {
  const space = name.length > 14 ? name.lastIndexOf(" ") : -1;
  return space > 0 ? [name.slice(0, space), name.slice(space + 1)] : [name];
}

type CaseStudyPageProps = { project: Project; study: CaseStudy; posts: readonly FooterPost[] };

export function CaseStudyPage({ project, study, posts }: CaseStudyPageProps) {
  const [current, setCurrent] = useState(-1);
  const [enlarged, setEnlarged] = useState<number>();
  const screens = useMemo(() => study.groups.flatMap((group) => group.screens), [study]);
  // The project's own picture comes first, for the text above the screenshots.
  const pictures = useMemo(() => [project.image, ...screens.map(screenshotPicture)], [project, screens]);
  const next = PROJECTS[(PROJECTS.indexOf(project) + 1) % PROJECTS.length] ?? project;
  const { partner } = study;

  const enlarge = () => {
    const cover = screens.findIndex((screen) => project.image.url.endsWith(screen.file));
    setEnlarged(Math.max(0, current < 0 ? cover : current));
  };

  return (
    <SplitPage
      headline={nameLines(project.name)}
      parent={{ label: "All projects", href: "/pages/projects" }}
      posts={posts}
      hero={
        <>
          <p className="jj-hero__tagline">{study.tagline}</p>
          <button type="button" className="jj-stage__open" tabIndex={-1} aria-hidden="true" onClick={enlarge}>
            <HexagonStage pictures={pictures} current={current + 1} />
          </button>
        </>
      }
    >
      <section className="jj-section" aria-label="About this project">
        <p className="jj-intro">
          <LinkedText person={partner}>{study.summary}</LinkedText>
        </p>
        <dl className="jj-facts">
          <div>
            <dt>Kind</dt>
            <dd>{study.kind}</dd>
          </div>
          <div>
            <dt>Role</dt>
            <dd>{study.role}</dd>
          </div>
          <div>
            <dt>When</dt>
            <dd>{study.period}</dd>
          </div>
          <div>
            <dt>Built with</dt>
            <dd>{study.stack}</dd>
          </div>
          {partner ? (
            <div>
              <dt>Built together with</dt>
              <dd>
                <LinkedText person={partner}>{partner.name}</LinkedText>, {partner.role}
              </dd>
            </div>
          ) : null}
        </dl>
        {project.demo ? <DemoStore name={project.name} url={project.demo} /> : null}
      </section>

      <section className="jj-section jj-section--ruled jj-story" aria-labelledby="jj-problem">
        <h2 id="jj-problem" className="jj-title-l">
          {study.problemHeading}
        </h2>
        <p>
          <LinkedText person={partner}>{study.problem}</LinkedText>
        </p>
      </section>

      <section className="jj-section jj-section--ruled jj-story" aria-labelledby="jj-steps">
        <h2 id="jj-steps" className="jj-title-l">
          {study.stepsHeading}
        </h2>
        <ul role="list">
          {study.steps.map((step) => (
            <li key={step}>
              <LinkedText person={partner}>{step}</LinkedText>
            </li>
          ))}
        </ul>
      </section>

      <section className="jj-section jj-section--ruled jj-story" aria-labelledby="jj-result">
        <h2 id="jj-result" className="jj-title-l">
          The result
        </h2>
        <p>
          <LinkedText person={partner}>{study.result}</LinkedText>
        </p>
      </section>

      <ScreenshotList groups={study.groups} current={current} onCurrent={setCurrent} onOpen={setEnlarged} />
      <ScreenshotViewer screens={screens} at={enlarged} onMove={setEnlarged} />

      <section className="jj-section jj-section--ruled jj-place" aria-labelledby="jj-start-title">
        <h2 id="jj-start-title" className="jj-title-l">
          {study.closing.heading}
        </h2>
        <p>{study.closing.text}</p>
        <div className="jj-place__links">
          <Link className="jj-button" to={`${SERVICES_PATH}#start`}>
            Start a project
          </Link>
          <a className="jj-button jj-button--quiet" href={`mailto:${EMAIL}`}>
            Email me
          </a>
        </div>
      </section>

      <Link className="jj-next" to={caseStudyPath(next)}>
        <img {...storePicture(next.image, "160px", [240, 360, 480])} />
        <span>
          Next case study
          <strong>{next.name}</strong>
          {next.kind}
        </span>
      </Link>
    </SplitPage>
  );
}
