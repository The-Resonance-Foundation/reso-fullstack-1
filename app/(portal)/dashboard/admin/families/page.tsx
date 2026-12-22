import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { FamilyReviewPanel } from "@/components/portal/family-review-panel"
import { ExportCsvButton } from "@/components/portal/export-csv-button"
import { PageHeader } from "@/components/portal/page-header"
import { canReviewApplicants } from "@/lib/auth/permissions"
import { getFamiliesForReviewer } from "@/lib/data/families"

export const metadata: Metadata = {
  title: "Families",
  description: "Review parent households and student enrollments.",
}

export default async function AdminFamiliesPage() {
  const allowed = await canReviewApplicants()
  if (!allowed) redirect("/dashboard")

  const families = await getFamiliesForReviewer()

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <PageHeader
        title="Families and enrollments"
        description="Parents in your chapter and their students. Parents show up after they sign up, and students show up once a parent adds them."
        actions={<ExportCsvButton dataset="families" />}
      />
      <FamilyReviewPanel families={families} />
    </div>
  )
}
