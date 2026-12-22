import type { Metadata } from "next"
import { SignupForm } from "@/components/auth/signup-form"
import { PageHero } from "@/components/site/ui"
import { getActiveChapters } from "@/lib/data/chapters"
import { routes } from "@/lib/routes"

export const metadata: Metadata = {
  title: "Parent Enrollment",
  description: "Create a parent account with The Resonance Foundation.",
  alternates: { canonical: routes.enrollParent },
}

export default async function EnrollParentPage() {
  const chapters = await getActiveChapters()

  return (
    <>
      <PageHero
        page="Parent Enrollment"
        title="Create a parent account."
        lede="One household login for all linked students. After confirming your email, add each student in the portal for chapter review."
      />
      <div className="rf-wrap rf-signup">
        <SignupForm variant="parent" chapters={chapters} />
      </div>
    </>
  )
}
