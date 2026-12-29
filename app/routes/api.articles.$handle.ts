import { withStorefrontRateLimit } from "@shopify/hydrogen";

import { loadArticle } from "~/lib/blog";

import type { Route } from "./+types/api.articles.$handle";

const CACHE_CONTROL = "public, max-age=300";

// One post for the blog page, which adds the next one while someone reads.
export const loader = withStorefrontRateLimit(async ({ context, params }: Route.LoaderArgs) => {
  const article = await loadArticle(context, params.handle);
  if (!article) return new Response("Not Found", { status: 404 });
  return Response.json(article, { headers: { "Cache-Control": CACHE_CONTROL } });
});
