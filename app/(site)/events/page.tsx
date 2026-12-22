import type { Metadata } from "next"
import Link from "next/link"
import { EventList } from "@/components/site/event-list"
import { ExternalLink, Mark, PageHero, SeasonYear } from "@/components/site/ui"
import { siteConfig } from "@/lib/config/site"
import { routes } from "@/lib/routes"

export const metadata: Metadata = {
  title: "2027 Season",
  description:
    "Clinics, camp, concerts and our winter fundraiser: every date on The Resonance Foundation's 2027 calendar.",
  alternates: { canonical: routes.events },
}

export default function EventsPage() {
  const { instagram } = siteConfig.links.social

  return (
    <>
      <PageHero
        dark
        page="2027 Season"
        title={
          <>
            The 2027 <Mark>season.</Mark>
          </>
        }
        lede="Clinics, camp, concerts and our winter fundraiser. Here is everything on the calendar, with more dates added as they are confirmed."
        photo={{
          file: "home/flute-choir-stonebriar.webp",
          alt: "Smiling student flutists holding their flutes and music at a holiday performance",
          position: "50% 35%",
        }}
      >
        <a className="rf-btn rf-btn-gold" href="#calendar">
          See the calendar
        </a>
        <a className="rf-btn rf-btn-light" href="#footer">
          Get event alerts
        </a>
      </PageHero>

      <section id="calendar" className="rf-section rf-has-year">
        <SeasonYear />
        <div className="rf-wrap rf-stack">
          <h2 className="rf-h2">Every date, in one place.</h2>
          <EventList />
        </div>
      </section>

      <section className="rf-section rf-stone">
        <div className="rf-wrap rf-split">
          <div className="rf-item">
            <h3>Never miss a date</h3>
            <p>
              Clinic dates and camp registration often open on short notice. Join the newsletter at
              the bottom of this page, or follow us on Instagram.
            </p>
            <ExternalLink className="rf-tl" href={instagram.url}>
              Follow {instagram.handle}
            </ExternalLink>
          </div>
          <div className="rf-item">
            <h3>Want us at your event?</h3>
            <p>
              Senior centers, schools, festivals and businesses can book student musicians for
              performances.
            </p>
            <Link className="rf-tl" href={`${routes.contact}?topic=performance`}>
              Request a performance
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}
