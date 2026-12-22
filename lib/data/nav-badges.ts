import "server-only"

import { cache } from "react"
import { canApproveVolunteerHours, canReviewApplicants } from "@/lib/auth/permissions"
import { getScopedChapterIds, inScope } from "@/lib/data/scope"
import { getPendingVolunteerHoursForReviewer } from "@/lib/data/volunteer-hours"
import { createAdminClient } from "@/lib/supabase/admin"
import { APPLICANT_TYPES } from "@/types/enums"

/** How much is waiting for the signed-in member to review. */
export const getPendingReviews = cache(async () => {
  const [canReview, canApproveHours] = await Promise.all([
    canReviewApplicants(),
    canApproveVolunteerHours(),
  ])
  const [applicants, students, hours] = await Promise.all([
    canReview ? countPendingApplicants() : 0,
    canReview ? countPendingStudents() : 0,
    canApproveHours ? getPendingVolunteerHoursForReviewer().then((rows) => rows.length) : 0,
  ])
  return { applicants, students, hours }
})

async function countPendingApplicants() {
  const query = createAdminClient()
    .from("applicants")
    .select("*", { count: "exact", head: true })
    .in("type", APPLICANT_TYPES)
    .in("stage", ["interested", "applied"])
  const { count } = await inScope(query, await getScopedChapterIds())
  return count ?? 0
}

async function countPendingStudents() {
  const query = createAdminClient()
    .from("students")
    .select("*", { count: "exact", head: true })
    .eq("status", "pending")
  const { count } = await inScope(query, await getScopedChapterIds())
  return count ?? 0
}

/** Badges for the sidebar, keyed by the label of the item they sit on. */
export async function getNavBadges(): Promise<Record<string, number>> {
  const { applicants, students, hours } = await getPendingReviews()
  return { Applicants: applicants, Families: students, "Volunteer Approvals": hours }
}
