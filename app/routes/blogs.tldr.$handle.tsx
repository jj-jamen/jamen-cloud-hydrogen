import { withStorefrontRateLimit } from "@shopify/hydrogen";
import { useLocation } from "react-router";

import { BlogPage } from "~/components/blog/BlogPage";
import { splitPageLinks } from "~/components/home/SplitPage";
import { articlePath, LIVE_SITE } from "~/content/home";
import { loadArticle, loadPosts } from "~/lib/blog";

import type { Route } from "./+types/blogs.tldr.$handle";

// This page brings its own header and footer, so the root leaves the store ones out.
export const handle = { ownChrome: true };

export const links: Route.LinksFunction = () => splitPageLinks;

export const meta: Route.MetaFunction = ({ loaderData }) => {
  if (!loaderData) return [];
  const { title, seo, picture, publishedAt, author, handle: post } = loaderData.first;
  const address = `${LIVE_SITE}${articlePath(post)}`;
  const image = picture ? `${picture.url}&width=1200` : undefined;
  return [
    { title: seo.title },
    { name: "description", content: seo.description },
    { property: "og:title", content: title },
    { property: "og:description", content: seo.description },
    { property: "og:type", content: "article" },
    ...(image ? [{ property: "og:image", content: image }] : []),
    { tagName: "link", rel: "canonical", href: address },
    {
      "script:ld+json": {
        "@context": "https://schema.org",
        "@type": "BlogPosting",
        headline: title,
        description: seo.description,
        datePublished: publishedAt,
        author: { "@type": "Person", name: author },
        mainEntityOfPage: address,
        ...(image ? { image } : {}),
      },
    },
  ];
};

export const loader = withStorefrontRateLimit(async ({ context, params }: Route.LoaderArgs) => {
  const [list, first] = await Promise.all([loadPosts(context), loadArticle(context, params.handle)]);
  if (!first) throw new Response("Not Found", { status: 404 });
  return { list, first };
});

export default function ArticleRoute({ loaderData }: Route.ComponentProps) {
  // The key starts the reading afresh on every visit.
  return <BlogPage key={useLocation().key} {...loaderData} />;
}
