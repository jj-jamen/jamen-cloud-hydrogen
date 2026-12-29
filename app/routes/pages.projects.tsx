import { withStorefrontRateLimit } from "@shopify/hydrogen";
import { useState } from "react";
import { Link } from "react-router";

import { SplitPage, splitPageLinks } from "~/components/home/SplitPage";
import { HexagonStage } from "~/components/projects/HexagonStage";
import { ProjectList } from "~/components/projects/ProjectList";
import { EMAIL, LIVE_SITE, SERVICES_PATH } from "~/content/home";
import { caseStudyPath, PROJECTS } from "~/content/projects";
import { loadFooterPosts } from "~/lib/footer-posts";

import type { Route } from "./+types/pages.projects";

const PICTURES = PROJECTS.map((project) => project.image);
const HEADLINE = ["Shopify work", "I’ve built"];
const TITLE = "Projects by John Jeffrey Jamen, Shopify app and theme developer";
const DESCRIPTION =
  "Case studies of the Shopify apps and stores I’ve built: the problem, what I did, and how it turned out. Five of them have a demo store you can visit.";

// This page brings its own header and footer, so the root leaves the store ones out.
export const handle = { ownChrome: true };

export const links: Route.LinksFunction = () => splitPageLinks;

export const meta: Route.MetaFunction = () => [
  { title: TITLE },
  { name: "description", content: DESCRIPTION },
  { property: "og:title", content: TITLE },
  { property: "og:description", content: DESCRIPTION },
  { property: "og:type", content: "website" },
  { tagName: "link", rel: "canonical", href: `${LIVE_SITE}/pages/projects` },
];

export const loader = withStorefrontRateLimit(async ({ context }: Route.LoaderArgs) => ({
  posts: await loadFooterPosts(context),
}));

export default function Projects({ loaderData }: Route.ComponentProps) {
  const [current, setCurrent] = useState(0);
  const [shown, setShown] = useState(0);
  const project = PROJECTS[shown];

  // The large picture repeats the list, so screen readers and the keyboard skip it.
  const stage = project ? (
    <Link className="jj-stage__open" to={caseStudyPath(project)} tabIndex={-1} aria-hidden="true">
      <HexagonStage pictures={PICTURES} current={Math.max(0, current)} onShow={setShown} />
      <span key={project.id} className="jj-stage__name">
        {project.name}
        <span>{project.kind}</span>
      </span>
    </Link>
  ) : null;

  return (
    <SplitPage headline={HEADLINE} hero={stage} posts={loaderData.posts}>
      <section className="jj-section" aria-label="Projects">
        <p className="jj-intro">
          Case studies of the apps and stores I’ve built: the problem, what I did, and how it turned out.
        </p>
        <ProjectList current={current} onCurrent={setCurrent} />
      </section>

      <section className="jj-section jj-section--ruled jj-place" aria-labelledby="jj-start-title">
        <h2 id="jj-start-title" className="jj-title-l">
          Have a Shopify project in mind?
        </h2>
        <p>Tell me what you’re building, and I’ll come back with a clear plan and a fixed quote.</p>
        <div className="jj-place__links">
          <Link className="jj-button" to={`${SERVICES_PATH}#start`}>
            Start a project
          </Link>
          <a className="jj-button jj-button--quiet" href={`mailto:${EMAIL}`}>
            Email me
          </a>
        </div>
      </section>
    </SplitPage>
  );
}
