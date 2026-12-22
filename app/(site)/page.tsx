import Image from "next/image"
import Link from "next/link"
import type { Metadata } from "next"
import { siteMetadata, stats } from "@/content"
import home from "@/content/home.json"
import news from "@/content/news.json"
import season from "@/content/season.json"
import { ArchPattern, GiveBox, Photo } from "@/components/site/ui"
import { routes } from "@/lib/routes"
import { imagePath } from "@/lib/utils"

export const metadata: Metadata = {
  title: "Home",
  description: siteMetadata.description,
  openGraph: {
    title: siteMetadata.title,
    description: siteMetadata.description,
    images: [{ url: "/images/DSC00055-student-flute.webp" }],
  },
}

function SeasonEvent({ event }: { event: (typeof season)[number] }) {
  const className = `rf-ev${event.id === "lead" ? " rf-ev-gold" : ""}`
  const content = (
    <>
      <b>{event.when}</b>
      <div>
        <h3>{event.title}</h3>
        <p>{event.detail}</p>
      </div>
    </>
  )
  return event.href ? (
    <Link className={className} href={event.href}>
      {content}
    </Link>
  ) : (
    <div className={className}>{content}</div>
  )
}

const statLabels = ["Dedicated Tutors", "Lives Impacted", "Raised for Music Education"]

