import { withStorefrontRateLimit } from "@shopify/hydrogen";

import { splitPageLinks } from "~/components/home/SplitPage";
import { CaseStudyPage } from "~/components/projects/CaseStudyPage";
import { CASE_STUDIES } from "~/content/case-studies";
import { LIVE_SITE } from "~/content/home";
import { caseStudyPath, PROJECTS } from "~/content/projects";
import { loadFooterPosts } from "~/lib/footer-posts";

import type { Route } from "./+types/pages.$handle";

// This page brings its own header and footer, so the root leaves the store ones out.
export const handle = { ownChrome: true };

export const links: Route.LinksFunction = () => splitPageLinks;

export const meta: Route.MetaFunction = ({ loaderData }) => {
  if (!loaderData) return [];
  const { project, study } = loaderData;
  const title = `${project.name}: ${study.tagline}`;
  return [
    { title: `${title}, by John Jeffrey Jamen` },
    { name: "description", content: study.summary },
    { property: "og:title", content: title },
    { property: "og:description", content: study.summary },
    { property: "og:type", content: "article" },
    { property: "og:image", content: `${project.image.url}&width=1200` },
    { tagName: "link", rel: "canonical", href: `${LIVE_SITE}${caseStudyPath(project)}` },
  ];
};

// The case studies are the only pages with a changing address. Their content stays on the server,
// so that each page sends its own only.
export const loader = withStorefrontRateLimit(async ({ context, params }: Route.LoaderArgs) => {
  const project = PROJECTS.find((each) => caseStudyPath(each) === `/pages/${params.handle}`);
  const study = project && CASE_STUDIES[project.id];
  if (!study) throw new Response("Not Found", { status: 404 });
  return { id: project.id, project, study, posts: await loadFooterPosts(context) };
});

export default function CaseStudyRoute({ loaderData }: Route.ComponentProps) {
  const project = PROJECTS.find((each) => each.id === loaderData.id) ?? loaderData.project;
  // The key starts each case study afresh when someone goes from one to the next.
  return <CaseStudyPage key={project.id} project={project} study={loaderData.study} posts={loaderData.posts} />;
}
