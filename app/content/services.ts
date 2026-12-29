// Everything the services page says, in one place.

export type Service = {
  /** What the form sends, and what the list shows. */
  name: string;
  price?: string;
  timeline?: string;
  for: string;
  includes?: string;
};

export const STORE_BUILD = "Store builds";
export const NOT_SURE = "Not sure yet";

export const SERVICES: readonly Service[] = [
  {
    name: "Fix Sprint",
    price: "From $150",
    timeline: "2 to 3 days",
    for: "For stores with 1 to 3 theme bugs or small changes.",
    includes:
      "Diagnosis, fixes on a copy of your theme, testing on mobile and desktop, and a short note on what changed.",
  },
  {
    name: "Custom sections",
    price: "From $250",
    timeline: "About 1 week",
    for: "For stores that need 3 to 5 new sections the theme doesn’t have, such as size guides, comparison tables, bundles or FAQs.",
    includes: "Sections you can edit in the theme editor, built to match your design and tested on mobile.",
  },
  {
    name: STORE_BUILD,
    price: "Quoted per project",
    timeline: "2 to 5 weeks, depending on the starting point",
    for: "For new stores and stores moving to Shopify.",
    includes:
      "Theme setup, pages, collections, navigation, payments, shipping, taxes, apps, SEO basics, 2 review rounds, launch, training and 14 days of fixes.",
  },
  {
    name: "Custom apps",
    price: "Quoted per project",
    timeline: "Quoted per scope",
    for: "For merchants and agencies that need features no app store app covers, including B2B and Shopify Plus work.",
    includes: "Scoping, build, testing and hand-over with documentation. Theme app extensions too.",
  },
  {
    name: "Care plan",
    price: "From $100 a month",
    timeline: "Monthly, cancel anytime",
    for: "For stores that want a developer on call after launch.",
    includes:
      "A set number of small changes each month, app and theme update checks, and priority replies.",
  },
  {
    name: NOT_SURE,
    for: "Tell me what you need, and I’ll suggest the right scope.",
  },
];

export const WHO_CHOICES = ["Merchant", "Agency", "Other"] as const;
export const BUDGET_CHOICES = [
  "Under $500",
  "$500 to $1,500",
  "$1,500 to $3,000",
  "$3,000 or more",
  "Not sure",
] as const;
/** Only asked for a store build. */
export const START_CHOICES = [
  "I have a brand kit",
  "I need a brand kit",
  "I want a custom design",
  "I’m moving to Shopify",
] as const;

export const NEXT_STEPS = [
  { title: "30-minute call", text: "We go through what you sell, what you need and when you want to launch." },
  { title: "Fixed quote", text: "You get the scope, timeline and price in writing within 48 hours." },
  { title: "Build and review", text: "I build while you review, with 2 rounds of changes included." },
  {
    title: "Launch and training",
    text: "We launch together, and I record a short training call so your team can run the store.",
  },
  {
    title: "14 days of support",
    text: "Anything I built that doesn’t work as agreed is fixed for free.",
  },
] as const;

export const QUESTIONS = [
  {
    question: "Do you work with agencies?",
    answer:
      "Yes. I can work under your brand on theme, app and store builds, and follow your project tools and process.",
  },
  {
    question: "Who owns the store?",
    answer:
      "You do. I build a new store in your name and transfer it to you at launch. You choose your Shopify plan and pay Shopify directly.",
  },
  {
    question: "How do payments work?",
    answer:
      "Prices are in US dollars. Fixed-price projects are 50% to start and 50% before launch. Care plans are billed monthly.",
  },
  {
    question: "What do I need to prepare?",
    answer:
      "Your product details and photos, your policies, your logo files if you have them, and access to your domain. I send a checklist after the call.",
  },
  {
    question: "How many changes are included?",
    answer: "Two rounds of review on every project. Extra changes are quoted before I start them.",
  },
  {
    question: "Do you use AI?",
    answer:
      "Yes, for routine parts of the work such as first drafts of code and content. Every line is reviewed and tested by me before you see it.",
  },
  {
    question: "What time zone are you in?",
    answer:
      "Manila (UTC+8). I overlap with Australian business hours and US evenings, and I reply within one business day.",
  },
] as const;
