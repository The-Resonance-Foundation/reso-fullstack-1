import type { Metadata } from "next"
import Link from "next/link"
import { EnrollSteps } from "@/components/site/enroll-steps"
import { SectionTabs } from "@/components/site/section-tabs"
import {
  ArchPattern,
  GiveBox,
  Items,
  LineList,
  Mark,
  PageHero,
  Photo,
  Ticks,
} from "@/components/site/ui"
import { routes } from "@/lib/routes"

export const metadata: Metadata = {
  title: "Get Involved",
  description:
    "There are many ways to join our mission of making music education accessible to all.",
  alternates: { canonical: routes.getInvolved },
}

const tabs = [
  ["students", "Students"],
  ["tutors", "Tutors and volunteers"],
  ["perform", "Performers"],
  ["leadership", "Leadership"],
  ["directors", "Band directors"],
  ["sponsors", "Sponsors"],
] as const

const tutoring = [
  { title: "High school or college", body: "Students at either level are welcome to tutor." },
  { title: "No experience needed", body: "No prior teaching experience required. We train you." },
  { title: "Volunteer hours", body: "Tutoring counts toward your volunteer and service hours." },
  {
    title: "Flexible schedule",
    body: "Teach when it works around school, rehearsals and marching season.",
  },
]

const sponsorships = [
  {
    title: "Event sponsor",
    body: "Fund a single clinic, concert or Make Music Day performance.",
    perks: ["Logo on event materials", "Social media thank-you"],
  },
  {
    title: "Chapter sponsor",
    body: "Cover a new chapter's startup kit: method books, stands and reeds.",
    perks: ["Everything in Event", "Recognition at that school"],
  },
  {
    title: "Season sponsor",
    body: "Power the full 2027 season, from clinics to Lead To Succeed.",
    perks: ["Everything in Chapter", "Logo on our website"],
  },
]

function ForStudents() {
  return (
    <section id="students" className="rf-section">
      <div className="rf-wrap rf-split">
        <div className="rf-copy">
          <h2 className="rf-h2">Start your musical journey, free.</h2>
          <p>
            Free lessons with a trained older student, clinics before Region auditions and a place
            in a chapter near you. When you are ready, we help you move on to a private lesson
            teacher.
          </p>
          <Ticks
            items={[
              "Lessons for all skill levels, beginner to advanced",
              "Woodwind, brass, string and vocal instruction",
              "Group and individual lessons",
              "Financial aid when it is time for a private teacher",
            ]}
          />
        </div>
        <EnrollSteps />
      </div>
    </section>
  )
}

function ForTutors() {
  return (
    <section id="tutors" className="rf-section rf-stone">
      <div className="rf-wrap rf-stack">
        <div className="rf-copy rf-narrow">
          <h2 className="rf-h2">Share what you know.</h2>
          <p>
            Share your musical knowledge and make a difference in young lives. Join 150+ tutors
            and 50+ volunteers.
          </p>
          <Link className="rf-btn rf-btn-navy" href={routes.join}>
            Join as tutor or volunteer
          </Link>
        </div>
        <div className="rf-grid-4">
          <Items items={tutoring} />
        </div>
      </div>
    </section>
  )
}

function ForPerformers() {
  return (
    <section id="perform" className="rf-section">
      <div className="rf-wrap rf-split rf-center">
        <div className="rf-copy">
          <h2 className="rf-h2">Perform with us.</h2>
          <p>Showcase your talent at community events and help inspire others.</p>
          <Ticks
            items={[
              "Regular community performances",
              "Ensemble and solo opportunities",
              "Build confidence and stage presence",
              "Help raise awareness for music education",
            ]}
          />
          <Link className="rf-btn rf-btn-navy" href={`${routes.contact}?topic=performance`}>
            Ask about performing
          </Link>
        </div>
        <Photo
          className="rf-wide"
          file="home/stonebriar-sax-ensemble.webp"
          alt="A student saxophone ensemble performing at Stonebriar Centre"
          sizes="(max-width: 1000px) 100vw, 580px"
        />
      </div>
    </section>
  )
}

