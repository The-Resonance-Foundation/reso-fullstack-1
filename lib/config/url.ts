const PRODUCTION_URL = "https://theresonancefoundation.org"

/** True when a configured URL points at a local dev server. */
function isLocal(url: string | undefined): boolean {
  return Boolean(url && /localhost|127\.0\.0\.1/.test(url))
}

/** Base URL for links in sign-in emails. */
export function getAuthBaseUrl() {
  const configured = process.env.NEXT_PUBLIC_SITE_URL

  if (process.env.NODE_ENV === "development") {
    if (configured && isLocal(configured)) return configured
    return "http://localhost:3000"
  }

  return publicSiteUrl()
}

/**
 * The address people see, for emails and search engines. A missing or
 * localhost setting falls back to the real domain so it never leaks out.
 */
export function publicSiteUrl() {
  const configured = process.env.NEXT_PUBLIC_SITE_URL
  return !configured || isLocal(configured) ? PRODUCTION_URL : configured.replace(/\/$/, "")
}

/**
 * The link in sign-in emails. It opens a page with a button rather than acting
 * at once, so mail scanners that open every link don't use it up.
 */
export function confirmLinkUrl({
  tokenHash,
  type,
  next,
}: {
  tokenHash: string
  type: string
  next: string
}) {
  const query = new URLSearchParams({ token_hash: tokenHash, type, next })
  return `${getAuthBaseUrl()}/auth/confirm?${query}`
}
