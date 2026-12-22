import type { Metadata } from "next"
import { SignupForm } from "@/components/auth/signup-form"
import { Mark, PageHero } from "@/components/site/ui"
import { routes } from "@/lib/routes"

export const metadata: Metadata = {
  title: "Join as Staff",
  description:
    "Register as a tutor, chapter officer, or volunteer with The Resonance Foundation.",
  alternates: { canonical: routes.join },
}

export default function JoinPage() {
  return (
    <>
      <PageHero
        page="Join Our Team"
        title={
          <>
            Join our <Mark>team.</Mark>
          </>
        }
        lede="Register as a tutor, chapter officer or volunteer. Create an account, then log in to submit your application from the dashboard. Chapter officers review applications before roles are granted."
      />
      <div className="rf-wrap rf-signup">
        <SignupForm variant="staff" />
      </div>
    </>
  )
}
