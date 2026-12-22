import type { Metadata } from "next"
import { EnrollSteps } from "@/components/site/enroll-steps"
import { Mark, PageHero, Ticks } from "@/components/site/ui"
import { pricing } from "@/content"
import { routes } from "@/lib/routes"

export const metadata: Metadata = {
  title: "Enroll",
  description: "Sign up for free music lessons with The Resonance Foundation.",
  alternates: { canonical: routes.enroll },
}

export default function EnrollPage() {
  return (
    <>
      <PageHero
        page="Enroll"
        title={
          <>
            Enroll in <Mark>free</Mark> lessons.
          </>
        }
        lede="Start your musical journey with free lessons from dedicated student tutors."
        photo={{
          file: "home/trumpet-first-notes.webp",
          alt: "A young student buzzes on a trumpet mouthpiece during a lesson",
          position: "50% 30%",
        }}
      />
      <section className="rf-section">
        <div className="rf-wrap rf-split">
          <div className="rf-copy">
            <h2 className="rf-h2">Who can enroll?</h2>
            <p>
              Students of all ages and skill levels are welcome. Whether you are a complete beginner
              or looking to improve, we have a place for you.
            </p>
            <Ticks
              items={[
                "Woodwind, brass, string and vocal instruction",
                "Group and individual lessons available",
                "Financial aid available for qualifying families",
                "Sessions held at community libraries and partner locations",
              ]}
            />
            <p>
              {pricing.lessons.group.description}. {pricing.lessons.individual.description}.
            </p>
          </div>
          <EnrollSteps />
        </div>
      </section>
    </>
  )
}
