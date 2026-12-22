"use client"

import { Analytics } from "@vercel/analytics/next"

/** Where addresses hold record ids, sign-in links or other private details. */
const PRIVATE = /^\/(dashboard|auth|login|signup|forgot-password|set-password)(\/|$)/

/**
 * Counts visits to the public pages, without cookies. Only the page's own
 * address is sent, never what follows the "?".
 */
export function VisitorStats() {
  return (
    <Analytics
      beforeSend={(event) => {
        const { origin, pathname } = new URL(event.url)
        return PRIVATE.test(pathname) ? null : { ...event, url: origin + pathname }
      }}
    />
  )
}
