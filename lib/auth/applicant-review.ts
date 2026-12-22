import "server-only"

import { roleForApplicant } from "@/lib/auth/applicant-roles"
import { canAssignRole } from "@/lib/auth/permissions"
import { verifySession } from "@/lib/auth/session"
import { createAdminClient } from "@/lib/supabase/admin"
import type { Applicant } from "@/types/database"
import type { ApplicantStage, AppRole } from "@/types/enums"

type ApplicantReview =
  | { applicant: Applicant; role: AppRole; reviewerId: string; refusal?: never }
  | { refusal: string }

/**
 * Loads an application for the signed-in reviewer. Deciding one grants a role,
 * so it takes the same authority as assigning that role directly.
 */
export async function reviewApplicant(formData: FormData): Promise<ApplicantReview> {
  const reviewer = await verifySession()
  const { data } = await createAdminClient()
    .from("applicants")
    .select("*, chapters(name, slug)")
    .eq("id", String(formData.get("applicantId") ?? ""))
    .maybeSingle()

  const applicant = data as Applicant | null
  const role = applicant && roleForApplicant(applicant)
  if (!role || !(await canAssignRole(role, applicant.chapter_id))) {
    return { refusal: "We couldn't find that application, or it isn't yours to review." }
  }
  if (applicant.converted_user_id === reviewer.id) {
    return { refusal: "This is your own application. Someone else needs to review it." }
  }
  return { applicant, role, reviewerId: reviewer.id }
}

/**
 * Moves an application on only if it is still where the reviewer saw it, so
 * two reviewers can't both decide it. Returns false when someone got there first.
 */
export async function moveApplicant(
  applicant: Pick<Applicant, "id">,
  from: ApplicantStage,
  to: ApplicantStage,
  reviewedBy: string | null
): Promise<boolean> {
  const { data, error } = await createAdminClient()
    .from("applicants")
    .update({ stage: to, reviewed_by: reviewedBy })
    .match({ id: applicant.id, stage: from })
    .select("id")
  if (error) console.error("moveApplicant", error.message)
  return Boolean(data?.length)
}

export const ALREADY_REVIEWED =
  "This application has already moved on. Refresh the page to see where it is now."
