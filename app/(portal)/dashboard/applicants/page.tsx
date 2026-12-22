import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { ApplicantPipeline } from "@/components/portal/applicant-pipeline"
import { PageHeader } from "@/components/portal/page-header"
import { canReviewApplicants } from "@/lib/auth/permissions"
import { getUserRoles, verifySession } from "@/lib/auth/session"
import { getApplicantsForReviewer } from "@/lib/data/applicants"

export const metadata: Metadata = {
  title: "Applicants",
  description: "Review tutor, officer, and volunteer applications.",
}

export default async function ApplicantsPage() {
  const allowed = await canReviewApplicants()
  if (!allowed) redirect("/dashboard")

  const [applicants, user, roles] = await Promise.all([
    getApplicantsForReviewer(),
    verifySession(),
    getUserRoles(),
  ])

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <PageHeader
        title="Applicants"
        description="Read each application, then accept or reject it. Either way, we email the person. Accepting gives them their role right away."
      />
      <ApplicantPipeline applicants={applicants} viewer={{ id: user.id, roles }} />
    </div>
  )
}
