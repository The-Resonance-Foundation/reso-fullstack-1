import type { MetadataRoute } from "next"
import { publicSiteUrl } from "@/lib/config/url"

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/dashboard", "/api/", "/auth/"] },
    sitemap: `${publicSiteUrl()}/sitemap.xml`,
  }
}
