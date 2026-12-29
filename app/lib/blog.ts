import { createStorefrontClient, gql, type StorefrontClient } from "@shopify/hydrogen";
import type { RouterContextProvider } from "react-router";

import { BLOG_HANDLE } from "~/content/home";

import { articleHtml, readingMinutes } from "./article-html";
import { envContext } from "./env";
import { shouldUseMockShop } from "./shop";
import type { StorePicture } from "./store-picture";
import { storefrontClientContext } from "./storefront";
import { cacheContext, waitUntilContext } from "./worker-context";

const PORTFOLIO_STORE = "kyzn-shop.myshopify.com";
const LIST_PAGES = 8; // Of 250 posts each, the most the store gives at once.

const LIST_QUERY = gql(`
  query BlogPosts($blog: String!, $after: String, $country: CountryCode, $language: LanguageCode)
  @inContext(country: $country, language: $language) {
    blog(handle: $blog) {
      articles(first: 250, after: $after, sortKey: PUBLISHED_AT, reverse: true) {
        pageInfo {
          hasNextPage
          endCursor
        }
        nodes {
          handle
          title
          publishedAt
          tags
        }
      }
    }
  }
`);

const ARTICLE_QUERY = gql(`
  query BlogArticle($blog: String!, $handle: String!, $country: CountryCode, $language: LanguageCode)
  @inContext(country: $country, language: $language) {
    blog(handle: $blog) {
      articleByHandle(handle: $handle) {
        handle
        title
        publishedAt
        excerpt
        contentHtml
        seo {
          title
          description
        }
        author: authorV2 {
          name
        }
        image {
          url
          width
          height
          altText
        }
      }
    }
  }
`);

export type Post = { handle: string; title: string; publishedAt: string; tags: string[] };

export type Article = {
  handle: string;
  title: string;
  publishedAt: string;
  author: string;
  minutes: number;
  picture: (StorePicture & { alt: string }) | null;
  html: string;
  seo: { title: string; description: string };
};

type Context = Readonly<RouterContextProvider>;

/**
 * The store the posts come from. Local development runs on Shopify's demo shop, which does not have
 * them, so there they come from the portfolio's store: anyone may read published posts.
 */
function blogStorefront(context: Context): StorefrontClient {
  const own = context.get(storefrontClientContext);
  if (!shouldUseMockShop(context.get(envContext))) return own;
  return createStorefrontClient({
    type: "public",
    requestContext: own.requestContext,
    config: {
      storeDomain: PORTFOLIO_STORE,
      cache: context.get(cacheContext),
      waitUntil: context.get(waitUntilContext),
    },
  });
}

/** Every post, newest first. */
export async function loadPosts(context: Context): Promise<Post[]> {
  const storefront = blogStorefront(context);
  const posts: Post[] = [];
  let after: string | null | undefined = null;
  for (let page = 0; page < LIST_PAGES; page++) {
    const result: Awaited<ReturnType<typeof listPage>> = await listPage(storefront, after);
    posts.push(...result.nodes);
    after = result.pageInfo.endCursor;
    if (!result.pageInfo.hasNextPage) break;
  }
  return posts;
}

async function listPage(storefront: StorefrontClient, after: string | null | undefined) {
  const { data, errors } = await storefront.graphql(LIST_QUERY, {
    variables: { blog: BLOG_HANDLE, after },
  });
  const articles = data?.blog?.articles;
  if (!articles) throw new Error(`No posts: ${JSON.stringify(errors ?? "the blog is missing")}`);
  return articles;
}

/** One post in full, or nothing when there is no such post. */
export async function loadArticle(context: Context, handle: string): Promise<Article | undefined> {
  const { data, errors } = await blogStorefront(context).graphql(ARTICLE_QUERY, {
    variables: { blog: BLOG_HANDLE, handle },
  });
  if (!data) throw new Error(`No article: ${JSON.stringify(errors)}`);
  const found = data.blog?.articleByHandle;
  if (!found) return undefined;
  const { image, contentHtml, seo, excerpt } = found;
  return {
    handle: found.handle,
    title: found.title,
    publishedAt: found.publishedAt,
    author: found.author?.name ?? "",
    minutes: readingMinutes(contentHtml),
    picture:
      image?.width && image.height
        ? { url: image.url, width: image.width, height: image.height, alt: image.altText ?? "" }
        : null,
    html: articleHtml(contentHtml),
    seo: { title: seo?.title || found.title, description: seo?.description || excerpt || "" },
  };
}
