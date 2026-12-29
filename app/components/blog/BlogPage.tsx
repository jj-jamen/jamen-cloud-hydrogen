import { type MouseEvent, useEffect, useId, useMemo, useRef } from "react";
import { Link, useNavigate } from "react-router";

import { SplitPage } from "~/components/home/SplitPage";
import { HexagonStage } from "~/components/projects/HexagonStage";
import { articlePath, BLOG_PATH, BLOG_TAGLINE, BLOG_TITLE } from "~/content/home";
import type { Article, Post } from "~/lib/blog";
import { newestPosts } from "~/lib/footer-posts";
import type { StorePicture } from "~/lib/store-picture";
import { useArticleStream } from "~/lib/use-article-stream";

import { ArticleView } from "./ArticleView";
import { PostList } from "./PostList";

const HEADLINE = ["TL;DR"];
const PICTURE_SHAPE = 16 / 9;

/** A post without a picture keeps the one before it. */
function stagePictures(articles: readonly Article[]) {
  const pictures: StorePicture[] = [];
  for (const article of articles) {
    const picture = article.picture ?? pictures.at(-1);
    if (picture) pictures.push(picture);
  }
  return pictures;
}

type BlogPageProps = {
  first: Article;
  /** Every post, newest first. */
  list: readonly Post[];
  /** On the blog's own address, which opens on the newest post. */
  home?: boolean;
};

/** The blog as one long read: each post is followed by the next older one. */
export function BlogPage({ first, list, home = false }: BlogPageProps) {
  const area = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const listId = useId();
  const navigate = useNavigate();
  const { articles, current, next } = useArticleStream({ area, bar, first, list });
  const article = articles[current] ?? first;
  const pictures = useMemo(() => stagePictures(articles), [articles]);
  const atHome = home && current === 0;

  // The address and the title follow the post someone is reading, so that they can share it, reload
  // it or come back to it. The router does not need to know: nothing on the page depends on it.
  useEffect(() => {
    const path = atHome ? BLOG_PATH : articlePath(article.handle);
    if (window.location.pathname !== path) window.history.replaceState(window.history.state, "", path);
    document.title = atHome ? BLOG_TITLE : article.seo.title;
  }, [article, atHome]);

  // Links between posts, written in the admin, change the page without loading it again.
  const follow = (event: MouseEvent) => {
    const link = (event.target as Element).closest<HTMLAnchorElement>(".jj-prose a");
    const plain = event.button === 0 && !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);
    if (!link || !plain || link.target || link.origin !== window.location.origin) return;
    if (!link.pathname.startsWith(`${BLOG_PATH}/`)) return;
    event.preventDefault();
    void navigate(link.pathname);
  };

  const listButton = (
    <button type="button" className="jj-button" popoverTarget={listId}>
      All {list.length} posts
    </button>
  );

  return (
    <SplitPage
      headline={HEADLINE}
      headlineAs={home ? "h1" : "p"}
      parent={home ? undefined : { label: "Latest post", href: BLOG_PATH }}
      posts={newestPosts(list)}
      footer={!next}
      hero={
        <>
          <p className="jj-hero__tagline">{BLOG_TAGLINE}</p>
          {pictures.length === articles.length ? (
            <div className="jj-stage__open jj-now" aria-hidden="true">
              <HexagonStage pictures={pictures} current={current} shape={PICTURE_SHAPE} />
              <span className="jj-now__line">
                <span ref={bar} />
              </span>
              <span key={article.handle} className="jj-now__name">
                {article.title}
              </span>
            </div>
          ) : null}
          <div className="jj-hero__action">{listButton}</div>
        </>
      }
    >
      <div ref={area} className="jj-blog" onClick={follow}>
        {articles.map((each, at) => (
          <ArticleView key={each.handle} article={each} titleAs={at === 0 && !home ? "h1" : "h2"} />
        ))}
      </div>
      {next ? (
        // A real link: it works without JavaScript, and when the next post cannot load.
        <Link className="jj-next" to={articlePath(next.handle)}>
          <span>
            Next post
            <strong>{next.title}</strong>
          </span>
        </Link>
      ) : null}
      <PostList id={listId} list={list} current={article.handle} />
    </SplitPage>
  );
}
