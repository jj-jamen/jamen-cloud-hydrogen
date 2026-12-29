import { withStorefrontRateLimit } from "@shopify/hydrogen";

import { createSitemapPageResponse } from "~/lib/sitemap";
import { storefrontClientContext } from "~/lib/storefront";

import type { Route } from "./+types/sitemap-articles[.xml]";

export const loader = withStorefrontRateLimit(async ({ context, request }: Route.LoaderArgs) =>
  createSitemapPageResponse({
    name: "articles",
    request,
    storefrontClient: context.get(storefrontClientContext),
  }),
);
