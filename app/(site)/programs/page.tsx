import type { Metadata } from "next"
import Link from "next/link"
import { Field } from "@/components/site/field"
import { SectionTabs } from "@/components/site/section-tabs"
import { SiteForm } from "@/components/site/site-form"
import { GiveBox, LineList, Mark, PageHero, Photo, Ticks } from "@/components/site/ui"
import { programs } from "@/content"
import { routes } from "@/lib/routes"

export const metadata: Metadata = {
  title: "Programs",
  description: programs.pageSubtitle,
}

const tabs = [
  ["mentorship", "Mentorship"],
  ["woodwind", "Woodwind"],
  ["brass", "Brass"],
  ["strings", "Strings"],
  ["vocal", "Vocal"],
  ["lead", "Lead To Succeed"],
  ["clinics", "Region clinics"],
  ["perform", "Performances"],
] as const

const path = [
  {
    title: "Start with a mentor",
    body: "We match each student with a trained older student who plays their instrument, for free lessons.",
  },
  {
    title: "Build the foundation",
    body: "Fundamentals, good practice habits and audition prep, with a mentor who was in the same seat a few years ago.",
  },
  {
    title: "Move to a private teacher",
    body: "When the time is right, we help families find a private lesson teacher, with financial aid for students who need it.",
  },
]

const stages = [
  { title: "Senior centers", body: "Small-ensemble concerts that bring joy to residents." },
  { title: "Malls and shops", body: "Like our holiday performance at Stonebriar Centre." },
  { title: "Festivals", body: "Including Make Music Day on June 21." },
  { title: "Special occasions", body: "Have an event that needs live music? Ask us." },
]

