import type { Metadata } from "next"
import Link from "next/link"
import { DonatePicker } from "@/components/site/donate-picker"
import { ExternalLink, LineList, Mark, PageHero } from "@/components/site/ui"
import { siteConfig } from "@/lib/config/site"
import { routes } from "@/lib/routes"

export const metadata: Metadata = {
  title: "Donate",
  description: "Your generosity helps us provide free music education to students who need it most.",
  alternates: { canonical: routes.donate },
}

const impact = [
  {
    title: "Scholarships",
    body: "Financial aid for students who cannot afford lessons or materials.",
  },
  {
    title: "Instruments and equipment",
    body: "Instruments for students who do not have access to one.",
  },
  {
    title: "Community programs",
    body: "Performances and events that bring music to the community.",
  },
]

export default function DonatePage() {
  const { email, social } = siteConfig.links

  return (
    <>
      <PageHero
        dark
        page="Donate"
        title={
          <>
            Every pledge keeps the <Mark>music playing.</Mark>
          </>
        }
        lede="Your generosity helps us provide free music education to the students who need it most. Supporters have raised $25,000+ for music education so far, and our Fan Pledge fundraiser runs January 9 to February 6, 2027."
        photo={{
          file: "home/holiday-sax-duo.webp",
          alt: "Two student saxophonists in holiday hats performing at Stonebriar Centre",
          position: "60% 40%",
        }}
      >
        <a className="rf-btn rf-btn-gold" href="#gift">
          Choose your gift
        </a>
      </PageHero>

      <section id="gift" className="rf-section">
        <div className="rf-wrap rf-split">
          <div className="rf-copy">
            <h2 className="rf-h2">What your gift does.</h2>
            <p>
              Every donation, no matter the size, helps make music education accessible to all. Pick
              an amount to see its impact, then finish securely on PayPal.
            </p>
            <p>
              The Resonance Foundation is a 501(c)(3) nonprofit. Donations are tax-deductible to the
              extent allowed by law.
            </p>
            <LineList items={impact} />
          </div>
          <DonatePicker />
        </div>
      </section>

      <section className="rf-section rf-stone">
        <div className="rf-wrap rf-stack">
          <h2 className="rf-h2">Not ready to give? Help another way.</h2>
          <div className="rf-grid-4">
            <div className="rf-item">
              <h3>Join our team</h3>
              <p>Tutor, volunteer or join leadership and give your time.</p>
              <Link className="rf-tl" href={routes.join}>
                Join as staff
              </Link>
            </div>
            <div className="rf-item">
              <h3>Partner with us</h3>
              <p>Businesses can sponsor an event, a chapter or a whole season.</p>
              <Link className="rf-tl" href={`${routes.getInvolved}#sponsors`}>
                Become a partner
              </Link>
            </div>
            <div className="rf-item">
              <h3>Donate an instrument</h3>
              <p>Have an instrument sitting in a closet? A student could use it.</p>
              <Link className="rf-tl" href={`${routes.contact}?topic=instrument`}>
                Offer an instrument
              </Link>
            </div>
            <div className="rf-item">
              <h3>Spread the word</h3>
              <p>Follow us and share our posts with families who could use free lessons.</p>
              <ExternalLink className="rf-tl" href={social.instagram.url}>
                Follow on Instagram
              </ExternalLink>
            </div>
          </div>
        </div>
      </section>

      <section className="rf-section">
        <div className="rf-wrap rf-faq">
          <h2 className="rf-h2">Giving, explained.</h2>
          <div>
            <details>
              <summary>Where does my donation go?</summary>
              <p>
                Gifts fund scholarships, instruments and equipment, and community programs like
                clinics, Lead To Succeed and performances.
              </p>
            </details>
            <details>
              <summary>Is my donation tax-deductible?</summary>
              <p>
                Yes, to the extent allowed by law. The Resonance Foundation is a 501(c)(3) nonprofit
                organization. Keep your PayPal receipt for your records, and ask a tax advisor about
                your own situation.
              </p>
            </details>
            <details>
              <summary>Can I get a receipt?</summary>
              <p>
                Yes. Email us at <a href={email.mailto}>{email.address}</a> if you need a receipt or
                details about the foundation for your records.
              </p>
            </details>
            <details>
              <summary>Can my company match my gift?</summary>
              <p>
                Many employers match charitable gifts. Ask your HR team, and email us if they need
                any details from the foundation.
              </p>
            </details>
          </div>
        </div>
      </section>
    </>
  )
}