function ForLeaders() {
  return (
    <section id="leadership" className="rf-lead">
      <ArchPattern white drift={-0.6} />
      <div className="rf-wrap rf-split">
        <div className="rf-copy">
          <h2 className="rf-h2">Help lead and grow the foundation.</h2>
          <p>
            Officers coordinate events and programs, run chapters and shape where Resonance goes
            next.
          </p>
          <Ticks
            items={[
              "Build leadership and organizational skills",
              "Help shape the future of the organization",
              "Coordinate events and programs",
              "Great for college applications",
            ]}
          />
        </div>
        <div className="rf-card rf-card-line">
          <h3>Officer applications are closed</h3>
          <p>
            Send us a message and we will let you know as soon as the next round of officer
            applications opens.
          </p>
          <Link className="rf-btn rf-btn-navy" href={`${routes.contact}?topic=leadership`}>
            Notify me
          </Link>
        </div>
      </div>
    </section>
  )
}

function ForDirectors() {
  return (
    <section id="directors" className="rf-section">
      <div className="rf-wrap rf-split rf-center">
        <Photo
          className="rf-arch-tall"
          file="home/band-director-session.webp"
          alt="A guest clinician speaks to student leaders during a session"
          position="40% 50%"
          sizes="(max-width: 1000px) 100vw, 480px"
        />
        <div className="rf-copy">
          <h2 className="rf-h2">Bring Resonance to your program.</h2>
          <p>
            Band directors can host a chapter or bring our clinics and leadership camp to their
            program. We work around your schedule.
          </p>
          <LineList
            items={[
              {
                title: "Host a chapter",
                body: "Your students teach your feeder schools, building your future program.",
              },
              {
                title: "Host a clinic",
                body: "Region etude clinics in your band hall for every instrument.",
              },
              {
                title: "Send leaders to camp",
                body: "Lead To Succeed trains your section leaders and drum majors.",
              },
            ]}
          />
          <Link className="rf-btn rf-btn-navy" href={`${routes.contact}?topic=director`}>
            Partner with us
          </Link>
        </div>
      </div>
    </section>
  )
}

function ForSponsors() {
  return (
    <section id="sponsors" className="rf-section rf-dark">
      <div className="rf-wrap rf-stack">
        <div className="rf-copy rf-narrow">
          <h2 className="rf-h2">Back an event, or a whole season.</h2>
          <p>
            Help cover clinician fees, venues and chapter startup kits. Local businesses get
            recognized at events and across our channels.
          </p>
          <Link className="rf-btn rf-btn-gold" href={`${routes.contact}?topic=sponsor`}>
            Become a sponsor
          </Link>
        </div>
        <div className="rf-grid-3">
          {sponsorships.map((tier) => (
            <div key={tier.title} className="rf-item rf-ruled">
              <h3>{tier.title}</h3>
              <p>{tier.body}</p>
              <Ticks items={tier.perks} />
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export default function GetInvolvedPage() {
  return (
    <>
      <PageHero
        page="Get Involved"
        title={
          <>
            Find your <Mark>part.</Mark>
          </>
        }
        lede="There are many ways to join our mission of making music education accessible to all. Pick the one that fits you."
        photo={{
          file: "home/sound-safari-table.webp",
          alt: "Student mentors help young kids try instruments at a Sound Safari table",
          position: "50% 75%",
        }}
      />

      <SectionTabs tabs={tabs} />

      <ForStudents />
      <ForTutors />
      <ForPerformers />
      <ForLeaders />
      <ForDirectors />
      <ForSponsors />
      <div className="rf-gap" />
      <GiveBox
        title="Every gift keeps lessons free."
        body="Your donation helps us keep music education completely free for students who might otherwise not have access."
      >
        <Link className="rf-btn rf-btn-gold" href={routes.donate}>
          Donate now
        </Link>
      </GiveBox>
    </>
  )
}
