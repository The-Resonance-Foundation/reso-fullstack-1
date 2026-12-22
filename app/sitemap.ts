import type { MetadataRoute } from "next"
import { publicSiteUrl } from "@/lib/config/url"
import { routes } from "@/lib/routes"

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    routes.home,
    routes.about,
    routes.programs,
    routes.chapters,
    routes.events,
    routes.news,
    routes.getInvolved,
    routes.enroll,
    routes.enrollParent,
    routes.join,
    routes.donate,
    routes.faq,
    routes.contact,
    routes.privacy,
    routes.terms,
  ].map((path) => ({ url: publicSiteUrl() + path }))
}
