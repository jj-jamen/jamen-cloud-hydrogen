import interLatin from "@fontsource-variable/inter/files/inter-latin-wght-normal.woff2?url";
import type { ReactNode } from "react";
import { Link, type LinkDescriptor } from "react-router";

import type { FooterPost } from "~/lib/footer-posts";

import { HeroShader } from "./HeroShader";
import { HeroTitle } from "./HeroTitle";
import { HomeFooter } from "./HomeFooter";
import { HomeHeader } from "./HomeHeader";
import { ThemeToggle } from "./ThemeToggle";

import homeStylesHref from "~/styles/jj-home.css?url";

/** What a route with a `SplitPage` returns from its `links`. */
export const splitPageLinks: LinkDescriptor[] = [
  { rel: "preload", href: interLatin, as: "font", type: "font/woff2", crossOrigin: "anonymous" },
  { rel: "stylesheet", href: homeStylesHref },
];

type SplitPageProps = {
  headline: string[];
  /** Not a heading where the content has the page's own one. */
  headlineAs?: "h1" | "p";
  /** Under the headline, on the colour. */
  hero?: ReactNode;
  /** The page this one belongs to. */
  parent?: { label: string; href: string };
  posts: readonly FooterPost[];
  /** Off while the content is still growing. */
  footer?: boolean;
  children: ReactNode;
};

/**
 * The frame of every portfolio page: its header, the moving colour with the headline, the content
 * and the footer. On wide screens the colour stays on the left while the content scrolls.
 */
export function SplitPage({
  headline,
  headlineAs,
  hero,
  parent,
  posts,
  footer = true,
  children,
}: SplitPageProps) {
  return (
    <div className="jj-home">
      <HomeHeader />
      <main id="main-content" tabIndex={-1}>
        <section className="jj-hero" aria-labelledby="jj-heading">
          <HeroShader />
          <div className="jj-hero__body">
            <HeroTitle id="jj-heading" lines={headline} as={headlineAs} />
            {hero}
          </div>
        </section>
        <div className="jj-content">
          <div className="jj-topbar">
            {parent ? (
              <Link className="jj-topbar__parent" to={parent.href}>
                <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" aria-hidden="true">
                  <path d="M14 8H2.5M7 3.5 2.5 8 7 12.5" />
                </svg>
                {parent.label}
              </Link>
            ) : null}
            <ThemeToggle />
          </div>
          {children}
          {footer ? <HomeFooter posts={posts} /> : null}
        </div>
      </main>
    </div>
  );
}
