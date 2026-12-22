import type { Metadata } from "next"
import { redirect } from "next/navigation"
import {
  AddAvailabilityDialog,
  WeeklyAvailabilityGrid,
} from "@/components/portal/availability-panel"
import { PageHeader } from "@/components/portal/page-header"
import { getUserRoles } from "@/lib/auth/session"
import { isTutorAccount } from "@/lib/auth/permissions"
import { getTutorAvailability } from "@/lib/data/lessons"

export const metadata: Metadata = {
  title: "Availability",
  description: "Manage your weekly tutoring availability.",
}

export default async function AvailabilityPage() {
  const isTutor = await isTutorAccount()
  if (!isTutor) redirect("/dashboard")

  const [roles, slots] = await Promise.all([getUserRoles(), getTutorAvailability()])
  const tutorChapters = roles
    .filter((r) => r.role === "tutor" && r.chapter_id)
    .map((r) => ({ id: r.chapter_id!, name: r.chapters?.name ?? "Chapter" }))

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        title="Availability"
        description="The times you can teach each week. Officers and families use these to plan lessons."
        actions={<AddAvailabilityDialog chapters={tutorChapters} />}
      />

      <WeeklyAvailabilityGrid slots={slots} chapters={tutorChapters} />
    </div>
  )
}
