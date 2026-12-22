import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { Clock, ClipboardList, Users } from "lucide-react"
import { ExportCsvButton } from "@/components/portal/export-csv-button"
import { MissingCertificates } from "@/components/portal/missing-certificates"
import { PageHeader } from "@/components/portal/page-header"
import { StatCard } from "@/components/portal/dashboard/stat-card"
import { VolunteerApprovalQueue } from "@/components/portal/volunteer-approval-queue"
import { canApproveVolunteerHours } from "@/lib/auth/permissions"
import {
  getMissingCertificatesForReviewer,
  getPendingVolunteerHoursForReviewer,
} from "@/lib/data/volunteer-hours"
import { sumVolunteerHours } from "@/lib/volunteer/totals"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Volunteer hour approvals",
  description: "Review and approve volunteer hours.",
}

export default async function AdminVolunteerHoursPage() {
  const allowed = await canApproveVolunteerHours()
  if (!allowed) redirect("/dashboard")

  const [hours, missingCertificates] = await Promise.all([
    getPendingVolunteerHoursForReviewer(),
    getMissingCertificatesForReviewer(),
  ])

  const pendingHoursTotal = sumVolunteerHours(hours)
  const volunteersWaiting = new Set(hours.map((h) => h.user_id)).size

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      <PageHeader
        title="Volunteer hour approvals"
        description="Approve or reject hours, one volunteer at a time. Each approval sends them a certificate."
        actions={<ExportCsvButton dataset="volunteer-hours" />}
      />

      <section aria-label="Queue overview" className="grid gap-4 sm:grid-cols-3">
        <StatCard
          index={0}
          label="Entries to review"
          value={hours.length}
          icon={<ClipboardList aria-hidden />}
        />
        <StatCard
          index={1}
          label="Hours waiting"
          value={pendingHoursTotal}
          icon={<Clock aria-hidden />}
        />
        <StatCard
          index={2}
          label="Volunteers waiting"
          value={volunteersWaiting}
          icon={<Users aria-hidden />}
        />
      </section>

      <MissingCertificates items={missingCertificates} />
      <VolunteerApprovalQueue hours={hours} />
    </div>
  )
}
