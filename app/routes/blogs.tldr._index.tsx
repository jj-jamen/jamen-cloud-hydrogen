import { withStorefrontRateLimit } from "@shopify/hydrogen";
import { useLocation } from "react-router";

import { BlogPage } from "~/components/blog/BlogPage";
import { splitPageLinks } from "~/components/home/SplitPage";
import { BLOG_DESCRIPTION, BLOG_PATH, BLOG_TITLE, LIVE_SITE } from "~/content/home";
import { loadArticle, loadPosts } from "~/lib/blog";

import type { Route } from "./+types/blogs.tldr._index";

// This page brings its own header and footer, so the root leaves the store ones out.
export const handle = { ownChrome: true };

export const links: Route.LinksFunction = () => splitPageLinks;

export const meta: Route.MetaFunction = () => [
  { title: BLOG_TITLE },
  { name: "description", content: BLOG_DESCRIPTION },
  { property: "og:title", content: BLOG_TITLE },
  { property: "og:description", content: BLOG_DESCRIPTION },
  { property: "og:type", content: "website" },
  { tagName: "link", rel: "canonical", href: `${LIVE_SITE}${BLOG_PATH}` },
];

// The blog opens on its newest post. The older ones follow while someone reads.
export const loader = withStorefrontRateLimit(async ({ context }: Route.LoaderArgs) => {
  const list = await loadPosts(context);
  const newest = list[0] && (await loadArticle(context, list[0].handle));
  if (!newest) throw new Response("Not Found", { status: 404 });
  return { list, first: newest };
});

export default function BlogRoute({ loaderData }: Route.ComponentProps) {
  // The key starts the reading afresh on every visit.
  return <BlogPage key={useLocation().key} {...loaderData} home />;
}
