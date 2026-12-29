import { gql, type StorefrontClient } from "@shopify/hydrogen";

import { BLOG_HANDLE } from "~/content/home";

const POSTS_QUERY = gql(`
  query FooterPosts($blog: String!, $country: CountryCode, $language: LanguageCode)
  @inContext(country: $country, language: $language) {
    blog(handle: $blog) {
      articles(first: 3, sortKey: PUBLISHED_AT, reverse: true) {
        nodes {
          id
          title
          handle
        }
      }
    }
  }
`);

export type FooterPost = { id: string; title: string; handle: string };

/**
 * The newest blog posts. They are a small extra in the footer: if the store can't answer, or has no
 * such blog (the demo shop used in local development), the page still loads and links to the blog.
 */
export async function loadFooterPosts(storefront: StorefrontClient): Promise<FooterPost[]> {
  try {
    const { data } = await storefront.graphql(POSTS_QUERY, { variables: { blog: BLOG_HANDLE } });
    return data?.blog?.articles.nodes ?? [];
  } catch (error) {
    console.error("Footer posts query failed", error);
    return [];
  }
}
