// Everything the home page says, in one place. Change the words here, not in the components.

// Pages that are not built in Hydrogen yet open on the live Liquid site. When a page exists
// here, change its link to a plain path.
const LIVE_SITE = "https://jamen.cloud";

export const EMAIL = "connect@jamen.cloud";
export const LINKEDIN = "https://linkedin.com/in/jjjamen";
export const GITHUB = "https://github.com/jj-jamen";

export const BLOG_HANDLE = "tldr";
export const BLOG_URL = `${LIVE_SITE}/blogs/${BLOG_HANDLE}`;

export type NavLink = { label: string; href: string; external?: boolean };

export const NAV: readonly NavLink[] = [
  { label: "Projects", href: `${LIVE_SITE}/pages/projects` },
  { label: "About", href: `${LIVE_SITE}/pages/about-john-jeffrey-jamen` },
  { label: "Services", href: `${LIVE_SITE}/pages/services` },
  { label: "GitHub", href: GITHUB, external: true },
];

export const SERVICES_URL = `${LIVE_SITE}/pages/services`;

export const FEATURES = [
  {
    title: "Custom apps",
    text: "Features no app store app covers, including B2B and Shopify Plus work.",
  },
  {
    title: "Theme sections and blocks",
    text: "Size guides, comparison tables, bundles, FAQs. Your team edits them in the theme editor.",
  },
  {
    title: "Store builds",
    text: "New stores and moves to Shopify, from theme setup to launch, with 14 days of fixes after.",
  },
  {
    title: "Fix Sprint",
    text: "One to three theme bugs or small changes, done in 2 to 3 days. From $150.",
  },
  {
    title: "Care plan",
    text: "A developer on call after launch. From $100 a month, cancel anytime.",
  },
] as const;

const FILES = "https://cdn.shopify.com/s/files/1/0662/8379/8749/files";

export const PROJECTS = [
  {
    name: "Gearlab",
    kind: "Shopify Plus B2B app",
    image: `${FILES}/gearlab-01-landing.jpg?v=1797038559`,
    href: `${LIVE_SITE}/pages/project-gearlab`,
  },
  {
    name: "Bagwis Coffee Roasters",
    kind: "Concept coffee store",
    image: `${FILES}/bagwis-01-home.jpg?v=1797991113`,
    href: `${LIVE_SITE}/pages/project-bagwis`,
  },
  {
    name: "Habi & Hem",
    kind: "Concept fashion store",
    image: `${FILES}/habi-hem-01-home.jpg?v=1798079846`,
    href: `${LIVE_SITE}/pages/project-habi-hem`,
  },
  {
    name: "Hamog Skin",
    kind: "Concept skincare store",
    image: `${FILES}/hamog-skin-01-home.jpg?v=1798410019`,
    href: `${LIVE_SITE}/pages/project-hamog-skin`,
  },
  {
    name: "Sigla Labs",
    kind: "Concept sports nutrition store",
    image: `${FILES}/sigla-labs-01-home.jpg?v=1798425714`,
    href: `${LIVE_SITE}/pages/project-sigla-labs`,
  },
  {
    name: "Kiln & Narra",
    kind: "Concept homeware store",
    image: `${FILES}/kiln-narra-01-home.jpg?v=1798445894`,
    href: `${LIVE_SITE}/pages/project-kiln-narra`,
  },
] as const;

// The demo window: pick three coffees, get 10% off.
export const BUNDLE_SIZE = 3;
export const BUNDLE_DISCOUNT = 0.1;
export const BUNDLE_ITEMS = [
  { id: "atok", name: "Atok Highland", price: 560 },
  { id: "sagada", name: "Sagada Pine Ridge", price: 600 },
  { id: "apo", name: "Mt. Apo Volcanic", price: 620 },
  { id: "barako", name: "Batangas Barako", price: 520 },
] as const;

export type CodeTab = { id: string; label: string; file: string; code: string };

export const CODE_TABS: readonly CodeTab[] = [
  {
    id: "block",
    label: "Theme block",
    file: "blocks/bundle-builder.liquid",
    code: `{% # "Can you build a bundle builder for our product page?" %}
{% assign size = block.settings.size %}

<bundle-builder
  data-size="{{ size }}"
  {{ block.shopify_attributes }}
>
  {% for item in block.settings.products %}
    {% assign variant = item.selected_or_first_available_variant %}
    <label>
      <input
        type="checkbox"
        value="{{ variant.id }}"
        {% unless variant.available %}disabled{% endunless %}
      >
      {{ item.title | escape }}
      <span>{{ variant.price | money }}</span>
    </label>
  {% endfor %}

  <button type="button" disabled>Pick {{ size }} more</button>
</bundle-builder>

<script src="{{ 'bundle-builder.js' | asset_url }}" defer></script>

{% schema %}
{
  "name": "Bundle builder",
  "settings": [
    {
      "type": "product_list",
      "id": "products",
      "label": "Products",
      "limit": 8
    },
    {
      "type": "range",
      "id": "size",
      "label": "Items in a bundle",
      "min": 2,
      "max": 5,
      "step": 1,
      "default": 3
    }
  ],
  "presets": [{ "name": "Bundle builder" }]
}
{% endschema %}`,
  },
  {
    id: "script",
    label: "JavaScript",
    file: "assets/bundle-builder.js",
    code: `class BundleBuilder extends HTMLElement {
  connectedCallback() {
    this.size = Number(this.dataset.size);
    this.button = this.querySelector("button");
    this.addEventListener("change", () => this.update());
    this.button.addEventListener("click", () => this.add());
  }

  get picked() {
    return [...this.querySelectorAll("input:checked")];
  }

  update() {
    const left = this.size - this.picked.length;
    this.button.disabled = left !== 0;
    this.button.textContent =
      left > 0 ? \`Pick \${left} more\`
      : left < 0 ? \`Remove \${-left}\`
      : "Add bundle";
  }

  async add() {
    const items = this.picked.map((input) => ({
      id: Number(input.value),
      quantity: 1,
      properties: { _bundle: "yes" },
    }));

    const response = await fetch("/cart/add.js", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items }),
    });

    this.button.textContent = response.ok ? "Added" : "Try again";
  }
}

customElements.define("bundle-builder", BundleBuilder);`,
  },
  {
    id: "discount",
    label: "Discount",
    file: "extensions/bundle/src/run.js",
    code: `// Shopify Function: 10% off once the cart holds a full bundle
const SIZE = 3;

export function cartLinesDiscountsGenerateRun({ cart }) {
  const lines = cart.lines.filter((line) => line.bundle?.value === "yes");
  const count = lines.reduce((sum, line) => sum + line.quantity, 0);

  if (count < SIZE) return { operations: [] };

  return {
    operations: [
      {
        productDiscountsAdd: {
          selectionStrategy: "FIRST",
          candidates: [
            {
              message: "Bundle and save",
              targets: lines.map((line) => ({ cartLine: { id: line.id } })),
              value: { percentage: { value: 10 } },
            },
          ],
        },
      },
    ],
  };
}`,
  },
  {
    id: "query",
    label: "GraphQL",
    file: "extensions/bundle/src/run.graphql",
    code: `# What the discount needs to know about the cart
query Input {
  cart {
    lines {
      id
      quantity
      bundle: attribute(key: "_bundle") {
        value
      }
    }
  }
}`,
  },
];
