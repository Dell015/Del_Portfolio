import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { ModeProvider } from "@/components/mode/ModeProvider";
import { SmoothScroll } from "@/components/SmoothScroll";
import { Nav } from "@/components/Nav";
import { PageTransition } from "@/components/PageTransition";
import Script from "next/script";
import { VisitCounter } from "@/components/visitors/VisitCounter";
import { AskRandel } from "@/components/chat/AskRandel";
import { contact, site } from "@/lib/content/site";
import { SITE_URL } from "@/lib/siteUrl";
import "./globals.css";

/*
 * Fonts are self-hosted (src/app/fonts) so the site never waits on, or breaks
 * because of, a third-party font request. Four families, each with one job:
 *   Space Grotesk  , headings / display
 *   Inter          , body copy
 *   JetBrains Mono , labels, metadata, code-ish details
 *   Instrument Serif, quiet italic accents (quotes, taglines)
 */
const spaceGrotesk = localFont({
  src: "./fonts/space-grotesk-latin-wght-normal.woff2",
  variable: "--font-display",
  weight: "300 700",
  display: "swap",
});

const inter = localFont({
  src: "./fonts/inter-latin-wght-normal.woff2",
  variable: "--font-body",
  weight: "100 900",
  display: "swap",
});

const jetbrainsMono = localFont({
  src: "./fonts/jetbrains-mono-latin-wght-normal.woff2",
  variable: "--font-mono",
  weight: "100 800",
  display: "swap",
});

const instrumentSerif = localFont({
  src: [
    { path: "./fonts/instrument-serif-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "./fonts/instrument-serif-latin-400-italic.woff2", weight: "400", style: "italic" },
  ],
  variable: "--font-serif",
  display: "swap",
});

const TITLE = "Randel Serafica | Full-Stack Developer";
const DESCRIPTION =
  "Randel Serafica is a full-stack developer and Computer Science student from the Philippines, building web and mobile apps with Next.js, React, TypeScript and Supabase.";

export const metadata: Metadata = {
  ...(SITE_URL ? { metadataBase: new URL(SITE_URL) } : {}),
  alternates: { canonical: "/" },
  title: { default: TITLE, template: "%s | Randel Serafica" },
  description: DESCRIPTION,
  applicationName: "Randel Serafica | Portfolio",
  authors: [{ name: site.name, url: contact.github }],
  keywords: [
    "Randel Serafica",
    "full-stack developer",
    "web developer",
    "Philippines",
    "Next.js",
    "React Native",
    "portfolio",
  ],
  openGraph: {
    type: "profile",
    title: TITLE,
    description: DESCRIPTION,
    siteName: "Randel Serafica",
    locale: "en_PH",
    firstName: "Randel",
    lastName: "Serafica",
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#0F0F0F",
  colorScheme: "dark",
};

/** Structured data so search engines and AI tools can read who this is without running the page. */
const personJsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: site.name,
  jobTitle: "Full-Stack Developer",
  description: DESCRIPTION,
  email: `mailto:${contact.email}`,
  ...(SITE_URL ? { url: SITE_URL } : {}),
  sameAs: [contact.github, contact.linkedin, contact.facebook],
  address: {
    "@type": "PostalAddress",
    addressCountry: "PH",
  },
  alumniOf: {
    "@type": "CollegeOrUniversity",
    name: "University of Saint Louis Tuguegarao",
  },
  knowsAbout: [
    "Full-stack development",
    "React",
    "Next.js",
    "TypeScript",
    "Python",
    "React Native",
    "Supabase",
    "PostgreSQL",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${spaceGrotesk.variable} ${inter.variable} ${jetbrainsMono.variable} ${instrumentSerif.variable} h-full antialiased`}
    >
      <body className="h-full overflow-hidden">
        {/* Runs before the page paints: on a desktop-sized screen the full experience will
            replace the light page, so hide the light page now instead of flashing it.
            The query must match DESKTOP_QUERY in lib/store/mode.ts. Without JS nothing is hidden. */}
        {/* Without JS nothing animates in, so show everything that would have. */}
        <noscript>
          <style>{"[data-reveal]{opacity:1!important;transform:none!important}"}</style>
        </noscript>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{if(matchMedia('(min-width: 1024px)').matches&&!matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.dataset.view='full'}catch(e){}",
          }}
        />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-text focus:px-4 focus:py-2 focus:font-[family-name:var(--font-display)] focus:text-sm focus:font-semibold focus:text-bg"
        >
          Skip to content
        </a>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd).replace(/</g, "\\u003c") }}
        />
        <ModeProvider>
          <SmoothScroll>
            <Nav />
            {children}
          </SmoothScroll>
        <PageTransition />
        </ModeProvider>
        {/* Vercel Web Analytics: page views only, no cookies, nothing personal. The script
            only exists on Vercel deployments, so it isn't loaded in local dev. */}
        {process.env.VERCEL === "1" && <Script src="/_vercel/insights/script.js" strategy="afterInteractive" />}
        {/* The public visitor counter (see app/api/visit). */}
        <VisitCounter />
        {/* "Randel's AI", the portfolio chat (see app/api/chat). Only when it's switched on,
            and always in local dev so its look can be worked on (the API then says it's off). */}
        {(process.env.CHAT_ENABLED === "true" || process.env.NODE_ENV === "development") && <AskRandel />}
      </body>
    </html>
  );
}