export default function ProgramsPage() {
  return (
    <>
      <PageHero
        page="Programs"
        title={
          <>
            Student mentorship for <Mark>every</Mark> section.
          </>
        }
        lede="Free lessons with trained older students across four instrument families, for all skill levels, plus clinics, camp and stages to play on."
        photo={{
          file: "home/sound-safari-table.webp",
          alt: "Student mentors help young kids try brass instruments at a Sound Safari table",
          position: "50% 75%",
        }}
      >
        <Link className="rf-btn rf-btn-navy" href={routes.enroll}>
          Enroll today
        </Link>
        <a className="rf-btn" href="#mentorship">
          How mentorship works
        </a>
      </PageHero>

      <SectionTabs tabs={tabs} />

      <section id="mentorship" className="rf-section">
        <div className="rf-wrap rf-split rf-center">
          <div className="rf-copy">
            <h2 className="rf-h2">A mentor first. A private teacher next.</h2>
            <p>
              Not every young musician has access to a private lesson teacher. Student mentorship
              pairs them with an older student who is experienced on their instrument and trained by
              the foundation to teach others. Lessons last 45 minutes, one-on-one or in a group, and
              are completely free.
            </p>
            <p>
              Mentorship is a starting point, not the finish line. As students grow, our goal is to
              help them move on to a private lesson teacher, and if cost is what stands in the way,
              we can help with financial aid.
            </p>
            <Link className="rf-btn rf-btn-navy" href={routes.enroll}>
              Find a mentor
            </Link>
          </div>
          <Photo
            className="rf-tall"
            file="home/flute-mentor-first-notes.webp"
            alt="A student mentor helps a young student try a flute"
            position="40% 45%"
            sizes="(max-width: 1000px) 100vw, 580px"
          />
        </div>
        <ol className="rf-wrap rf-grid-3 rf-path">
          {path.map((step, i) => (
            <li key={step.title} className="rf-item">
              <b>{i + 1}</b>
              <h3>{step.title}</h3>
              <p>{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      {programs.programs.map((family, i) => (
        <section key={family.id} id={family.id} className="rf-family rf-stone">
          <div className={`rf-wrap rf-split rf-center${i % 2 ? " rf-flip" : ""}`}>
            <Photo
              className="rf-wide"
              file={family.image}
              alt={family.alt}
              position={family.position}
              sizes="(max-width: 1000px) 100vw, 580px"
            />
            <div className="rf-copy">
              <h2 className="rf-h2">{family.name}</h2>
              <p className="rf-slogan">{family.slogan}</p>
              <p>{family.description}</p>
              <ul className="rf-chips" aria-label={`${family.name} lessons offered`}>
                {[...family.instruments, "More on request"].map((instrument) => (
                  <li key={instrument}>{instrument}</li>
                ))}
              </ul>
              <Link className="rf-btn rf-btn-navy" href={routes.enroll}>
                Sign up for {family.name.toLowerCase()}
              </Link>
            </div>
          </div>
        </section>
      ))}

      <section id="lead" className="rf-lead">
        <div className="rf-wrap rf-split">
          <div className="rf-copy">
            <h2 className="rf-h2">Lead To Succeed</h2>
            <p>
              A one-day leadership camp for student musicians: section leaders, drum majors and
              anyone ready to step up.
            </p>
            <Ticks
              items={[
                "Running an effective sectional",
                "Motivating a team and building trust",
                "Communicating with directors and peers",
                "Leading with confidence on and off the field",
              ]}
            />
            <a className="rf-btn rf-btn-gold" href="#lts-signup">
              Sign up your leadership team
            </a>
            <p className="rf-note">Early sign-ups are open. Venue to be announced.</p>
          </div>
          <div className="rf-lead-media">
            <Photo
              file="home/lead-to-succeed-binder.webp"
              alt="A camper takes notes in the Lead To Succeed leadership camp binder"
              sizes="(max-width: 1000px) 76vw, 420px"
            />
            <div className="rf-date">
              May <b>24</b> 2027
            </div>
          </div>
        </div>
      </section>

      <section id="lts-signup" className="rf-section rf-stone">
        <div className="rf-wrap rf-split">
          <div className="rf-copy">
            <h2 className="rf-h2">Sign up your leadership team early.</h2>
            <p>
              Bring your drum majors, section leaders and band officers to Lead To Succeed on May
              24, 2027, 8 AM to 8 PM. Clinicians Frank Troyka and Nathaniel Neugent will lead the
              day, with more clinicians to be announced.
            </p>
            <Ticks
              items={[
                "One form per school",
                "Band directors or student leaders can submit",
                "We follow up as venue and registration details are confirmed",
              ]}
            />
          </div>
          <SiteForm
            kind="camp"
            submitLabel="Submit early sign-up"
            success="Your team is signed up early. We will email you with next steps."
          >
            <Field label="School name" name="School" autoComplete="organization" />
            <div className="rf-form-row">
              <Field label="Your name" name="Name" autoComplete="name" />
              <Field
                label="Your role"
                name="Role"
                options={[
                  "Band director",
                  "Assistant director",
                  "Student leader",
                  "Parent or booster",
                  "Other",
                ]}
              />
            </div>
            <div className="rf-form-row">
              <Field label="Email" name="Email" type="email" autoComplete="email" />
              <Field label="Phone" name="Phone" type="tel" autoComplete="tel" optional />
            </div>
            <Field
              label="How many students plan to attend?"
              name="Estimated students"
              type="number"
              min={1}
              max={300}
            />
            <fieldset className="rf-checks">
              <legend>Leadership roles attending</legend>
              {["Drum majors", "Section leaders", "Band officers", "Future leaders"].map((role) => (
                <label key={role}>
                  <input type="checkbox" name="Leadership roles" value={role} /> {role}
                </label>
              ))}
            </fieldset>
            <Field label="Questions or notes" name="Notes" multiline optional />
          </SiteForm>
        </div>
      </section>

      <section id="clinics" className="rf-section">
        <div className="rf-wrap rf-split rf-center">
          <div className="rf-copy">
            <h2 className="rf-h2">Region clinics, the week the etudes drop.</h2>
            <p>
              When Region etudes come out, we host clinics for every band instrument so students
              learn the music right from day one. In 2027 they run the week of July 12.
            </p>
            <LineList
              items={[
                { title: "Every instrument", body: "Woodwind, brass and percussion sessions." },
                {
                  title: "Etude walkthroughs",
                  body: "Tempos, tricky passages and practice plans.",
                },
                { title: "Jazz clinics", body: "When the jazz etudes come out." },
              ]}
            />
            <Link className="rf-btn rf-btn-navy" href={`${routes.contact}?topic=clinics`}>
              Ask about clinics
            </Link>
          </div>
          <Photo
            className="rf-arch-tall"
            file="home/mckinney-north-flute-clinic.webp"
            alt="A flute clinic for students at McKinney North High School"
            position="50% 60%"
            sizes="(max-width: 1000px) 100vw, 480px"
          />
        </div>
      </section>

      <section id="perform" className="rf-section rf-dark">
        <div className="rf-wrap rf-stack">
          <div className="rf-copy rf-narrow">
            <h2 className="rf-h2">Music that leaves the practice room.</h2>
            <p>{programs.performanceOpportunities.paragraphs.join(" ")}</p>
            <Link className="rf-btn rf-btn-gold" href={`${routes.contact}?topic=performance`}>
              Ask about performing
            </Link>
          </div>
          <div className="rf-grid-4">
            {stages.map((stage) => (
              <div key={stage.title} className="rf-item">
                <h3>{stage.title}</h3>
                <p>{stage.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="rf-gap" />
      <GiveBox
        title="Your first lesson is free. So is every one after."
        body="Join hundreds of students who have discovered their love of music through The Resonance Foundation."
      >
        <div className="rf-btn-row">
          <Link className="rf-btn rf-btn-gold" href={routes.enroll}>
            Enroll now
          </Link>
          <Link className="rf-btn rf-btn-light" href={routes.faq}>
            View FAQ
          </Link>
        </div>
      </GiveBox>
    </>
  )
}
