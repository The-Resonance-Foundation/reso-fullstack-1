import type { Metadata } from "next"
import Link from "next/link"
import { Field } from "@/components/site/field"
import { SiteForm } from "@/components/site/site-form"
import { ExternalLink, Mark, PageHero } from "@/components/site/ui"
import { siteConfig } from "@/lib/config/site"
import { routes } from "@/lib/routes"

export const metadata: Metadata = {
  title: "Contact",
  description: "We would love to hear from you. Get in touch with The Resonance Foundation.",
  alternates: { canonical: routes.contact },
}

/** Keys are the ?topic= values other pages link with. */
const topics: Record<string, string> = {
  lessons: "Lessons and enrollment",
  clinics: "Region clinics",
  camp: "Lead To Succeed camp",
  chapter: "Chapters",
  leadership: "Officer applications",
  director: "Band director partnership",
  performance: "Performances",
  sponsor: "Sponsorship",
  instrument: "Donating an instrument",
  press: "Press",
  other: "Something else",
}

type ContactPageProps = { searchParams: Promise<{ topic?: string | string[] }> }

export default async function ContactPage({ searchParams }: ContactPageProps) {
  const { topic } = await searchParams
  const picked = Object.entries(topics).find(([key]) => key === topic)?.[1]
  const { email, social } = siteConfig.links

  return (
    <>
      <PageHero
        page="Contact"
        title={
          <>
            Let&apos;s make some <Mark>music</Mark> together.
          </>
        }
        lede="Questions about lessons, chapters, performances or partnerships? Send a note and an officer will get back to you."
      />

      <section className="rf-section">
        <div className="rf-wrap rf-split">
          <div className="rf-copy">
            <dl className="rf-lines">
              <div>
                <dt>Email</dt>
                <dd>
                  <a href={email.mailto}>{email.address}</a>
                </dd>
              </div>
              <div>
                <dt>Instagram</dt>
                <dd>
                  <ExternalLink href={social.instagram.url}>
                    {social.instagram.handle}
                  </ExternalLink>
                </dd>
              </div>
              <div>
                <dt>Facebook</dt>
                <dd>
                  <ExternalLink href={social.facebook.url}>
                    {social.facebook.name}
                  </ExternalLink>
                </dd>
              </div>
              <div>
                <dt>Where we work</dt>
                <dd>Dallas-Fort Worth, Texas</dd>
              </div>
              <div>
                <dt>Looking for something specific?</dt>
                <dd>
                  <Link href={routes.faq}>Read the FAQ</Link>,{" "}
                  <Link href={routes.enroll}>enroll in lessons</Link>,{" "}
                  <Link href={routes.join}>join our team</Link>,{" "}
                  <Link href={`${routes.chapters}#start`}>start a chapter</Link> or{" "}
                  <Link href={routes.donate}>support our mission</Link>.
                </dd>
              </div>
            </dl>
          </div>
          {/* The key remounts the form when a link changes the preselected topic. */}
          <SiteForm
            key={picked}
            kind="contact"
            submitLabel="Send message"
            success="Message sent. We usually reply within one to two business days."
          >
            <h2>Send us a message</h2>
            <div className="rf-form-row">
              <Field label="Name" name="Name" autoComplete="name" />
              <Field label="Email" name="Email" type="email" autoComplete="email" />
            </div>
            <Field
              label="Topic"
              name="Topic"
              options={Object.values(topics)}
              defaultValue={picked}
            />
            <Field label="Message" name="Message" multiline />
          </SiteForm>
        </div>
      </section>
    </>
  )
}
