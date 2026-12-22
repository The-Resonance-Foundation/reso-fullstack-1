import * as Sentry from "@sentry/nextjs"
import { sentryOptions } from "@/lib/sentry"

if (sentryOptions.dsn) {
  Sentry.init({
    ...sentryOptions,
    // Cloudflare Turnstile's third-party script reports transient client
    // errors (e.g. 300010 on some mobile browsers). The widget resets itself
    // and recovers, so paging on every mobile hiccup is noise.
    ignoreErrors: [/\[Cloudflare Turnstile\]/],
  })
}

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart
