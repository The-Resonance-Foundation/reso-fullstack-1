import type { Metadata } from "next"
import Link from "next/link"
import { SiteShell } from "@/components/site/shell"
import { Mark, PageHero } from "@/components/site/ui"
import { routes } from "@/lib/routes"

export const metadata: Metadata = { title: "Page not found" }

export default function NotFound() {
  return (
    <SiteShell>
      <PageHero
        page="Page not found"
        title={
          <>
            That note is <Mark>off the page.</Mark>
          </>
        }
        lede="The page you were looking for has moved or never existed. Try one of these instead."
      >
        <Link className="rf-btn rf-btn-navy" href={routes.home}>
          Back to home
        </Link>
        <Link className="rf-btn" href={routes.events}>
          2027 season
        </Link>
        <Link className="rf-btn" href={routes.contact}>
          Contact us
        </Link>
      </PageHero>
    </SiteShell>
  )
}
