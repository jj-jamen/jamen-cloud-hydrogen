import { withStorefrontRateLimit } from "@shopify/hydrogen";
import { useState } from "react";

import { SplitPage, splitPageLinks } from "~/components/home/SplitPage";
import { ProjectList } from "~/components/projects/ProjectList";
import { ProjectStage } from "~/components/projects/ProjectStage";
import { EMAIL, SERVICES_URL } from "~/content/home";
import { loadFooterPosts } from "~/lib/footer-posts";
import { storefrontClientContext } from "~/lib/storefront";

import type { Route } from "./+types/pages.projects";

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
];

export const loader = withStorefrontRateLimit(async ({ context }: Route.LoaderArgs) => ({
  posts: await loadFooterPosts(context.get(storefrontClientContext)),
}));

export default function Projects({ loaderData }: Route.ComponentProps) {
  const [current, setCurrent] = useState(0);

  return (
    <SplitPage headline={HEADLINE} hero={<ProjectStage current={current} />} posts={loaderData.posts}>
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
          <a className="jj-button" href={`${SERVICES_URL}#start`}>
            Start a project
          </a>
          <a className="jj-button jj-button--quiet" href={`mailto:${EMAIL}`}>
            Email me
          </a>
        </div>
      </section>
    </SplitPage>
  );
}
