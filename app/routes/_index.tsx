import { withStorefrontRateLimit } from "@shopify/hydrogen";
import { Link } from "react-router";

import { CodeShowcase } from "~/components/home/CodeShowcase";
import { CopyEmail } from "~/components/home/CopyEmail";
import { HeroShader } from "~/components/home/HeroShader";
import { HoneycombMap } from "~/components/home/HoneycombMap";
import { SplitPage, splitPageLinks } from "~/components/home/SplitPage";
import { WorkGrid } from "~/components/home/WorkGrid";
import { EMAIL, FEATURES, LINKEDIN, SERVICES_URL } from "~/content/home";
import { loadFooterPosts } from "~/lib/footer-posts";
import { storefrontClientContext } from "~/lib/storefront";

import type { Route } from "./+types/_index";

const HEADLINE = ["Custom Shopify", "apps and themes"];
const TITLE = "John Jeffrey Jamen, Shopify app and theme developer";
const DESCRIPTION =
  "Shopify developer in Manila with 4+ years in the ecosystem, including 2+ years inside Shopify. I build custom apps and themes for Shopify stores.";

// This page brings its own header and footer, so the root leaves the store ones out.
export const handle = { ownChrome: true };

export const links: Route.LinksFunction = () => splitPageLinks;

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

export const loader = withStorefrontRateLimit(async ({ context }: Route.LoaderArgs) => ({
  posts: await loadFooterPosts(context.get(storefrontClientContext)),
}));

export default function Home({ loaderData }: Route.ComponentProps) {
  return (
    <SplitPage headline={HEADLINE} hero={<CopyEmail />} posts={loaderData.posts}>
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
        <Link className="jj-button jj-work__more" to="/pages/projects">
          Case studies and demo stores
        </Link>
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
        <HeroShader />
        <div>
          <h2 id="jj-again-title">Start a project</h2>
          <p>Need it built? Need it fixed? Let’s talk.</p>
          <CopyEmail />
        </div>
      </section>
    </SplitPage>
  );
}
