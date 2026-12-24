/**
 * Smaller builds: landing pages, portfolios and business sites. Not the big projects
 * (those are the planets). Each one is a node orbiting the sun in the project solar
 * system (the sun is Randel). Newest first.
 *
 * To add one, copy this into the list:
 *
 *   {
 *     slug: "cafe-landing",                 // unique, lowercase, no spaces
 *     title: "Café landing page",           // what you built, in plain words
 *     client: "Local café",        // who it's for (a name only if they're OK with it)
 *     year: "2026",
 *     kind: "Landing page",                 // Landing page · Portfolio · Business site · Event site
 *     tag: "Commission",                    // optional: Commission · Concept · Own project · Volunteer
 *     role: "Lead front end, team of 3",    // optional: only if you didn't build it alone
 *     summary: "One or two sentences: what it is and what's on it.",
 *     stack: ["Next.js", "Tailwind CSS"],   // optional
 *     url: "https://...",
 *   },
 */

export interface Site {
  slug: string;
  title: string;
  client: string;
  year: string;
  kind: string;
  /** How it came about, e.g. "Commission", "Concept", "Own project". */
  tag?: string;
  /** My part, when it wasn't a solo build, e.g. "Lead front end, team of 5". */
  role?: string;
  summary: string;
  stack?: string[];
  url?: string;
  /** A screenshot of the site for the phone cards (16:10, in public/). */
  shot?: string;
}

export const sites: Site[] = [
  {
    slug: "franciscos-coffee",
    title: "Francisco's Coffee House",
    client: "Café",
    year: "2026",
    kind: "Business site",
    tag: "Concept",
    summary:
      "Concept site for a single café: a bicycle intro, the full menu with a printable menu card, the café itself, rewards and how to visit. Unconfirmed prices and hours say \"to confirm\".",
    stack: ["Next.js", "TypeScript"],
    url: "https://fransiscos-coffee.vercel.app",
  },
  {
    slug: "black-bear",
    title: "Black Bear Kitchen + Coffee",
    client: "Café with seven branches",
    year: "2026",
    kind: "Business site",
    tag: "Concept",
    summary:
      "Concept site for a café chain: searchable menu, a map of the branches, a demo loyalty club and a demo owner workspace. Demo data only.",
    stack: ["Next.js", "TypeScript", "GSAP", "MapLibre"],
    url: "https://blackbear-site.vercel.app",
  },
  {
    slug: "maximilian-hotel",
    title: "The Maximilian Hotel",
    client: "Hotel",
    year: "2026",
    kind: "Business site",
    tag: "Concept",
    summary:
      "Unofficial redesign prototype for a hotel: homepage, rooms and a mock booking flow, built to load fast on phones. Nothing is booked or sent.",
    stack: ["Next.js", "TypeScript"],
    url: "https://maximilian-hotel-preview.vercel.app",
  },
  {
    slug: "torre-de-jardin",
    title: "Torre de Jardin",
    client: "Villas, resort & event place",
    year: "2026",
    kind: "Business site",
    tag: "Concept",
    summary:
      "Prototype site for a resort: villas, gallery, events and a booking request flow, plus an owner admin demo with rates, calendar, payments and Excel export. Demo data only.",
    stack: ["Next.js", "TypeScript", "GSAP"],
    url: "https://torre-de-hardin.vercel.app",
  },
  {
    slug: "aws-northbound",
    title: "AWS NorthBound",
    client: "AWS Student Community Day North 2026",
    year: "2026",
    kind: "Event site",
    role: "Lead front end, team of 5",
    summary:
      "Landing page for a one-day student cloud event at USLT: speakers, schedule, tickets, venue and FAQ.",
    url: "https://awsscdnorth.com",
    shot: "/sites/aws-northbound.webp",
  },
  {
    slug: "supreme-autospa",
    title: "Supreme AutoSpa",
    client: "Car wash & detailing shop",
    year: "2026",
    kind: "Business site",
    tag: "Concept",
    summary:
      "Site for a car care shop: services, gallery, reviews, location and hours, and an online quote request.",
    url: "https://supreme-auto-spa-kappa.vercel.app",
  },
  {
    slug: "karela-site",
    title: "Karela project site",
    client: "Karela (my thesis team)",
    year: "2026",
    kind: "Landing page",
    tag: "Own project",
    summary:
      "The public page for Karela while the app is in development: what it does, a browser demo, a waitlist and a survey.",
    url: "https://karela-phi.vercel.app",
  },
  {
    slug: "mark-rhaven",
    title: "Mark Rhaven Baligod",
    client: "Line cook & pastry chef",
    year: "2026",
    kind: "Portfolio",
    summary: "Online culinary portfolio: his experience, plated dishes and a way to get in touch.",
    url: "https://mark-rhaven.netlify.app",
  },
];
