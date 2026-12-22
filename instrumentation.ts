import * as Sentry from "@sentry/nextjs"
import { sentryOptions } from "@/lib/sentry"

export async function register() {
  if (!sentryOptions.dsn) return
  Sentry.init({
    ...sentryOptions,
    // Expected during deployments: a browser holding a page from an older
    // deployment submits a server action that no longer exists in the new
    // one. The error page tells the visitor to refresh.
    ignoreErrors: ["Failed to find Server Action"],
  })
}

export const onRequestError = Sentry.captureRequestError
