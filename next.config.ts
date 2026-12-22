import type { NextConfig } from "next"
import { withSentryConfig } from "@sentry/nextjs/config"

const contentSecurityPolicy = [
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "object-src 'none'",
  "form-action 'self'",
].join("; ")

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000" },
]

const nextConfig: NextConfig = {
  // Certificate fonts and logo are read from disk at runtime, so they have to
  // be traced into the serverless bundle on Vercel.
  outputFileTracingIncludes: {
    "/**": ["./lib/pdf/assets/**/*"],
  },
  headers: async () => [{ source: "/:path*", headers: securityHeaders }],
}

// Source maps upload only when SENTRY_AUTH_TOKEN is present at build time.
export default withSentryConfig(nextConfig, {
  org: "the-resonance-foundation",
  project: "resonance-portal",
  silent: true,
})
