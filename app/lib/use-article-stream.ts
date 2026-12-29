import { type RefObject, useEffect, useRef, useState } from "react";
import { useLocation, useNavigationType } from "react-router";

import type { Article, Post } from "./blog";
import { isNextDue } from "./next-article";
import { itemAtLine } from "./reading-line";

const RETRY = 4000; // Milliseconds after a failed request.
const PLACES = "jj-blog-place:";

type Options = {
  /** Holds the articles, and nothing else that matches `article`. */
  area: RefObject<HTMLElement | null>;
  /** Shows how much of the current article is read. */
  bar: RefObject<HTMLElement | null>;
  first: Article;
  list: readonly Post[];
};

/**
 * The articles on the page. The next older post joins before the reader needs it. When someone comes
 * back to the page, it returns to the line they were at.
 */
export function useArticleStream({ area, bar, first, list }: Options) {
  const [articles, setArticles] = useState<readonly Article[]>([first]);
  const [current, setCurrent] = useState(0);
  const last = articles.at(-1) ?? first;
  const next = list[list.findIndex((post) => post.handle === last.handle) + 1];

  const request = useRef({ busy: false, after: 0 });
  const nextHandle = next?.handle;
  useEffect(() => {
    const now = request.current;
    const stop = new AbortController();
    let frame = 0;
    let retry = 0;
    let before = { y: window.scrollY, time: performance.now(), speed: 0 };

    const load = async (handle: string) => {
      now.busy = true;
      try {
        const answer = await fetch(`/api/articles/${encodeURIComponent(handle)}`, { signal: stop.signal });
        if (!answer.ok) throw new Error(`Status ${answer.status}`);
        const article = (await answer.json()) as Article;
        setArticles((all) => [...all, article]);
      } catch (error) {
        // The link to the next post stays, and the page tries again.
        if (stop.signal.aborted) return;
        console.error("The next post did not load", error);
        now.after = performance.now() + RETRY;
        retry = window.setTimeout(look, RETRY + 50);
      } finally {
        now.busy = false;
      }
    };
    const look = () => {
      frame = 0;
      const boxes = Array.from(area.current?.querySelectorAll("article") ?? [], (item) =>
        item.getBoundingClientRect(),
      );
      const end = boxes.at(-1);
      if (!end) return;
      const { scrollY, innerHeight: view } = window;
      const edges = [...boxes.map((box) => box.top + scrollY), end.bottom + scrollY];
      const at = Math.max(0, itemAtLine({ scrolled: scrollY, view, edges }));
      setCurrent(at);
      const box = boxes[at];
      if (box && bar.current) {
        // The reading line is the middle of the window. The first article starts above it.
        const above = Math.max(0, view / 2 - (box.top + scrollY));
        const read = Math.min(1, Math.max(0, (view / 2 - box.top - above) / (box.height - above)));
        bar.current.style.scale = `${read.toFixed(4)} 1`;
      }

      const time = performance.now();
      const latest = Math.max(0, ((scrollY - before.y) / Math.max(8, time - before.time)) * 1000);
      // Averaged, because the time between two frames varies.
      const speed = before.speed + (latest - before.speed) * 0.2;
      before = { y: scrollY, time, speed };
      const due = isNextDue({ read: (view - end.top) / end.height, left: end.bottom - view, view, speed });
      if (nextHandle && due && !now.busy && time >= now.after) void load(nextHandle);
    };
    const later = () => {
      frame ||= requestAnimationFrame(look);
    };
    later();
    window.addEventListener("scroll", later, { passive: true });
    window.addEventListener("resize", later);
    window.addEventListener("online", later);
    return () => {
      stop.abort();
      cancelAnimationFrame(frame);
      clearTimeout(retry);
      window.removeEventListener("scroll", later);
      window.removeEventListener("resize", later);
      window.removeEventListener("online", later);
    };
  }, [area, bar, nextHandle]);

  useReadingPlace(area, articles[current] ?? first, first.handle);
  return { articles, current, next };
}

/** Keeps the line someone is at for each visit in the browser's history, and goes back to it. */
function useReadingPlace(area: RefObject<HTMLElement | null>, article: Article, first: string) {
  const place = PLACES + useLocation().key;
  const returning = useNavigationType() === "POP";
  // Nothing until someone scrolls.
  const reading = useRef<{ handle: string; line: number }>(undefined);

  useEffect(() => {
    const saved = returning ? sessionStorage.getItem(place) : null;
    const [handle, line] = saved ? (JSON.parse(saved) as [string, number]) : [];
    const start = area.current?.querySelector("article");
    if (handle !== first || line === undefined || !start) return;
    window.scrollTo({ top: start.getBoundingClientRect().top + window.scrollY + line, behavior: "instant" });
  }, [area, first, place, returning]);

  useEffect(() => {
    const note = () => {
      const all = area.current?.querySelectorAll<HTMLElement>("article") ?? [];
      const item = Array.from(all).find((each) => each.dataset.post === article.handle);
      if (item) reading.current = { handle: article.handle, line: -item.getBoundingClientRect().top };
    };
    window.addEventListener("scroll", note, { passive: true });
    return () => window.removeEventListener("scroll", note);
  }, [area, article.handle]);

  useEffect(() => {
    const save = () => {
      if (!reading.current) return;
      const { handle, line } = reading.current;
      sessionStorage.setItem(place, JSON.stringify([handle, line]));
    };
    window.addEventListener("pagehide", save);
    return () => {
      window.removeEventListener("pagehide", save);
      save();
    };
  }, [place]);
}
