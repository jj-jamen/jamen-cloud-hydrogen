import type { RouterContextProvider } from "react-router";

import { loadPosts, type Post } from "./blog";

const SHOWN = 3;

export type FooterPost = Pick<Post, "handle" | "title">;

export const newestPosts = (posts: readonly Post[]): FooterPost[] =>
  posts.slice(0, SHOWN).map(({ handle, title }) => ({ handle, title }));

/**
 * The newest blog posts. They are a small extra in the footer: if the store can't answer, the page
 * still loads and links to the blog.
 */
export async function loadFooterPosts(context: Readonly<RouterContextProvider>): Promise<FooterPost[]> {
  try {
    return newestPosts(await loadPosts(context));
  } catch (error) {
    console.error("Footer posts query failed", error);
    return [];
  }
}
