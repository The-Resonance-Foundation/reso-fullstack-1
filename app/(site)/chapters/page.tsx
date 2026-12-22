import type { Metadata } from "next"
import Link from "next/link"
import { Field } from "@/components/site/field"
import { SiteForm } from "@/components/site/site-form"
import { Mark, PageHero, Ticks } from "@/components/site/ui"
import home from "@/content/home.json"
import { getActiveChapters } from "@/lib/data/chapters"
import { routes } from "@/lib/routes"

export const metadata: Metadata = {
  title: "Chapters",
  description:
    "Student-run Resonance chapters teach their feeder schools and bring music to their community. Find one or start one at your school.",
}

const support = [
  {
    title: "Year-round teaching",
    body: "Members give regular lessons to younger students in their feeder schools, so beginners always have someone a few years ahead to learn from.",
  },
  {
    title: "Chapter Handbook",
    body: "Officer roles, scheduling lessons, safety, communication with directors and how to plan events.",
  },
  {
    title: "Leader training",
    body: "Chapter leaders are trained by the foundation before the first lesson.",
  },
  { title: "Startup kit", body: "Help with materials like method books, stands and reeds." },
  {
    title: "Event support",
    body: "From senior home concerts to Make Music Day, we help you plan and promote.",
  },
]

/** Feeder schools aren't in the portal's chapter records, so they are listed here by chapter. */
const feederSchools: Record<string, string> = {
  "Prosper Rock Hill High School": "Hays Middle School and Jones Middle School",
}

export default async function ChaptersPage() {
  // The portal also keeps an organization-wide "Corporate" chapter for staff.
  const chapters = (await getActiveChapters()).filter(
    (chapter) => !/^corporate/i.test(chapter.name)
  )

  return (
    <>
      <PageHero
        dark
        page="Chapters"
        title={
          <>
            A Resonance chapter in every <Mark>band hall.</Mark>
          </>
        }
        lede="A chapter is a student-run team at a local high school. Members teach younger musicians in their feeder schools, lead sectionals and bring music to their community, with the foundation backing them every step of the way."
      >
        <a className="rf-btn rf-btn-gold" href="#start">
          Start a chapter
        </a>
        <a className="rf-btn rf-btn-light" href="#how">
          How it works
        </a>
      </PageHero>

      <section className="rf-section">
        <div className="rf-wrap rf-stack">
          <h2 className="rf-h2">You bring the musicians. We bring the rest.</h2>
          <div className="rf-grid-3">
            {support.map((item) => (
              <div key={item.title} className="rf-item rf-ruled">
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="how" className="rf-chapters">
        <div className="rf-wrap rf-split">
          <div className="rf-copy">
            <h2 className="rf-h2">Four steps from idea to first concert.</h2>
            <p>What you need to start:</p>
            <Ticks
              items={[
                "A few committed high school musicians",
                "A faculty sponsor, usually a band or orchestra director",
                "At least one feeder school to partner with",
                "A regular time and place to meet",
              ]}
            />
          </div>
          <ol className="rf-steps">
            {home.chapterSteps.map((step, i) => (
              <li key={step.title}>
                <b>{i + 1}</b>
                <div>
                  <h3>{step.title}</h3>
                  <p>{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="directory" className="rf-section">
        <div className="rf-wrap rf-stack">
          <div className="rf-copy">
            <h2 className="rf-h2">Find a chapter near you.</h2>
            <p>Our first chapter launched in 2026, with more on the way.</p>
          </div>
          <div className="rf-cards">
            {chapters.map((chapter) => (
              <div key={chapter.id} className="rf-card rf-card-stone">
                <h3>{chapter.name}</h3>
                <p>
                  {chapter.city && `${chapter.city}, ${chapter.state}. `}
                  {feederSchools[chapter.name] && `Also serving ${feederSchools[chapter.name]}.`}
                </p>
                <Link className="rf-card-link" href={`${routes.contact}?topic=chapter`}>
                  Contact this chapter
                </Link>
              </div>
            ))}
            <div className="rf-card rf-card-line">
              <h3>Bring Resonance to your band hall</h3>
              <p>No chapter nearby yet? Be the first.</p>
              <a className="rf-card-link" href="#start">
                Apply to start one
              </a>
            </div>
          </div>
        </div>
      </section>

      <section id="start" className="rf-lead">
        <div className="rf-wrap rf-split">
          <div className="rf-copy">
            <h2 className="rf-h2">Start a chapter at your school.</h2>
            <p>
              Tell us a little about your school and your team. A foundation officer will follow up
              with the Chapter Handbook and next steps.
            </p>
            <Ticks
              items={[
                "No cost to start or run a chapter",
                "Counts toward volunteer and service hours",
                "Great leadership experience for college applications",
              ]}
            />
          </div>
          <SiteForm
            kind="chapter"
            submitLabel="Send application"
            success="Application sent. A foundation officer will email you with next steps."
          >
            <div className="rf-form-row">
              <Field label="Your name" name="Name" autoComplete="name" />
              <Field label="Email" name="Email" type="email" autoComplete="email" />
            </div>
            <div className="rf-form-row">
              <Field label="High school" name="High school" />
              <Field label="City" name="City" autoComplete="address-level2" />
            </div>
            <Field label="Faculty sponsor" name="Faculty sponsor" optional />
            <Field
              label="Why do you want to start a chapter?"
              name="Why start a chapter"
              multiline
            />
          </SiteForm>
        </div>
      </section>
    </>
  )
}
