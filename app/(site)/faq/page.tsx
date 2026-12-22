import type { Metadata } from "next"
import Link from "next/link"
import { GiveBox, Mark, PageHero } from "@/components/site/ui"
import { faq } from "@/content"
import { siteConfig } from "@/lib/config/site"
import { routes } from "@/lib/routes"

export const metadata: Metadata = {
  title: "FAQ",
  description: faq.pageSubtitle,
  alternates: { canonical: routes.faq },
}

export default function FaqPage() {
  return (
    <>
      <PageHero
        page="FAQ"
        title={
          <>
            Questions, <Mark>answered.</Mark>
          </>
        }
        lede="Everything students, families, tutors and supporters ask us most. Still stuck? We are one email away."
      />

      <section className="rf-section">
        <div className="rf-wrap rf-stack">
          {faq.sections.map((group) => (
            <div key={group.title} className="rf-faq">
              <h2>{group.title}</h2>
              <div>
                {group.items.map((item) => (
                  <details key={item.question}>
                    <summary>{item.question}</summary>
                    <p>{item.answer}</p>
                  </details>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <GiveBox title="Still have questions?" body={faq.cta.body}>
        <div className="rf-btn-row">
          <Link className="rf-btn rf-btn-gold" href={routes.contact}>
            Contact us
          </Link>
          <a className="rf-btn rf-btn-light" href={siteConfig.links.email.mailto}>
            Email us
          </a>
        </div>
      </GiveBox>
    </>
  )
}
