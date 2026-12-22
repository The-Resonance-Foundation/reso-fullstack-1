import type { BrowserOptions, Event } from "@sentry/nextjs"

/** Sign-in pages keep one-time tokens after the ? or #. */
const AUTH_PAGE_DETAILS =
  /(\/(?:auth|login|set-password|forgot-password)\b[^\s?#"']*)[?#][^\s"']*/gi
const SECRET_PARAMS =
  /\b(access_token|refresh_token|token_hash|token|code|email|password)=[^&#\s"']*/gi
const EMAILS = /[\w.+-]+(?:@|%40)[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}/gi

export function scrubText(text: string) {
  return text
    .replace(AUTH_PAGE_DETAILS, "$1")
    .replace(SECRET_PARAMS, "$1=[removed]")
    .replace(EMAILS, "[email]")
}

function scrub<T>(value: T): T {
  if (typeof value === "string") return scrubText(value) as T
  if (Array.isArray(value)) return value.map(scrub) as T
  if (value && Object.getPrototypeOf(value) === Object.prototype) {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, scrub(item)])
    ) as T
  }
  return value
}

/**
 * Takes sign-in tokens, email addresses and form contents out of a report.
 * Request bodies hold passwords, so only the method, page and browser stay.
 */
export function scrubEvent<T extends Event>(event: T): T {
  const { request, exception } = event
  const browser = Object.entries(request?.headers ?? {}).filter(
    ([name]) => name.toLowerCase() === "user-agent"
  )

  return {
    ...event,
    message: scrub(event.message),
    transaction: scrub(event.transaction),
    breadcrumbs: scrub(event.breadcrumbs),
    contexts: scrub(event.contexts),
    extra: scrub(event.extra),
    spans: scrub(event.spans),
    request: request && {
      method: request.method,
      url: request.url && scrubText(request.url),
      headers: Object.fromEntries(browser),
    },
    exception: exception && {
      ...exception,
      values: exception.values?.map((item) => ({ ...item, value: scrub(item.value) })),
    },
  }
}

/** Off unless listed: the SDK records nearly everything when this is unset. */
const dataCollection: BrowserOptions["dataCollection"] = {
  userInfo: false,
  cookies: false,
  httpHeaders: { request: { allow: ["user-agent"] }, response: false },
  httpBodies: [],
  urlQueryParams: false,
  databaseQueryData: false,
  queues: false,
  stackFrameVariables: false,
}

export const sentryOptions = {
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  tracesSampleRate: 0.1,
  dataCollection,
  // Whole transactions, so beforeSendTransaction sees everything that leaves.
  traceLifecycle: "static" as const,
  beforeSend: scrubEvent,
  beforeSendTransaction: scrubEvent,
}