export default function HomePage() {
  return (
    <>
      <section id="top" className="rf-hero">
        <ArchPattern />
        <div className="rf-wrap">
          <div className="rf-hero-text">
            <h1>
              Music that <span className="rf-mark">echoes</span> far beyond the band hall.
            </h1>
            <p className="rf-lede">
              We connect passionate young musicians across DFW with experienced tutors to inspire
              creativity, build confidence and foster a lifelong love of music. Every lesson is
              free.
            </p>
            <div className="rf-btn-row">
              <Link className="rf-btn rf-btn-navy" href={routes.enroll}>
                Enroll today
              </Link>
              <a className="rf-btn" href="#season">
                See the 2027 season
              </a>
            </div>
            <p className="rf-hint">
              <span aria-hidden="true">♪</span> Tap anywhere up here to play a note.
            </p>
          </div>
          <div className="rf-badge">
            <svg viewBox="0 0 400 400" role="img" aria-label={siteMetadata.tagline}>
              <defs>
                <path id="ring" d="M200 200 m-166 0 a166 166 0 1 1 332 0 a166 166 0 1 1 -332 0" />
              </defs>
              <text>
                <textPath href="#ring" textLength="1036" lengthAdjust="spacing">
                  EMPOWERING MINDS · INSPIRING CHANGE ·
                </textPath>
              </text>
            </svg>
            <div>
              <Image
                src={imagePath("home/hero-mentor-lawn.webp")}
                alt="A student mentor with a trumpet works with a laughing young student outdoors"
                fill
                priority
                sizes="(max-width: 600px) 75vw, 390px"
                style={{ objectPosition: "48% 38%" }}
              />
            </div>
          </div>
        </div>
      </section>

      <div className="rf-seam">
        <div className="rf-wrap">
          <div className="rf-stats">
            {statLabels.map((label) => (
              <div key={label}>
                <b>{stats.impactStats.find((stat) => stat.label === label)?.value}</b>
                {label.charAt(0) + label.slice(1).toLowerCase()}
              </div>
            ))}
            <div>
              <b>100%</b>
              Free for every student
            </div>
          </div>
        </div>
        <p className="rf-marquee" aria-hidden="true">
          PLAY · TEACH · LEAD · RESONATE · PLAY · TEACH
        </p>
      </div>

      <section id="mission" className="rf-mission">
        <p className="rf-wrap">
          The Resonance Foundation is a student-led nonprofit offering completely free music
          education. We believe{" "}
          <strong>every child deserves the opportunity to explore their musical potential</strong>.
        </p>
      </section>

      <section
        className="rf-strip"
        aria-label="Photos from lessons and performances"
        tabIndex={0}
      >
        <div>
          {home.gallery.map((photo) => (
            <Photo
              key={photo.file}
              file={`home/${photo.file}`}
              alt={photo.alt}
              position={photo.position}
              className={photo.shape === "arch" ? "rf-arch" : undefined}
              sizes={photo.shape === "arch" ? "290px" : "510px"}
            />
          ))}
        </div>
      </section>

      <section id="programs" className="rf-programs">
        <div className="rf-wrap rf-stack">
          <div className="rf-head">
            <h2 className="rf-h2">Four ways we keep the music going.</h2>
            <Link className="rf-tl" href={routes.programs}>
              All programs
            </Link>
          </div>
          <div className="rf-cards">
            <div className="rf-card rf-card-navy">
              <h3>Student mentorship</h3>
              <p>
                Free one-on-one lessons with an experienced older student, trained to teach, for
                musicians who don&apos;t have a private lesson teacher. When students are ready, we
                help them move on to one.
              </p>
              <Link className="rf-card-link" href={routes.programs}>
                Woodwind, brass, strings and vocal
              </Link>
            </div>
            <div className="rf-card rf-card-gold">
              <h3>Chapters</h3>
              <p>Student-run teams at local high schools that teach their feeder schools.</p>
              <Link className="rf-card-link" href={routes.chapters}>
                Start one
              </Link>
            </div>
            <div className="rf-card rf-card-stone">
              <h3>Lead To Succeed</h3>
              <p>
                A one-day leadership camp for section leaders, drum majors and anyone ready to step
                up.
              </p>
              <Link className="rf-card-link" href={`${routes.programs}#lead`}>
                May 24, 2027
              </Link>
            </div>
            <div className="rf-card rf-card-line">
              <h3>Community performances</h3>
              <p>
                Our students regularly perform at community events, malls, senior centers and
                festivals. They gain valuable experience and help raise awareness for music
                education.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section id="season" className="rf-season">
        <div className="rf-wrap rf-stack">
          <div className="rf-head">
            <h2 className="rf-h2">The 2027 season.</h2>
            <Link className="rf-tl" href={routes.events}>
              View all events
            </Link>
          </div>
          <ul className="rf-events">
            {season.map((event) => (
              <li key={event.when + event.title}>
                <SeasonEvent event={event} />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="chapters" className="rf-chapters">
        <div className="rf-wrap rf-split">
          <div className="rf-copy">
            <h2 className="rf-h2">A Resonance chapter in every band hall.</h2>
            <p>
              A chapter is a student-run team at a local high school. Members teach younger
              musicians in their feeder schools, lead sectionals and bring music to their community.
              The foundation helps with training, materials and events.
            </p>
            <Link className="rf-btn rf-btn-navy" href={`${routes.chapters}#start`}>
              Start a chapter at your school
            </Link>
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

      <section id="lead" className="rf-lead">
        <div className="rf-wrap rf-split">
          <div className="rf-copy">
            <h2 className="rf-h2">Lead To Succeed</h2>
            <p>
              A one-day leadership camp for student musicians: section leaders, drum majors and
              anyone ready to step up. Students learn how to run a sectional, motivate a team and
              lead with confidence on and off the field.
            </p>
            <Link className="rf-btn rf-btn-gold" href={`${routes.programs}#lts-signup`}>
              Sign up your leadership team
            </Link>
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

      <section id="involved" className="rf-involved">
        <div className="rf-wrap rf-stack">
          <h2 className="rf-h2">Find your part.</h2>
          <div className="rf-grid-4">
            {home.involved.map((item) => (
              <div key={item.title} className="rf-item">
                <Photo
                  file={`home/${item.image}`}
                  alt={item.alt}
                  position={item.position}
                  sizes="(max-width: 620px) 100vw, (max-width: 1160px) 50vw, 280px"
                />
                <h3>{item.title}</h3>
                <p>{item.body}</p>
                <Link className="rf-tl" href={item.href}>
                  {item.cta}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      <GiveBox
        title="Every pledge keeps the music playing."
        body="The Fan Pledge fundraiser runs January 9 to February 6. Your gift goes straight to chapters, clinics, camp and community performances."
      >
        <Link className="rf-btn rf-btn-gold" href={routes.donate}>
          Make a pledge
        </Link>
      </GiveBox>

      <section id="news" className="rf-news">
        <div className="rf-wrap rf-stack">
          <div className="rf-head">
            <h2 className="rf-h2">News from the band hall.</h2>
            <Link className="rf-tl" href={routes.news}>
              All news
            </Link>
          </div>
          <div className="rf-grid-3">
            {news.slice(0, 3).map((story) => (
              <article key={story.title} className="rf-item">
                <Photo
                  file={`home/${story.image}`}
                  alt={story.alt}
                  position={story.position}
                  sizes="(max-width: 700px) 100vw, 400px"
                />
                <span className="rf-when">{story.date}</span>
                <h3>
                  <Link href={`${routes.news}#${story.id}`}>{story.title}</Link>
                </h3>
                <p>{story.summary}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}
