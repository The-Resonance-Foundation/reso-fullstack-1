"use client"

import { Analytics } from "@vercel/analytics/next"
import { isPrivatePath } from "@/lib/analytics/private-paths"

/**
 * Counts visits to the public pages, without cookies. Only the page's own
 * address is sent, never what follows the "?".
 */
export function VisitorStats() {
  return (
    <Analytics
      beforeSend={(event) => {
        const { origin, pathname } = new URL(event.url)
        return isPrivatePath(pathname) ? null : { ...event, url: origin + pathname }
      }}
    />
  )
}
