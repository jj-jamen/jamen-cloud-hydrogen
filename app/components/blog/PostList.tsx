import { useMemo, useRef, useState } from "react";
import { Link } from "react-router";

import { articlePath, EMAIL, SERVICES_PATH } from "~/content/home";
import type { Post } from "~/lib/blog";
import { postDate } from "~/lib/post-date";

type PostListProps = {
  /** What the buttons that open the list point to. */
  id: string;
  list: readonly Post[];
  /** The post someone is reading. */
  current: string;
};

/**
 * Every post in a side panel, with a search box. The page itself never seems to end, so the panel
 * also holds the ways to get in touch that the footer has.
 */
export function PostList({ id, list, current }: PostListProps) {
  const [words, setWords] = useState("");
  const field = useRef<HTMLInputElement>(null);
  const found = useMemo(() => {
    const wanted = words.toLowerCase().split(/\s+/).filter(Boolean);
    return list.filter(({ title, tags }) => {
      const text = `${title} ${tags.join(" ")}`.toLowerCase();
      return wanted.every((word) => text.includes(word));
    });
  }, [list, words]);

  return (
    <div
      id={id}
      className="jj-posts"
      popover="auto"
      role="dialog"
      aria-labelledby={`${id}-title`}
      onToggle={(event) => {
        // On a touch screen this would bring up the keyboard over the list.
        if (event.newState === "open" && window.matchMedia("(hover: hover)").matches) field.current?.focus();
        if (event.newState === "closed") setWords("");
      }}
    >
      <div className="jj-posts__head">
        <h2 id={`${id}-title`} className="jj-title-l">
          All posts
        </h2>
        <button type="button" className="jj-icon-button" popoverTarget={id} popoverTargetAction="hide">
          <span className="jj-hidden">Close</span>
          <svg viewBox="0 0 16 16" width="16" height="16" stroke="currentColor" aria-hidden="true">
            <path d="m3 3 10 10M13 3 3 13" />
          </svg>
        </button>
        <label>
          <span>Find a post</span>
          <input
            ref={field}
            type="search"
            value={words}
            placeholder="A word or a topic, such as Liquid"
            onChange={(event) => setWords(event.target.value)}
          />
        </label>
      </div>
      <ul role="list">
        {found.map((post) => (
          <li key={post.handle}>
            <Link to={articlePath(post.handle)} aria-current={post.handle === current ? "true" : undefined}>
              {post.title}
              <time dateTime={post.publishedAt}>{postDate(post.publishedAt)}</time>
            </Link>
          </li>
        ))}
      </ul>
      <p className="jj-posts__none" role="status">
        {found.length ? "" : "No post matches. Try a shorter word."}
      </p>
      <p className="jj-posts__foot">
        Have a Shopify project?{" "}
        <Link className="jj-link" to={`${SERVICES_PATH}#start`}>
          Start it here
        </Link>{" "}
        or{" "}
        <a className="jj-link" href={`mailto:${EMAIL}`}>
          email me
        </a>
        .
      </p>
    </div>
  );
}
