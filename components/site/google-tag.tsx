"use client"

import { usePathname } from "next/navigation"
import { useEffect } from "react"
import { isPrivatePath } from "@/lib/analytics/private-paths"

const CONTAINER_ID = "GTM-M2KTS3JR"
const SCRIPT_ID = "rf-google-tag"

declare global {
  interface Window {
    dataLayer?: unknown[]
  }
}

function loadTag() {
  if (document.getElementById(SCRIPT_ID)) return
  const dataLayer = (window.dataLayer ??= [])
  // Tags added in Google's dashboard may measure, but not run their own code here.
  dataLayer.push({ "gtm.blocklist": ["customScripts"] })
  function gtag(..._args: unknown[]) {
    // Google's loader only reads the `arguments` object, not an array.
    // eslint-disable-next-line prefer-rest-params
    dataLayer.push(arguments)
  }
  gtag("js", new Date())

  const script = document.createElement("script")
  script.id = SCRIPT_ID
  script.async = true
  script.src = `https://www.googletagmanager.com/gtm.js?id=${CONTAINER_ID}`
  document.head.appendChild(script)
}

/** A link from a counted page into a private one has to start a fresh page. */
function leaveWithoutTag(event: MouseEvent) {
  if (!document.getElementById(SCRIPT_ID)) return
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  const link = (event.target as Element | null)?.closest?.("a[href]")
  if (!(link instanceof HTMLAnchorElement) || link.target === "_blank") return
  if (link.origin !== window.location.origin || !isPrivatePath(link.pathname)) return
  event.preventDefault()
  window.location.assign(link.href)
}

/**
 * Google's analytics tag, on the live public pages only. It never loads in the
 * portal or on sign-in pages, where it could read what people type.
 */
export function GoogleTag() {
  const pathname = usePathname()

  useEffect(() => {
    window.addEventListener("click", leaveWithoutTag, true)
    return () => window.removeEventListener("click", leaveWithoutTag, true)
  }, [])

  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return
    if (!isPrivatePath(pathname)) loadTag()
    // Reached a private page some other way while the tag was running.
    else if (document.getElementById(SCRIPT_ID)) window.location.reload()
  }, [pathname])

  return null
}
