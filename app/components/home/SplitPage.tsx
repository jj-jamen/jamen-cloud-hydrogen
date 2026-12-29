import interLatin from "@fontsource-variable/inter/files/inter-latin-wght-normal.woff2?url";
import type { ReactNode } from "react";
import type { LinkDescriptor } from "react-router";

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
  /** Under the headline, on the colour. */
  hero?: ReactNode;
  posts: readonly FooterPost[];
  children: ReactNode;
};

/**
 * The frame of every portfolio page: its header, the moving colour with the headline, the content
 * and the footer. On wide screens the colour stays on the left while the content scrolls.
 */
export function SplitPage({ headline, hero, posts, children }: SplitPageProps) {
  return (
    <div className="jj-home">
      <HomeHeader />
      <main id="main-content" tabIndex={-1}>
        <section className="jj-hero" aria-labelledby="jj-heading">
          <HeroShader />
          <div className="jj-hero__body">
            <HeroTitle id="jj-heading" lines={headline} />
            {hero}
          </div>
        </section>
        <div className="jj-content">
          <div className="jj-topbar">
            <ThemeToggle />
          </div>
          {children}
          <HomeFooter posts={posts} />
        </div>
      </main>
    </div>
  );
}
