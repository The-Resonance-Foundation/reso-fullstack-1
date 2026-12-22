import Link from "next/link"
import { Brand } from "@/components/site/brand"
import { Field } from "@/components/site/field"
import { SiteForm } from "@/components/site/site-form"
import { ExternalLink } from "@/components/site/ui"
import { siteConfig } from "@/lib/config/site"
import { routes } from "@/lib/routes"

export function SiteFooter({ isAuthenticated }: { isAuthenticated: boolean }) {
  const { links } = siteConfig
  const columns = [
    {
      title: "Foundation",
      links: [
        ["Our story", routes.about],
        ["News", routes.news],
        ["FAQ", routes.faq],
        ["Contact", routes.contact],
      ],
    },
    {
      title: "Programs",
      links: [
        ["Music lessons", routes.programs],
        ["Chapters", routes.chapters],
        ["Lead To Succeed", `${routes.programs}#lead`],
        ["Region clinics", `${routes.programs}#clinics`],
        ["2027 season", routes.events],
      ],
    },
    {
      title: "Get involved",
      links: [
        ["Enroll", routes.enroll],
        ["Join our team", routes.join],
        ["Start a chapter", `${routes.chapters}#start`],
        ["Sponsor", `${routes.getInvolved}#sponsors`],
        ["Donate", routes.donate],
        isAuthenticated
          ? ["Dashboard", routes.portal.dashboard]
          : ["Log In", routes.auth.login],
      ],
    },
  ]

  return (
    <footer id="footer" className="rf-footer">
      <div className="rf-wrap rf-stack">
        <div className="rf-newsletter">
          <h2>Clinic dates, camp registration and chapter news, straight to your inbox.</h2>
          <SiteForm
            kind="newsletter"
            className="rf-newsletter-form"
            buttonClassName="rf-btn-gold"
            submitLabel="Subscribe"
            success="Thanks, you're on the list."
          >
            <Field
              label="Email address"
              name="Email"
              type="email"
              autoComplete="email"
              placeholder="you@email.com"
            />
          </SiteForm>
        </div>
        <div className="rf-footer-cols">
          <div className="rf-footer-brand">
            <Brand />
            <p>{siteConfig.footerBlurb}</p>
          </div>
          {columns.map((column) => (
            <div key={column.title}>
              <h3>{column.title}</h3>
              <ul>
                {column.links.map(([label, href]) => (
                  <li key={label}>
                    <Link href={href}>{label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div>
            <h3>Connect</h3>
            <ul>
              <li>
                <a href={links.email.mailto}>{links.email.address}</a>
              </li>
              <li>
                <ExternalLink href={links.social.instagram.url}>Instagram</ExternalLink>
              </li>
              <li>
                <ExternalLink href={links.social.facebook.url}>Facebook</ExternalLink>
              </li>
            </ul>
          </div>
        </div>
        <p className="rf-footer-word" aria-hidden="true">
          RESONANCE
        </p>
        <div className="rf-footer-end">
          <span>
            &copy; {new Date().getFullYear()} The Resonance Foundation. {siteConfig.footerCredit}.
          </span>
          <nav aria-label="Legal">
            <Link href={routes.privacy}>Privacy</Link>
            <Link href={routes.terms}>Terms</Link>
          </nav>
        </div>
      </div>
    </footer>
  )
}
