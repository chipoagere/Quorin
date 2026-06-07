/** @type {import('next').NextConfig} */

// Baseline security headers applied to every response. Note: a strict
// Content-Security-Policy is intentionally NOT set here — the app ships inline
// bootstrap scripts (theme + sidebar) that would need nonces. Adding a nonced
// CSP is a CTO follow-up (see docs/CTO-HANDOFF.md).
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-DNS-Prefetch-Control", value: "on" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  // HSTS only takes effect over HTTPS; harmless locally. 2 years, preload-ready.
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Pin the tracing root to this project (a lockfile in the home dir otherwise
  // makes Next infer the wrong workspace root).
  outputFileTracingRoot: process.cwd(),
  experimental: {
    serverActions: {
      bodySizeLimit: "2mb",
    },
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
