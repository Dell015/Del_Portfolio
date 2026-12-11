import type { NextConfig } from "next";

/**
 * Baseline security headers. A strict Content-Security-Policy is deliberately not
 * set here: Next.js inlines small scripts, so a CSP needs per-request nonces and is
 * best added together with a report-only trial. See docs/review/QA-REPORT.md.
 */
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), interest-cohort=()" },
];

const nextConfig: NextConfig = {
  // Don't advertise the framework in every response.
  poweredByHeader: false,
  // This folder is the project root. Without this, a stray package-lock.json higher up
  // (in the user folder) makes Turbopack guess the wrong root and print a warning.
  turbopack: { root: process.cwd() },
  // Which commit is live and when it was built, for the footer ("This build"). Vercel
  // sets VERCEL_GIT_COMMIT_SHA during its builds; locally both stay empty.
  env: {
    NEXT_PUBLIC_BUILD_SHA: process.env.VERCEL_GIT_COMMIT_SHA ?? "",
    NEXT_PUBLIC_BUILD_TIME: process.env.VERCEL_GIT_COMMIT_SHA ? new Date().toISOString() : "",
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
