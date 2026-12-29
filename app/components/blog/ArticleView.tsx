import { memo } from "react";

import type { Article } from "~/lib/blog";
import { postDate } from "~/lib/post-date";
import { storePicture } from "~/lib/store-picture";

const WIDTHS = [480, 720, 1080, 1440];

type ArticleViewProps = { article: Article; titleAs: "h1" | "h2" };

export const ArticleView = memo(function ArticleView({ article, titleAs: Title }: ArticleViewProps) {
  const { handle, picture } = article;
  return (
    <article className="jj-post" data-post={handle} aria-labelledby={`jj-post-${handle}`}>
      <Title id={`jj-post-${handle}`} className="jj-post__title">
        {article.title}
      </Title>
      <p className="jj-post__about">
        <time dateTime={article.publishedAt}>{postDate(article.publishedAt)}</time>
        <span>{article.minutes} min read</span>
        {article.author ? <span>By {article.author}</span> : null}
      </p>
      {picture ? (
        <img
          className="jj-post__picture"
          {...storePicture(picture, "(min-width: 1080px) 1px, 100vw", WIDTHS)}
          alt={picture.alt}
        />
      ) : null}
      {/* Written by the owner of the store in the admin. */}
      <div className="jj-prose" dangerouslySetInnerHTML={{ __html: article.html }} />
    </article>
  );
});
