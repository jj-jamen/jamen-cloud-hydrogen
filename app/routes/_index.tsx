import interLatin from "@fontsource-variable/inter/files/inter-latin-wght-normal.woff2?url";
import { gql, withStorefrontRateLimit } from "@shopify/hydrogen";
import { useState } from "react";

import { CodeShowcase } from "~/components/home/CodeShowcase";
import { CopyEmail } from "~/components/home/CopyEmail";
import { HeroShader } from "~/components/home/HeroShader";
import { HeroTitle } from "~/components/home/HeroTitle";
import { HomeFooter, type HomePost } from "~/components/home/HomeFooter";
import { HomeHeader } from "~/components/home/HomeHeader";
import { HoneycombMap } from "~/components/home/HoneycombMap";
import { ThemeToggle } from "~/components/home/ThemeToggle";
import { WorkGrid } from "~/components/home/WorkGrid";
import { BLOG_HANDLE, EMAIL, FEATURES, LINKEDIN, SERVICES_URL } from "~/content/home";
import { storefrontClientContext } from "~/lib/storefront";

import type { Route } from "./+types/_index";

import homeStylesHref from "~/styles/jj-home.css?url";

const POSTS_QUERY = gql(`
  query HomePosts($blog: String!, $country: CountryCode, $language: LanguageCode)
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

const HEADLINE = ["Custom Shopify", "apps and themes"];
const TITLE = "John Jeffrey Jamen, Shopify app and theme developer";
const DESCRIPTION =
  "Shopify developer in Manila with 4+ years in the ecosystem, including 2+ years inside Shopify. I build custom apps and themes for Shopify stores.";

// This page brings its own header and footer, so the root leaves the store ones out.
export const handle = { ownChrome: true };

export const links: Route.LinksFunction = () => [
  { rel: "preload", href: interLatin, as: "font", type: "font/woff2", crossOrigin: "anonymous" },
  { rel: "stylesheet", href: homeStylesHref },
];

export const meta: Route.MetaFunction = () => [
  { title: TITLE },
  { name: "description", content: DESCRIPTION },
  { property: "og:title", content: TITLE },
  { property: "og:description", content: DESCRIPTION },
  { property: "og:type", content: "website" },
  {
    "script:ld+json": {
      "@context": "https://schema.org",
      "@type": "Person",
      name: "John Jeffrey Jamen",
      jobTitle: "Shopify App & Theme Developer",
      url: "https://jamen.cloud/",
      email: `mailto:${EMAIL}`,
      address: { "@type": "PostalAddress", addressLocality: "Manila", addressCountry: "PH" },
      sameAs: [LINKEDIN],
    },
  },
];

export const loader = withStorefrontRateLimit(async ({ context }: Route.LoaderArgs) => {
  // The posts are a small extra in the footer. If the store can't answer, or has no such blog
  // (the demo shop used in local development), the page still loads and links to the blog.
  try {
    const { data } = await context
      .get(storefrontClientContext)
      .graphql(POSTS_QUERY, { variables: { blog: BLOG_HANDLE } });
    const posts: HomePost[] = data?.blog?.articles.nodes ?? [];
    return { posts };
  } catch (error) {
    console.error("Home posts query failed", error);
    return { posts: [] };
  }
});

export default function Home({ loaderData }: Route.ComponentProps) {
  const [paused, setPaused] = useState(false);

  return (
    <div className="jj-home">
      <HomeHeader />
      <main id="main-content" tabIndex={-1}>
        <section className="jj-hero" aria-labelledby="jj-heading">
          <HeroShader paused={paused} />
          <div className="jj-hero__body">
            <HeroTitle id="jj-heading" lines={HEADLINE} />
            <CopyEmail />
          </div>
          <button
            type="button"
            className="jj-icon-button jj-hero__pause"
            aria-pressed={paused}
            onClick={() => setPaused(!paused)}
          >
            <span className="jj-hidden">Pause the background</span>
            <svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor" aria-hidden="true">
              <path d={paused ? "M4 2.5v11L13 8z" : "M4 3h3v10H4zM9 3h3v10H9z"} />
            </svg>
          </button>
        </section>

        <div className="jj-content">
          <div className="jj-topbar">
            <ThemeToggle />
          </div>
          <section className="jj-section jj-section--first">
            <p className="jj-intro">
              I’m JJ, a Shopify developer with 4+ years in the ecosystem, including 2+ years inside Shopify
              as a Technical Merchant Specialist.
            </p>
            <CodeShowcase />
          </section>

          <section className="jj-section jj-features" aria-label="What I do">
            <ul role="list">
              {FEATURES.map((feature) => (
                <li key={feature.title}>
                  <h2 className="jj-title-s">{feature.title}</h2>
                  <p>{feature.text}</p>
                </li>
              ))}
            </ul>
            <a className="jj-button" href={SERVICES_URL}>
              See all services
            </a>
          </section>

          <section className="jj-section jj-section--ruled" id="projects" aria-labelledby="jj-work-title">
            <h2 id="jj-work-title" className="jj-title-l">
              Stores and apps I’ve built
            </h2>
            <WorkGrid />
          </section>

          <section className="jj-section jj-section--ruled jj-place" id="contact" aria-labelledby="jj-place-title">
            <h2 id="jj-place-title" className="jj-title-l">
              Based in Manila, working remotely
            </h2>
            <HoneycombMap />
            <p>
              I overlap with Australian business hours and US evenings, and I reply within one business day.
            </p>
            <p>
              <strong>Hiring?</strong> I’m open to freelance projects, and to part-time or full-time Shopify
              developer roles.
            </p>
            <div className="jj-place__links">
              <a className="jj-button" href={`mailto:${EMAIL}`}>
                Email me
              </a>
              <a className="jj-button jj-button--quiet" href={LINKEDIN}>
                LinkedIn
              </a>
            </div>
          </section>

          <section className="jj-again" aria-labelledby="jj-again-title">
            <HeroShader paused={paused} />
            <div>
              <h2 id="jj-again-title">Start a project</h2>
              <p>Need it built? Need it fixed? Let’s talk.</p>
              <CopyEmail />
            </div>
          </section>

          <HomeFooter posts={loaderData.posts} />
        </div>
      </main>
    </div>
  );
}
