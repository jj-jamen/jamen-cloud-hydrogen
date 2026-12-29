import { LIVE_SITE } from "./home";

// The projects, for the home page and the Projects page. The case studies are still on the live
// Liquid site.
const FILES = "https://cdn.shopify.com/s/files/1/0662/8379/8749/files";

/**
 * The concept stores are development stores, which always ask visitors for a password. It is
 * public on purpose: the pop-up shows it.
 */
export const DEMO_PASSWORD = "jamen.cloud-demo";

export type Project = {
  id: string;
  name: string;
  kind: string;
  summary: string;
  image: string;
  /** The case study. */
  href: string;
  /** The working store, for the concept stores. */
  demo?: string;
};

export const PROJECTS: readonly Project[] = [
  {
    id: "gearlab",
    name: "Gearlab",
    kind: "Shopify Plus B2B app",
    summary:
      "Built for Epik Workwear: company accounts, role-based access, a storefront designer and native checkout, used by 20+ wholesale partners.",
    image: `${FILES}/gearlab-01-landing.jpg?v=1797038559`,
    href: `${LIVE_SITE}/pages/project-gearlab`,
  },
  {
    id: "bagwis",
    name: "Bagwis Coffee Roasters",
    kind: "Concept coffee store",
    summary:
      "A Manila coffee roaster taken from a name to a working store: brand kit, product photos, page designs and a custom theme with subscriptions.",
    image: `${FILES}/bagwis-01-home.jpg?v=1797991113`,
    href: `${LIVE_SITE}/pages/project-bagwis`,
    demo: "https://bagwis-jamen-cloud.myshopify.com",
  },
  {
    id: "habi-hem",
    name: "Habi & Hem",
    kind: "Concept fashion store",
    summary:
      "A slow-fashion label taken from a name to a working store: brand kit, page designs, product and scene photos, and a custom theme built around handwoven details.",
    image: `${FILES}/habi-hem-01-home.jpg?v=1798079846`,
    href: `${LIVE_SITE}/pages/project-habi-hem`,
    demo: "https://habi-hem-jamen-cloud.myshopify.com",
  },
  {
    id: "hamog-skin",
    name: "Hamog Skin",
    kind: "Concept skincare store",
    summary:
      "A skincare line for hot, humid days taken from a name to a working store: brand kit, page designs, product photos, a routine quiz, bundles and refills in a custom theme.",
    image: `${FILES}/hamog-skin-01-home.jpg?v=1798410019`,
    href: `${LIVE_SITE}/pages/project-hamog-skin`,
    demo: "https://hamog-skin-jamen-cloud.myshopify.com",
  },
  {
    id: "sigla-labs",
    name: "Sigla Labs",
    kind: "Concept sports nutrition store",
    summary:
      "A plant-based sports nutrition line taken from a name to a working store: brand kit, page designs, product photos, batch lab results, subscriptions and a wholesale ordering portal in a custom theme.",
    image: `${FILES}/sigla-labs-01-home.jpg?v=1798425714`,
    href: `${LIVE_SITE}/pages/project-sigla-labs`,
    demo: "https://sigla-labs-jamen-cloud.myshopify.com",
  },
  {
    id: "kiln-narra",
    name: "Kiln & Narra",
    kind: "Concept homeware store",
    summary:
      "A two-person ceramics and narra wood studio taken from a name to a working store: brand kit, page designs, product photos, glaze choices, sets, a seconds shelf and gift wrap in a custom theme.",
    image: `${FILES}/kiln-narra-01-home.jpg?v=1798445894`,
    href: `${LIVE_SITE}/pages/project-kiln-narra`,
    demo: "https://kiln-narra-jamen-cloud.myshopify.com",
  },
];

/** The attributes of a project's picture at the sizes the store's file server can make. */
export function projectPicture(project: Project, sizes: string, widths: readonly number[]) {
  return {
    src: `${project.image}&width=480`,
    srcSet: widths.map((width) => `${project.image}&width=${width} ${width}w`).join(", "),
    sizes,
    alt: "",
    width: 480,
    height: 300,
    loading: "lazy",
    decoding: "async",
  } as const;
}
