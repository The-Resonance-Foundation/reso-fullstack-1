import type { Metadata } from "next"
import Link from "next/link"
import { GiveBox, LineList, Mark, PageHero, Photo } from "@/components/site/ui"
import { siteMetadata, stats } from "@/content"
import { siteConfig } from "@/lib/config/site"
import { routes } from "@/lib/routes"

export const metadata: Metadata = {
  title: "About",
  description: siteMetadata.taglineExtended,
}

const values = [
  {
    title: "Accessible education",
    body: "Every lesson is completely free. Cost should never decide who gets to play.",
  },
  {
    title: "Community focused",
    body: "We bring live music to senior centers, malls and festivals across the community we serve.",
  },
  {
    title: "Student-led",
    body: "High school students teach, plan events and run the organization.",
  },
  {
    title: "Quality instruction",
    body: "Tutors are trained in how to teach, not just how to play, so every student makes real progress.",
  },
]

const moments = [
  { file: "stonebriar-sax-ensemble.webp", alt: "A student saxophone ensemble performing at Stonebriar Centre", position: "50% 50%" },
  { file: "mentor-lesson-bw.webp", alt: "A student mentor coaches a young clarinet student", position: "55% 40%" },
  { file: "flute-mentor-first-notes.webp", alt: "A student mentor helps a young student try a flute", position: "40% 40%" },
  { file: "camp-warmup.webp", alt: "Students warm up together at Lead To Succeed camp", position: "50% 50%" },
  { file: "village-on-the-park-caroling.webp", alt: "Student musicians with their instruments at Village on the Park Assisted Living", position: "50% 45%" },
  { file: "mckinney-north-flute-clinic.webp", alt: "A flute clinic for students at McKinney North High School", position: "50% 60%" },
]

const whatWeDo = [
  {
    title: "Student mentorship",
    body: "Free lessons with trained older students in woodwind, brass, strings and vocal, for all skill levels.",
  },
  {
    title: "Community events",
    body: "Performances and events that bring music to the community and give students real stage experience.",
  },
  {
    title: "Fundraising",
    body: "We raise funds for scholarships, instruments and programs, so money never keeps a child from learning music.",
  },
]

const timeline = [
  {
    year: "2024",
    title: "The foundation is born",
    body: "A group of high school musicians founds The Resonance Foundation with one goal: make quality music education free for every student.",
  },
  {
    year: "2025",
    title: "Lessons begin",
    body: "Student mentors start teaching free one-on-one lessons to younger musicians who don't have a private lesson teacher, and take music into the community.",
  },
  {
    year: "2026",
    title: "Our first chapter",
    body: "The first Resonance chapter launches at a local high school, with members teaching students at its feeder schools.",
  },
  {
    year: "2027",
    title: "Growing across DFW",
    body: "More chapters, more mentors and more students, plus Region clinics and Lead To Succeed on May 24.",
  },
]

export default function AboutPage() {
  return (
    <>
      <PageHero
        page="About"
        title={
          <>
            Run by students. Built for <Mark>every</Mark> student.
          </>
        }
        lede="The Resonance Foundation is a nonprofit dedicated to offering completely free music education, fostering a love for music while helping students improve their skills."
        photo={{
          file: "home/holiday-mall-performance.webp",
          alt: "Student musicians from Rock Hill High School after a holiday performance at Stonebriar Centre",
          position: "50% 55%",
        }}
      />

      <section className="rf-section">
        <div className="rf-wrap rf-split">
          <div className="rf-copy">
            <h2 className="rf-h2">Every child deserves quality music education.</h2>
            <p>
              We believe that every child deserves access to quality music education, regardless of
              their financial situation. Private lessons, clinics and camps can cost more than many
              families can spend, and that keeps talented young musicians from reaching their
              potential.
            </p>
            <p>
              So we made it free. Through our dedicated team of student tutors and community
              partnerships, we give younger musicians the lessons, mentors and stages they need, and
              we give older students the chance to teach, lead and give back.
            </p>
            <Link className="rf-btn rf-btn-navy" href={routes.programs}>
              Explore programs
            </Link>
          </div>
          <Photo
            className="rf-wide"
            file="home/trumpet-mouthpiece-lesson.webp"
            alt="A student mentor helps a young student buzz on a trumpet mouthpiece"
            position="45% 45%"
            sizes="(max-width: 1000px) 100vw, 580px"
          />
        </div>
        <div className="rf-wrap">
          <div className="rf-stats rf-stats-5">
            {stats.impactStats.map((stat) => (
              <div key={stat.label}>
                <b>{stat.value}</b>
                {stat.label.charAt(0) + stat.label.slice(1).toLowerCase()}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="rf-section rf-stone">
        <div className="rf-wrap rf-stack">
          <h2 className="rf-h2">Four values in every lesson.</h2>
          <div className="rf-grid-4">
            {values.map((value) => (
              <div key={value.title} className="rf-item">
                <h3>{value.title}</h3>
                <p>{value.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="rf-section">
        <div className="rf-wrap rf-stack">
          <div className="rf-head">
            <h2 className="rf-h2">What resonance looks like.</h2>
            <a
              className="rf-tl"
              href={siteConfig.links.social.instagram.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              More on Instagram
            </a>
          </div>
          <div className="rf-mosaic">
            {moments.map((photo) => (
              <Photo
                key={photo.file}
                file={`home/${photo.file}`}
                alt={photo.alt}
                position={photo.position}
                sizes="(max-width: 700px) 100vw, 600px"
              />
            ))}
          </div>
        </div>
      </section>

      <section className="rf-section rf-top-0">
        <div className="rf-wrap rf-split rf-center">
          <Photo
            className="rf-arch-tall"
            file="home/clarinet-first-notes.webp"
            alt="A mentor helps a young student try a clarinet mouthpiece"
            position="55% 40%"
            sizes="(max-width: 1000px) 100vw, 480px"
          />
          <div className="rf-copy">
            <h2 className="rf-h2">Lessons, stages and the funds to keep both going.</h2>
            <LineList items={whatWeDo} />
          </div>
        </div>
      </section>

      <section className="rf-section rf-dark">
        <div className="rf-wrap rf-split">
          <div className="rf-copy">
            <h2 className="rf-h2">From one practice room to a whole community.</h2>
            <p>Founded in 2024 by student musicians, the foundation has grown every year since.</p>
          </div>
          <ol className="rf-steps rf-timeline">
            {timeline.map((entry) => (
              <li key={entry.year}>
                <b>{entry.year}</b>
                <div>
                  <h3>{entry.title}</h3>
                  <p>{entry.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <div className="rf-gap" />
      <GiveBox
        title="There is a place for you here."
        body="Learn an instrument, become a tutor or support our mission. Every lesson is completely free."
      >
        <div className="rf-btn-row">
          <Link className="rf-btn rf-btn-gold" href={routes.getInvolved}>
            Get involved
          </Link>
          <Link className="rf-btn rf-btn-light" href={routes.donate}>
            Donate
          </Link>
        </div>
      </GiveBox>
    </>
  )
}
